import { notFound } from 'next/navigation';
import { fetchVillasFromR2, fetchVillaDetailFromR2, fetchVillaSlugsFromR2 } from '@/app/lib/r2';
import { fetchPublicCalendar } from '@/app/lib/public-api';
import { fetchAvailableAdmins } from '@/app/lib/whatsapp-admins';
import { transformVillaData } from './utils/transformers';
import VillaDetailClient from './VillaDetailClient';
import type { Metadata } from 'next';

// Static in production, fresh in dev via fetch-level no-store
export const revalidate = 0;
export const dynamic = 'force-dynamic';
export const dynamicParams = true; // allow dynamic rendering for slugs not in generateStaticParams

export async function generateStaticParams() {
  try {
    const slugs = await fetchVillaSlugsFromR2();
    return slugs.map((slug) => ({ id: slug }));
  } catch {
    return [];
  }
}

interface VillaDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: VillaDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const villa = await fetchVillaDetailFromR2(id);

  if (!villa) {
    return {
      title: 'Villa Not Found',
      description: 'The villa you are looking for could not be found.',
    };
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const villaUrl = `${baseUrl}/villa/${id}`;

  // Format villa name: ensure no dashes, proper capitalization
  // "villa-abah-1" -> "Villa Abah 1"
  // "Villa-Bosa-1" -> "Villa Bosa 1"
  const formatVillaName = (name: string | undefined, slug: string): string => {
    // If we have a name from database, use it but clean up any dashes
    if (name) {
      // Remove dashes and ensure proper spacing
      return name
        .replace(/-/g, ' ')  // Replace all dashes with spaces
        .replace(/\s+/g, ' ')  // Normalize multiple spaces to single space
        .trim();
    }

    // Fallback: Convert slug to readable name
    // "villa-abah-1" -> "Villa Abah 1"
    const formatted = slug
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

    return formatted;
  };

  const villaName = formatVillaName(villa.name, id);

  // Create SEO-friendly description without dashes
  const cleanDescription = villa.description
    ?.replace(/\s*-\s*/g, ' ')
    .replace(/\n/g, ' ')
    .trim()
    .substring(0, 155);

  // Build description based on available data
  // Check if we have valid room data (bedrooms must be positive number)
  const hasValidRoomData = villa.bedrooms && villa.bedrooms > 0;

  const description = cleanDescription || (
    hasValidRoomData
      ? `Sewa ${villaName} di Puncak dengan ${villa.bedrooms} kamar tidur dan ${villa.bathrooms || 1} kamar mandi. Fasilitas lengkap, kolam renang pribadi, harga terjangkau`
      : `Sewa ${villaName} di Puncak untuk liburan keluarga dengan fasilitas lengkap, kolam renang pribadi, dan pemandangan indah. Harga terjangkau mulai 1 jutaan`
  );

  // Get villa thumbnail/cover image for OG image (primary)
  const coverImage = villa.thumbnail || villa.media?.cover_image?.image_url || villa.media?.thumbnail;
  const villaImageUrl = coverImage?.startsWith('http')
    ? coverImage
    : coverImage
      ? `${baseUrl}${coverImage}`
      : null;

  // Fallback to logo only if no villa image available
  const logoUrl = `${baseUrl}/images/villas/elhafz-1/thumbnail.jpg`;
  const primaryImage = villaImageUrl || logoUrl;
  const primaryImageAlt = villaImageUrl ? villaName : 'Mamang Aldi';

  return {
    title: villaName,
    description,
    keywords: `${villaName}, villa puncak, sewa villa, villa ${villa.bedrooms} kamar, villa cipanas, villa bogor, villa murah puncak`,
    openGraph: {
      title: villaName,
      description,
      url: villaUrl,
      siteName: 'Mamang Aldi',
      images: [
        {
          url: primaryImage,
          width: 1200,
          height: 630,
          alt: primaryImageAlt,
          type: villaImageUrl ? 'image/jpeg' : 'image/png',
        },
      ],
      locale: 'id_ID',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: villaName,
      description,
      images: [primaryImage],
    },
    alternates: {
      canonical: villaUrl,
      
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

export default async function VillaDetailPage({ params }: VillaDetailPageProps) {
  const { id } = await params;

  // Fetch villa data dari R2 (detail JSON per-villa)
  const villa = await fetchVillaDetailFromR2(id);

  if (!villa) {
    notFound();
  }

  // Fetch kalender per-villa (6 bulan) agar section ketersediaan selalu up-to-date,
  // tidak mengandalkan villa detail JSON yang stale.
  let calendarData: any = null;
  try {
    const today = new Date();
    const startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    const endDate = new Date(today.getFullYear(), today.getMonth() + 6, 0);
    const fmt = (d: Date) => d.toISOString().split('T')[0];
    const calendarResponse = await fetchPublicCalendar({
      id: String((villa as any).id ?? id),
      start_date: fmt(startDate),
      end_date: fmt(endDate),
      include_pricing: true,
      include_discounts: true,
      include_bookings: true,
    });
    const villaSlug = (villa as any).slug || id;
    const match =
      calendarResponse.data.find(
        (entry: any) =>
          entry.villa_slug === villaSlug ||
          entry.slug === villaSlug ||
          String(entry.id) === String((villa as any).id ?? id) ||
          (entry.villa_name || '').toLowerCase().replace(/\s+/g, '-') === villaSlug
      ) || calendarResponse.data[0];
    if (match) {
      // reuse convert logic minimal: build VillaData-like object
      const dates = match.dates || [];
      const bookedDates = dates.filter((d: any) => d.events?.is_booked || d.is_booked).map((d: any) => d.date);
      const maintenanceDates = dates.filter((d: any) => d.events?.is_maintenance || d.is_maintenance || d.status === 'maintenance').map((d: any) => d.date);
      const datePrices: Record<string, any> = {};
      dates.forEach((d: any) => {
        const base = parseFloat((d.base_price ?? d.price ?? 0).toString());
        const final = parseFloat((d.final_price ?? d.price ?? 0).toString());
        datePrices[d.date] = { base, final, hasDiscount: final < base, rule: d.pricing_rule, promo: d.promotion };
      });
      calendarData = {
        ...match,
        bookedDates,
        maintenanceDates,
        datePrices,
        dates,
        pricing: match.pricing || (villa as any).pricing,
      };
    }
  } catch (err) {
    console.error('Failed to load villa calendar data:', err);
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const villaUrl = `${baseUrl}/villa/${id}`;

  const formatVillaName = (name: string | undefined, slug: string): string => {
    if (name) {
      return name
        .replace(/-/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }
    const formatted = slug
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    return formatted;
  };

  const villaName = formatVillaName(villa.name, id);

  const cleanDescription = villa.description
    ?.replace(/\s*-\s*/g, ' ')
    .replace(/\n/g, ' ')
    .trim()
    .substring(0, 155);

  const hasValidRoomData = villa.bedrooms && villa.bedrooms > 0;

  const description = cleanDescription || (
    hasValidRoomData
      ? `Sewa ${villaName} di Puncak dengan ${villa.bedrooms} kamar tidur dan ${villa.bathrooms || 1} kamar mandi. Fasilitas lengkap, kolam renang pribadi, harga terjangkau`
      : `Sewa ${villaName} di Puncak untuk liburan keluarga dengan fasilitas lengkap, kolam renang pribadi, dan pemandangan indah. Harga terjangkau mulai 1 jutaan`
  );

  // Gallery: baca dari gallery → gallery_images → media.gallery
  const FALLBACK_IMAGE = '/images/fallback.webp';
  const mediaGallery: any[] = ((villa as any).media?.gallery || []).map((url: string) => ({ url }));
  const rawGallery: any[] = (villa as any).gallery?.length
    ? (villa as any).gallery
    : villa.gallery_images?.length
      ? villa.gallery_images
      : mediaGallery;

  // Transform ke VillaImage interface — gunakan fullUrl untuk kualitas terbaik
  let galleryImages = rawGallery.map((img: any, index: number) => ({
    id: img.id ?? `gallery-${index}`,
    url: img.fullUrl || img.imageUrl || img.url || FALLBACK_IMAGE,
    imageUrl: img.fullUrl || img.imageUrl || img.url || FALLBACK_IMAGE,
    thumbUrl: img.thumbUrl || img.thumbnailUrl || img.imageUrl || img.url || FALLBACK_IMAGE,
    fullUrl: img.fullUrl || img.imageUrl || img.url || FALLBACK_IMAGE,
    title: img.title || img.altText || img.alt || 'Villa Image',
    category: img.category || 'other',
    featured: img.isFeatured || img.isCover || img.featured || index === 0,
    caption: img.caption,
  }));

  // Jika gallery masih kosong, pakai thumbnail sebagai fallback
  if (galleryImages.length === 0) {
    const thumb = (villa as any).media?.thumbnail || (villa as any).thumbnail || FALLBACK_IMAGE;
    galleryImages = [{
      id: 'gallery-fallback',
      url: thumb,
      imageUrl: thumb,
      thumbUrl: thumb,
      fullUrl: thumb,
      title: (villa as any).name || 'Villa Image',
      category: 'other',
      featured: true,
      caption: undefined,
    }];
  }


  // Transform villa data into the detailed shape
  const villaWithId = transformVillaData(villa, galleryImages);

  const availableAdmins = await fetchAvailableAdmins();

  return (
    <VillaDetailClient
      villa={villaWithId}
      galleryImages={galleryImages}
      admins={availableAdmins}
      calendarData={calendarData}
    />
  );
}
