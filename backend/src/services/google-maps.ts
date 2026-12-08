/**
 * Layanan integrasi Google Maps & Apify Google Places Scraper
 */

export interface GooglePlaceReview {
  author_name: string;
  author_photo_url: string | null;
  rating: number;
  review_text: string;
  review_date: string | null;
  published_at_date: string | null;
  review_url: string | null;
}

export interface GooglePlaceResult {
  title: string;
  address: string;
  latitude: string;
  longitude: string;
  maps_url: string;
  gmaps: string;
  city: string;
  postalCode: string;
  countryCode: string;
  phone: string;
  website: string;
  rating: string;
  review_count: number;
  reviews_count: number;
  reviewsCount: number;
  categoryName?: string;
  reviews: GooglePlaceReview[];
}

/**
 * Filter ulasan bintang 5 dengan usia maksimal 1 tahun dan diurutkan dari yang paling terbaru
 */
export function extractTopReviews(rawReviews: any[], limit = 5): GooglePlaceReview[] {
  if (!Array.isArray(rawReviews) || rawReviews.length === 0) return [];

  const now = new Date();
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(now.getFullYear() - 1);

  // Helper: cek apakah ulasan maksimal 1 tahun yang lalu
  const isWithinOneYear = (r: any): boolean => {
    if (r.publishedAtDate) {
      const d = new Date(r.publishedAtDate);
      if (!isNaN(d.getTime())) {
        return d >= oneYearAgo;
      }
    }
    if (typeof r.publishAt === 'string') {
      const text = r.publishAt.toLowerCase();
      if (/\b[2-9]\d*\s*tahun/.test(text)) return false;
      return true;
    }
    return true;
  };

  // Sort: urutkan dari tanggal terbaru (newest first), lalu panjang teks ulasan
  const sorted = [...rawReviews].sort((a, b) => {
    const timeA = a.publishedAtDate ? new Date(a.publishedAtDate).getTime() : 0;
    const timeB = b.publishedAtDate ? new Date(b.publishedAtDate).getTime() : 0;
    if (timeB !== timeA) return timeB - timeA;
    const aLen = (a.text || '').trim().length;
    const bLen = (b.text || '').trim().length;
    return bLen - aLen;
  });

  // 1. Prioritas utama: Bintang 5, ada teks ulasan, dan maksimal 1 tahun yang lalu
  const fiveStarsRecentWithText = sorted.filter(
    (r) => Number(r.stars) === 5 && (r.text || '').trim().length > 0 && isWithinOneYear(r)
  );

  let selected = fiveStarsRecentWithText.slice(0, limit);

  // 2. Jika kurang dari limit, lengkapi dengan bintang 5 maksimal 1 tahun yang lalu tanpa teks
  if (selected.length < limit) {
    const selectedSet = new Set(selected);
    const fiveStarsRecent = sorted.filter((r) => Number(r.stars) === 5 && isWithinOneYear(r));
    for (const r of fiveStarsRecent) {
      if (!selectedSet.has(r)) {
        selected.push(r);
        selectedSet.add(r);
        if (selected.length >= limit) break;
      }
    }
  }

  // 3. Fallback jika ulasan dalam 1 tahun terakhir masih kurang dari limit:
  // Lengkapi dengan review bintang 5 terbaru lainnya yang ada
  if (selected.length < limit) {
    const selectedSet = new Set(selected);
    const otherFiveStars = sorted.filter((r) => Number(r.stars) === 5);
    for (const r of otherFiveStars) {
      if (!selectedSet.has(r)) {
        selected.push(r);
        selectedSet.add(r);
        if (selected.length >= limit) break;
      }
    }
  }

  return selected.map((r) => ({
    author_name: r.name || 'Tamu Google Maps',
    author_photo_url: r.reviewerPhotoUrl || null,
    rating: Number(r.stars || 5),
    review_text: r.text || '',
    review_date: r.publishAt || null,
    published_at_date: r.publishedAtDate ? new Date(r.publishedAtDate).toISOString() : null,
    review_url: r.reviewUrl || null,
  }));
}

/**
 * Resolusi shortlink Google Maps (share.google, maps.app.goo.gl, goo.gl) ke full URL atau search query
 */
export async function resolveGoogleUrl(inputUrl: string): Promise<{ isSearch: boolean; value: string }> {
  if (!inputUrl) return { isSearch: false, value: inputUrl };
  try {
    if (inputUrl.includes('share.google') || inputUrl.includes('goo.gl') || inputUrl.includes('maps.app.goo.gl')) {
      const res = await fetch(inputUrl, { redirect: 'follow' });
      const finalUrl = res.url;
      if (finalUrl.includes('q=')) {
        const urlObj = new URL(finalUrl);
        const q = urlObj.searchParams.get('q');
        if (q && !q.includes('http')) {
          return { isSearch: true, value: decodeURIComponent(q.replace(/\+/g, ' ')) };
        }
      }
      const text = await res.text();
      const match = text.match(/search\?q=([^&\"'>]+)/);
      if (match && match[1]) {
        return { isSearch: true, value: decodeURIComponent(match[1].replace(/\+/g, ' ')) };
      }
      return { isSearch: false, value: finalUrl };
    }
  } catch (e) {
    console.warn('Failed to resolve short url:', e);
  }
  return { isSearch: false, value: inputUrl };
}

/**
 * Scrape data lokasi dan review Google Maps menggunakan Apify Google Places Crawler
 */
export async function scrapeGooglePlaceDetails(params: {
  url?: string;
  search?: string;
  limitReviews?: number;
}): Promise<GooglePlaceResult> {
  const token = process.env.APIFY_API_TOKEN;
  if (!token) {
    throw new Error('APIFY_API_TOKEN belum dikonfigurasi di server');
  }

  const { url, search, limitReviews = 5 } = params;
  if (!url && !search) {
    throw new Error('Harap masukkan URL Google Maps atau kata kunci pencarian lokasi');
  }

  const inputPayload: any = {
    maxCrawledPlacesPerSearch: 1,
    language: 'id',
    scrapeReviews: true,
    maxReviews: 25, // 25 ulasan terbaru sudah cukup untuk mengambil 5 bintang 5 dalam 1 tahun terakhir & 2x lebih cepat
    reviewsSort: 'newest',
    maxImages: 0,
    scrapeDirectories: false,
    includeWebResults: false,
  };

  if (url && typeof url === 'string' && url.startsWith('http')) {
    const resolved = await resolveGoogleUrl(url);
    if (resolved.isSearch) {
      inputPayload.searchStringsArray = [resolved.value];
    } else {
      inputPayload.startUrls = [{ url: resolved.value }];
    }
  } else {
    inputPayload.searchStringsArray = [search || url];
  }

  const apifyUrl = `https://api.apify.com/v2/acts/compass~crawler-google-places/run-sync-get-dataset-items?token=${token}&memory=1024`;

  const res = await fetch(apifyUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(inputPayload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal menjalankan Apify: ${errText}`);
  }

  const items: any = await res.json();
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Lokasi tidak ditemukan di Google Maps');
  }

  const item = items[0];
  const lat = item.location?.lat != null ? String(item.location.lat) : '';
  const lng = item.location?.lng != null ? String(item.location.lng) : '';

  const selectedReviews = extractTopReviews(item.reviews, limitReviews);
  const totalReviewsCount = item.reviewsCount ?? selectedReviews.length;
  const totalRating = item.totalScore != null ? String(item.totalScore) : '5.0';

  return {
    title: item.title || '',
    address: item.address || '',
    latitude: lat,
    longitude: lng,
    maps_url: item.url || (lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : ''),
    gmaps: lat && lng
      ? `<iframe src="https://maps.google.com/maps?q=${lat},${lng}&hl=id&z=15&output=embed" width="100%" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>`
      : item.url || '',
    city: item.city || '',
    postalCode: item.postalCode || '',
    countryCode: item.countryCode || 'ID',
    phone: item.phone || '',
    website: item.website || '',
    rating: totalRating,
    review_count: totalReviewsCount,
    reviews_count: totalReviewsCount,
    reviewsCount: totalReviewsCount,
    categoryName: item.categoryName,
    reviews: selectedReviews,
  };
}
