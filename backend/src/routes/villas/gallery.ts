import { Hono } from 'hono';
import { db } from '../../db';
import { propertyMedia } from '../../db/schema';
import { eq, asc, desc, and, sql, inArray } from 'drizzle-orm';
import { authMiddleware } from '../../middleware/auth';
import { JsonGeneratorService } from '../../services/json-generator';
import { storage } from '../../services/storage';
import { resolveProperty, extractR2Key } from './helpers';

export const galleryApp = new Hono();

// ─── 1. GET GALLERY FOR VILLA ───────────────────────────────────────────────
galleryApp.get('/:id/gallery', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('id'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const mediaList = await db
      .select()
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, prop.id))
      .orderBy(asc(propertyMedia.sortOrder), desc(propertyMedia.id));

    const STORAGE_BASE = 'https://storage.mamangaldi.com';
    const SITE_BASE = 'https://mamangaldi.com';

    // Normalize any stored URL to a fully qualified absolute URL
    const resolveUrl = (raw: string | null | undefined): string => {
      if (!raw) return '';
      if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
      if (raw.startsWith('/images/')) return `${SITE_BASE}${raw}`;
      return `${STORAGE_BASE}${raw.startsWith('/') ? raw : `/${raw}`}`;
    };

    const images = mediaList.map((m) => {
      const meta = (m.metadata as any) || {};
      const resolvedUrl = resolveUrl(m.url);

      const sizes = meta.sizes
        ? {
            thumbnail: resolveUrl(meta.sizes.thumbnail) || resolvedUrl,
            medium: resolveUrl(meta.sizes.medium) || resolvedUrl,
            high: resolveUrl(meta.sizes.high) || resolvedUrl,
            original: resolveUrl(meta.sizes.original) || resolvedUrl,
          }
        : {
            thumbnail: resolvedUrl,
            medium: resolvedUrl,
            high: resolvedUrl,
            original: resolvedUrl,
          };

      return {
        id: m.id,
        property_id: m.propertyId,
        url: resolvedUrl,
        image_url: resolvedUrl,
        alt_text: m.altText || '',
        title: m.altText || '',
        description: meta.description || '',
        category: m.category || 'general',
        sort_order: m.sortOrder || 0,
        is_featured: m.isCover || false,
        is_cover: m.isCover || false,
        metadata: meta,
        sizes,
        created_at: m.createdAt.toISOString(),
        updated_at: m.updatedAt.toISOString(),
      };
    });

    const maxQuota = 40;
    const remainingQuota = Math.max(0, maxQuota - images.length);

    return c.json({
      success: true,
      message: 'Galeri villa berhasil dimuat',
      data: {
        villa_id: prop.id,
        villa_slug: prop.slug,
        villa_name: prop.name,
        total: images.length,
        max_quota: maxQuota,
        remaining_quota: remainingQuota,
        images,
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 2. GET GALLERY STATS ───────────────────────────────────────────────────
galleryApp.get('/:id/gallery/stats', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('id'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const mediaList = await db
      .select()
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, prop.id));

    const categories: Record<string, number> = {};
    let featured = 0;
    let cover = 0;

    for (const m of mediaList) {
      const cat = m.category || 'general';
      categories[cat] = (categories[cat] || 0) + 1;
      if (m.isCover) cover++;
    }

    return c.json({
      success: true,
      message: 'Statistik galeri berhasil diambil',
      data: {
        total: mediaList.length,
        max_quota: 40,
        remaining_quota: Math.max(0, 40 - mediaList.length),
        featured,
        cover,
        categories,
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 3. UPLOAD SINGLE PHOTO BUNDLE (4 sizes WebP to Cloudflare R2) ────────────
galleryApp.post('/:id/gallery/upload', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('id'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, prop.id));
    const currentCount = Number(countResult?.count || 0);

    if (currentCount >= 40) {
      return c.json(
        {
          success: false,
          message: `Batas kuota foto untuk villa ${prop.name} sudah tercapai (maksimal 40 foto). Silakan hapus foto lama sebelum mengunggah yang baru.`,
        },
        400
      );
    }

    const formData = await c.req.formData();
    const rawCategory = (formData.get('category') as string) || 'general';
    const altText = (formData.get('alt_text') as string) || (formData.get('title') as string) || '';
    const isCover = formData.get('is_cover') === 'true' || formData.get('is_cover') === '1';
    const sortOrderParam = formData.get('sort_order') as string | null;

    const cleanCategory =
      rawCategory
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-_]/g, '') || 'general';

    const thumbnailFile = formData.get('thumbnail') as File | null;
    const mediumFile = formData.get('medium') as File | null;
    const highFile = formData.get('high') as File | null;
    const originalFile = formData.get('original') as File | null;
    const fallbackFile = formData.get('file') as File | null;

    if (!thumbnailFile && !mediumFile && !highFile && !originalFile && !fallbackFile) {
      return c.json({ success: false, message: 'Tidak ada file gambar yang diunggah' }, 400);
    }

    const existingCategoryMedia = await db
      .select()
      .from(propertyMedia)
      .where(and(eq(propertyMedia.propertyId, prop.id), eq(propertyMedia.category, cleanCategory)));

    let maxIdx = 0;
    for (const m of existingCategoryMedia) {
      const match = m.url.match(new RegExp(`${cleanCategory}-(\\d+)\\.webp`));
      if (match && match[1]) {
        const n = parseInt(match[1], 10);
        if (n > maxIdx) maxIdx = n;
      }
    }
    const nextIndex = maxIdx > 0 ? maxIdx + 1 : existingCategoryMedia.length + 1;
    const fileName = `${cleanCategory}-${nextIndex}.webp`;

    const r2PublicUrl = (process.env.R2_PUBLIC_URL || 'https://storage.mamangaldi.com').replace(/\/+$/, '');
    const baseKey = `villas/${prop.slug}/${cleanCategory}`;
    const sizesUrls: Record<string, string> = {};

    const uploadTasks: Array<Promise<void>> = [];
    const queuePut = (sizeKey: string, file: File | null) => {
      if (!file) return;
      const key = `${baseKey}/${sizeKey}/${fileName}`;
      uploadTasks.push(
        file.arrayBuffer().then(async (ab) => {
          await storage.put(key, Buffer.from(ab), 'image/webp');
          sizesUrls[sizeKey] = `${r2PublicUrl}/${key}`;
        })
      );
    };

    queuePut('thumbnail', thumbnailFile);
    queuePut('medium', mediumFile);
    queuePut('high', highFile);
    queuePut('original', originalFile);
    await Promise.all(uploadTasks);

    if (fallbackFile && Object.keys(sizesUrls).length === 0) {
      const key = `${baseKey}/original/${fileName}`;
      const buf = Buffer.from(await fallbackFile.arrayBuffer());
      await storage.put(key, buf, fallbackFile.type || 'image/webp');
      const url = `${r2PublicUrl}/${key}`;
      sizesUrls.original = url;
      sizesUrls.high = url;
      sizesUrls.medium = url;
      sizesUrls.thumbnail = url;
    }

    const primaryUrl = sizesUrls.high || sizesUrls.original || sizesUrls.medium || sizesUrls.thumbnail;
    if (!sizesUrls.thumbnail) sizesUrls.thumbnail = primaryUrl;
    if (!sizesUrls.medium) sizesUrls.medium = primaryUrl;
    if (!sizesUrls.high) sizesUrls.high = primaryUrl;
    if (!sizesUrls.original) sizesUrls.original = primaryUrl;

    const sortOrder = sortOrderParam !== null ? parseInt(sortOrderParam) : currentCount + 1;

    const [newMedia] = await db
      .insert(propertyMedia)
      .values({
        propertyId: prop.id,
        type: 'image',
        url: primaryUrl,
        altText: altText || `${prop.name} - ${cleanCategory}`,
        category: cleanCategory,
        isCover: isCover,
        sortOrder: sortOrder,
        metadata: {
          fileName,
          category: cleanCategory,
          sizes: sizesUrls,
        },
      })
      .returning();

    if (isCover) {
      await db
        .update(propertyMedia)
        .set({ isCover: false })
        .where(and(eq(propertyMedia.propertyId, prop.id), sql`id != ${newMedia.id}`));
    }

    await Promise.all([
      JsonGeneratorService.generateVillaDetailJson(prop.id),
      JsonGeneratorService.generateGalleryJson(),
      JsonGeneratorService.generateIndexJson(),
    ]);
    JsonGeneratorService.triggerNextjsRevalidation('gallery', undefined, { force: true }).catch(() => {});

    return c.json(
      {
        success: true,
        message: `Foto ${fileName} berhasil diunggah ke Cloudflare R2`,
        data: {
          id: newMedia.id,
          property_id: newMedia.propertyId,
          url: newMedia.url,
          image_url: newMedia.url,
          alt_text: newMedia.altText,
          category: newMedia.category,
          is_cover: newMedia.isCover,
          is_featured: newMedia.isCover,
          sort_order: newMedia.sortOrder,
          metadata: newMedia.metadata,
          sizes: sizesUrls,
        },
      },
      201
    );
  } catch (err: any) {
    console.error('❌ Upload error:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4. BATCH UPLOAD MULTIPLE PHOTOS ────────────────────────────────────────
galleryApp.post('/:id/gallery/batch-upload', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('id'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const formData = await c.req.formData();
    const countParam = formData.get('batch_count') as string | null;
    const batchCount = countParam ? parseInt(countParam) : 0;

    if (batchCount <= 0) {
      return c.json({ success: false, message: 'Parameter batch_count tidak valid' }, 400);
    }

    if (batchCount > 10) {
      return c.json(
        {
          success: false,
          message: 'Maksimal 10 file dalam satu sesi upload untuk menjaga performa.',
        },
        400
      );
    }

    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, prop.id));
    const currentCount = Number(countResult?.count || 0);

    if (currentCount + batchCount > 40) {
      return c.json(
        {
          success: false,
          message: `Upload melebihi batas kuota. Villa ${prop.name} memiliki ${currentCount} foto (kuota tersisa: ${
            40 - currentCount
          } foto). Anda mencoba mengunggah ${batchCount} foto.`,
        },
        400
      );
    }

    const r2PublicUrl = (process.env.R2_PUBLIC_URL || 'https://storage.mamangaldi.com').replace(/\/+$/, '');
    const uploadedImages: any[] = [];

    const existingMedia = await db
      .select()
      .from(propertyMedia)
      .where(eq(propertyMedia.propertyId, prop.id));

    const categoryMaxIdx: Record<string, number> = {};
    for (const m of existingMedia) {
      const cat = (m.category || 'general').toLowerCase();
      if (!categoryMaxIdx[cat]) categoryMaxIdx[cat] = 0;
      const match = m.url.match(new RegExp(`${cat}-(\\d+)\\.webp`));
      if (match && match[1]) {
        const n = parseInt(match[1], 10);
        if (n > categoryMaxIdx[cat]) categoryMaxIdx[cat] = n;
      }
    }

    // Prepare deterministic file names & sort orders first
    const preparedItems = Array.from({ length: batchCount }, (_, i) => {
      const rawCat = (formData.get(`photos[${i}][category]`) as string) || 'general';
      const cleanCat =
        rawCat
          .toLowerCase()
          .trim()
          .replace(/\s+/g, '-')
          .replace(/[^a-z0-9-_]/g, '') || 'general';
      const altText = (formData.get(`photos[${i}][alt_text]`) as string) || '';
      const isCover =
        formData.get(`photos[${i}][is_cover]`) === 'true' || formData.get(`photos[${i}][is_cover]`) === '1';

      categoryMaxIdx[cleanCat] = (categoryMaxIdx[cleanCat] || 0) + 1;
      const nextIdx = categoryMaxIdx[cleanCat];
      const fileName = `${cleanCat}-${nextIdx}.webp`;
      const baseKey = `villas/${prop.slug}/${cleanCat}`;

      return {
        index: i,
        cleanCat,
        altText,
        isCover,
        fileName,
        baseKey,
        files: {
          thumbnail: formData.get(`photos[${i}][thumbnail]`) as File | null,
          medium: formData.get(`photos[${i}][medium]`) as File | null,
          high: formData.get(`photos[${i}][high]`) as File | null,
          original: formData.get(`photos[${i}][original]`) as File | null,
        },
        sizesUrls: {} as Record<string, string>,
      };
    });

    // Flatten all R2 uploads and run with bounded concurrency (8 at a time)
    const uploadJobs: Array<() => Promise<void>> = [];
    for (const item of preparedItems) {
      for (const sizeKey of ['thumbnail', 'medium', 'high', 'original'] as const) {
        const file = item.files[sizeKey];
        if (!file) continue;
        const key = `${item.baseKey}/${sizeKey}/${item.fileName}`;
        uploadJobs.push(async () => {
          const buf = Buffer.from(await file.arrayBuffer());
          await storage.put(key, buf, 'image/webp');
          item.sizesUrls[sizeKey] = `${r2PublicUrl}/${key}`;
        });
      }
    }

    const CONCURRENCY = 8;
    let cursor = 0;
    await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, uploadJobs.length) }, async () => {
        while (cursor < uploadJobs.length) {
          const job = uploadJobs[cursor++];
          await job();
        }
      })
    );

    // Insert DB records sequentially to preserve sort order
    for (const item of preparedItems) {
      const { sizesUrls, cleanCat, altText, isCover, fileName, index: i } = item;
      const primaryUrl = sizesUrls.high || sizesUrls.original || sizesUrls.medium || sizesUrls.thumbnail;
      if (!sizesUrls.thumbnail) sizesUrls.thumbnail = primaryUrl;
      if (!sizesUrls.medium) sizesUrls.medium = primaryUrl;
      if (!sizesUrls.high) sizesUrls.high = primaryUrl;
      if (!sizesUrls.original) sizesUrls.original = primaryUrl;

      const [record] = await db
        .insert(propertyMedia)
        .values({
          propertyId: prop.id,
          type: 'image',
          url: primaryUrl,
          altText: altText || `${prop.name} - ${cleanCat}`,
          category: cleanCat,
          isCover: isCover,
          sortOrder: currentCount + i + 1,
          metadata: {
            fileName,
            category: cleanCat,
            sizes: sizesUrls,
          },
        })
        .returning();

      if (isCover) {
        await db
          .update(propertyMedia)
          .set({ isCover: false })
          .where(and(eq(propertyMedia.propertyId, prop.id), sql`id != ${record.id}`));
      }

      uploadedImages.push({
        id: record.id,
        property_id: record.propertyId,
        url: record.url,
        category: record.category,
        is_cover: record.isCover,
        sort_order: record.sortOrder,
        sizes: sizesUrls,
      });
    }

    await Promise.all([
      JsonGeneratorService.generateVillaDetailJson(prop.id),
      JsonGeneratorService.generateGalleryJson(),
      JsonGeneratorService.generateIndexJson(),
    ]);
    JsonGeneratorService.triggerNextjsRevalidation('gallery', undefined, { force: true }).catch(() => {});

    return c.json(
      {
        success: true,
        message: `${uploadedImages.length} foto berhasil diunggah ke Cloudflare R2`,
        data: {
          total_uploaded: uploadedImages.length,
          images: uploadedImages,
        },
      },
      201
    );
  } catch (err: any) {
    console.error('❌ Batch upload error:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4b. BATCH UPDATE GALLERY IMAGES (ONLY CHANGED PHOTOS) ───────────────────
galleryApp.put('/:id/gallery/batch-update', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('id'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const body = await c.req.json();
    const items: any[] = Array.isArray(body?.images) ? body.images : [];

    if (items.length === 0) {
      return c.json({ success: false, message: 'Tidak ada foto yang diubah' }, 400);
    }

    let coverMediaId: number | null = null;
    const updatedRows: any[] = [];

    for (const item of items) {
      const mediaId = Number(item?.id);
      if (!mediaId || Number.isNaN(mediaId)) continue;

      const [existing] = await db
        .select()
        .from(propertyMedia)
        .where(and(eq(propertyMedia.id, mediaId), eq(propertyMedia.propertyId, prop.id)));
      if (!existing) continue;

      const existingMeta = (existing.metadata as Record<string, any>) || {};
      const nextMeta = { ...existingMeta };

      const updateData: Partial<typeof propertyMedia.$inferInsert> = {
        updatedAt: new Date(),
      };

      if (item.category !== undefined) {
        const cleanCat = String(item.category).toLowerCase().trim().replace(/\s+/g, '-');
        updateData.category = cleanCat;
        nextMeta.category = cleanCat;
      }
      if (item.alt_text !== undefined || item.title !== undefined) {
        updateData.altText = item.alt_text ?? item.title;
      }
      if (item.description !== undefined) {
        nextMeta.description = item.description;
      }
      if (item.sort_order !== undefined) {
        updateData.sortOrder = Number(item.sort_order);
      }
      if (item.is_cover !== undefined) {
        updateData.isCover = Boolean(item.is_cover);
        if (updateData.isCover) {
          coverMediaId = mediaId;
        }
      }

      updateData.metadata = nextMeta;

      const [updated] = await db
        .update(propertyMedia)
        .set(updateData)
        .where(eq(propertyMedia.id, mediaId))
        .returning();

      if (updated) updatedRows.push(updated);
    }

    if (coverMediaId !== null) {
      await db
        .update(propertyMedia)
        .set({ isCover: false })
        .where(and(eq(propertyMedia.propertyId, prop.id), sql`id != ${coverMediaId}`));
    }

    await Promise.all([
      JsonGeneratorService.generateVillaDetailJson(prop.id),
      JsonGeneratorService.generateGalleryJson(),
      JsonGeneratorService.generateIndexJson(),
    ]);
    JsonGeneratorService.triggerNextjsRevalidation('gallery', undefined, { force: true }).catch(() => {});

    return c.json({
      success: true,
      message: `${updatedRows.length} foto berhasil diperbarui`,
      data: updatedRows,
    });
  } catch (err: any) {
    console.error('❌ Batch update gallery error:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 5. UPDATE GALLERY IMAGE METADATA ───────────────────────────────────────
galleryApp.put('/:id/gallery/:mediaId', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('id'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const mediaId = parseInt(c.req.param('mediaId') || '0');
    const body = await c.req.json();

    const [existing] = await db
      .select()
      .from(propertyMedia)
      .where(and(eq(propertyMedia.id, mediaId), eq(propertyMedia.propertyId, prop.id)));

    if (!existing) {
      return c.json({ success: false, message: 'Foto tidak ditemukan' }, 404);
    }

    const updateData: Partial<typeof propertyMedia.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (body.category !== undefined) {
      updateData.category = String(body.category).toLowerCase().trim().replace(/\s+/g, '-');
    }
    if (body.alt_text !== undefined || body.title !== undefined) {
      updateData.altText = body.alt_text ?? body.title;
    }
    if (body.sort_order !== undefined) {
      updateData.sortOrder = Number(body.sort_order);
    }
    if (body.is_cover !== undefined) {
      updateData.isCover = Boolean(body.is_cover);
      if (updateData.isCover) {
        await db
          .update(propertyMedia)
          .set({ isCover: false })
          .where(and(eq(propertyMedia.propertyId, prop.id), sql`id != ${mediaId}`));
      }
    }

    const [updated] = await db
      .update(propertyMedia)
      .set(updateData)
      .where(eq(propertyMedia.id, mediaId))
      .returning();

    await JsonGeneratorService.generateVillaDetailJson(prop.id);
    await JsonGeneratorService.generateGalleryJson();
    await JsonGeneratorService.generateIndexJson();
    JsonGeneratorService.triggerNextjsRevalidation('gallery', undefined, { force: true }).catch(() => {});

    return c.json({
      success: true,
      message: 'Data foto berhasil diperbarui',
      data: updated,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 6. DELETE SINGLE GALLERY IMAGE ─────────────────────────────────────────
galleryApp.delete('/:id/gallery/:mediaId', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('id'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const mediaId = parseInt(c.req.param('mediaId') || '0');
    const [deleted] = await db
      .delete(propertyMedia)
      .where(and(eq(propertyMedia.id, mediaId), eq(propertyMedia.propertyId, prop.id)))
      .returning();

    if (!deleted) {
      return c.json({ success: false, message: 'Foto tidak ditemukan' }, 404);
    }

    const meta = deleted.metadata as any;
    if (meta?.sizes && typeof meta.sizes === 'object') {
      for (const sizeUrl of Object.values(meta.sizes)) {
        if (typeof sizeUrl === 'string') {
          const key = extractR2Key(sizeUrl);
          if (key) await storage.delete(key);
        }
      }
    } else if (deleted.url) {
      const key = extractR2Key(deleted.url);
      if (key) await storage.delete(key);
    }

    await JsonGeneratorService.generateVillaDetailJson(prop.id);
    await JsonGeneratorService.generateGalleryJson();
    await JsonGeneratorService.generateIndexJson();
    JsonGeneratorService.triggerNextjsRevalidation('gallery', undefined, { force: true }).catch(() => {});

    return c.json({
      success: true,
      message: 'Foto berhasil dihapus dari galeri dan Cloudflare R2',
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 7. BATCH DELETE GALLERY IMAGES ─────────────────────────────────────────
galleryApp.post('/:id/gallery/batch-delete', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('id'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const body = await c.req.json();
    const imageIds: number[] = body.image_ids || [];

    if (!Array.isArray(imageIds) || imageIds.length === 0) {
      return c.json({ success: false, message: 'Daftar ID foto tidak boleh kosong' }, 400);
    }

    const toDelete = await db
      .select()
      .from(propertyMedia)
      .where(and(eq(propertyMedia.propertyId, prop.id), inArray(propertyMedia.id, imageIds)));

    if (toDelete.length > 0) {
      await db
        .delete(propertyMedia)
        .where(and(eq(propertyMedia.propertyId, prop.id), inArray(propertyMedia.id, imageIds)));

      for (const item of toDelete) {
        const meta = item.metadata as any;
        if (meta?.sizes && typeof meta.sizes === 'object') {
          for (const sizeUrl of Object.values(meta.sizes)) {
            if (typeof sizeUrl === 'string') {
              const key = extractR2Key(sizeUrl);
              if (key) await storage.delete(key);
            }
          }
        } else if (item.url) {
          const key = extractR2Key(item.url);
          if (key) await storage.delete(key);
        }
      }
    }

    await JsonGeneratorService.generateVillaDetailJson(prop.id);
    await JsonGeneratorService.generateGalleryJson();
    await JsonGeneratorService.generateIndexJson();
    JsonGeneratorService.triggerNextjsRevalidation('gallery', undefined, { force: true }).catch(() => {});

    return c.json({
      success: true,
      message: `${toDelete.length} foto berhasil dihapus`,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 8. REORDER GALLERY IMAGES ──────────────────────────────────────────────
galleryApp.post('/:id/gallery/reorder', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('id'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const body = await c.req.json();
    const imageIds: number[] = body.image_ids || [];

    for (let i = 0; i < imageIds.length; i++) {
      await db
        .update(propertyMedia)
        .set({ sortOrder: i + 1, updatedAt: new Date() })
        .where(and(eq(propertyMedia.id, imageIds[i]), eq(propertyMedia.propertyId, prop.id)));
    }

    await JsonGeneratorService.generateVillaDetailJson(prop.id);
    await JsonGeneratorService.generateGalleryJson();
    await JsonGeneratorService.generateIndexJson();
    JsonGeneratorService.triggerNextjsRevalidation('gallery', undefined, { force: true }).catch(() => {});

    return c.json({
      success: true,
      message: 'Urutan foto berhasil disimpan',
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 9. BACKWARD COMPATIBILITY MEDIA ENDPOINTS ─────────────────────────────
galleryApp.post('/:id/media', authMiddleware, async (c) => {
  try {
    const propertyId = parseInt(c.req.param('id') || '0');
    const { url, alt_text, category, is_cover, sort_order } = await c.req.json();

    if (!url) {
      return c.json({ success: false, message: 'URL gambar wajib diisi' }, 400);
    }

    const [media] = await db
      .insert(propertyMedia)
      .values({
        propertyId,
        url,
        altText: alt_text || null,
        category: category || 'general',
        isCover: !!is_cover,
        sortOrder: sort_order || 0,
      })
      .returning();

    await JsonGeneratorService.generateVillaDetailJson(propertyId);
    await JsonGeneratorService.generateIndexJson();

    return c.json({ success: true, message: 'Media ditambahkan', data: media }, 201);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

galleryApp.delete('/media/:mediaId', authMiddleware, async (c) => {
  try {
    const mediaId = parseInt(c.req.param('mediaId') || '0');
    const [deleted] = await db.delete(propertyMedia).where(eq(propertyMedia.id, mediaId)).returning();
    if (!deleted) {
      return c.json({ success: false, message: 'Media tidak ditemukan' }, 404);
    }

    await JsonGeneratorService.generateVillaDetailJson(deleted.propertyId);
    await JsonGeneratorService.generateIndexJson();

    return c.json({ success: true, message: 'Media berhasil dihapus' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});
