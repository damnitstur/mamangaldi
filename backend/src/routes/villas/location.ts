import { Hono } from 'hono';
import { db } from '../../db';
import {
  properties,
  propertyLocations,
  propertyMarketing,
  propertyReviews,
} from '../../db/schema';
import { eq } from 'drizzle-orm';
import { authMiddleware } from '../../middleware/auth';
import { JsonGeneratorService } from '../../services/json-generator';
import { scrapeGooglePlaceDetails } from '../../services/google-maps';
import { resolveProperty } from './helpers';

export const locationApp = new Hono();

// ─── 1. FETCH LOCATION VIA APIFY GOOGLE PLACES ──────────────────────────────
locationApp.post('/fetch-location', authMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const { url, search } = body;

    if (!url && !search) {
      return c.json(
        { success: false, message: 'Harap masukkan URL Google Maps atau kata kunci pencarian lokasi' },
        400
      );
    }

    const data = await scrapeGooglePlaceDetails({ url, search, limitReviews: 5 });
    return c.json({ success: true, data });
  } catch (err: any) {
    const status = err.message.includes('belum dikonfigurasi') ? 500 : 502;
    return c.json({ success: false, message: err.message }, status);
  }
});

// ─── 2. SYNC GOOGLE REVIEWS (TERBARU BINTANG 5 MAX 1 TAHUN) ──────────────────
locationApp.post('/:idOrSlug/sync-reviews', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const loc = await db
      .select()
      .from(propertyLocations)
      .where(eq(propertyLocations.propertyId, prop.id))
      .then((r) => r[0]);

    const gmapsUrl = loc?.gmapsUrl;
    const query = gmapsUrl || prop.name;

    const data = await scrapeGooglePlaceDetails({
      url: gmapsUrl && gmapsUrl.startsWith('http') ? gmapsUrl : undefined,
      search: !gmapsUrl || !gmapsUrl.startsWith('http') ? query : undefined,
      limitReviews: 5,
    });

    const topReviews = data.reviews;
    const totalScore = data.rating || '5.00';
    const reviewsCount = data.review_count || topReviews.length;

    await db.transaction(async (tx) => {
      await tx
        .insert(propertyMarketing)
        .values({
          propertyId: prop.id,
          rating: totalScore,
          reviewCount: reviewsCount,
        })
        .onConflictDoUpdate({
          target: propertyMarketing.propertyId,
          set: {
            rating: totalScore,
            reviewCount: reviewsCount,
            updatedAt: new Date(),
          },
        });

      await tx.delete(propertyReviews).where(eq(propertyReviews.propertyId, prop.id));
      if (topReviews.length > 0) {
        await tx.insert(propertyReviews).values(
          topReviews.map((r) => ({
            propertyId: prop.id,
            authorName: r.author_name,
            authorPhotoUrl: r.author_photo_url,
            rating: r.rating,
            reviewText: r.review_text,
            reviewDate: r.review_date,
            publishedAtDate: r.published_at_date ? new Date(r.published_at_date) : null,
            reviewUrl: r.review_url,
          }))
        );
      }
    });

    await JsonGeneratorService.generateIndexJson();
    await JsonGeneratorService.generateVillaDetailJson(prop.id);
    await JsonGeneratorService.generateReviewsJson();

    return c.json({
      success: true,
      message: `Berhasil sinkronisasi ${topReviews.length} review Google Maps untuk ${prop.name}`,
      data: {
        property_id: prop.id,
        rating: totalScore,
        review_count: reviewsCount,
        reviews_count: reviewsCount,
        reviews: topReviews,
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});
