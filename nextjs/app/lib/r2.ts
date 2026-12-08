
import { Villa } from '@/app/types/villa';

function getStorageBase(): string {
  return (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '');
}

async function fetchR2Json<T>(path: string): Promise<T | null> {
  const base = getStorageBase();
  if (!base) return null;

  const url = `${base}/${path.replace(/^\//, '')}`;

  try {
    const res = await fetch(url, {
      cache: 'force-cache',
      next: { revalidate: 60, tags: ['r2-json'] },
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      return null;
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchVillasFromR2(): Promise<Villa[]> {
  // 1. Fetch dari Cloudflare R2 dengan force-cache on-demand
  try {
    const data = await fetchR2Json<Villa[]>('json/index.json');
    if (Array.isArray(data) && data.length > 0) return data;
  } catch {
    // fallback ke local jika R2 offline
  }

  // 2. Fallback ke data JSON lokal jika R2 belum siap atau gagal
  try {
    const { getLocalVillas } = await import('@/lib/local-villas');
    const local = await getLocalVillas();
    if (Array.isArray(local) && local.length > 0) return local;
  } catch {
    // ignore
  }

  return [];
}

export async function fetchVillaDetailFromR2(slug: string): Promise<Villa | null> {
  // 1. Fetch dari Cloudflare R2 dengan force-cache on-demand
  try {
    const data = await fetchR2Json<Villa>(`json/${slug}.json`);
    if (data) return data;
  } catch {
    // fallback ke local jika R2 offline
  }

  // 2. Fallback ke data JSON lokal jika R2 belum siap atau gagal
  try {
    const { getLocalVillas } = await import('@/lib/local-villas');
    const local = await getLocalVillas();
    const found = local.find((v: Villa) => v.slug === slug || v.id === slug);
    if (found) return found;
  } catch {
    // ignore
  }

  return null;
}

export async function fetchVillaSlugsFromR2(): Promise<string[]> {
  try {
    const villas = await fetchVillasFromR2();
    return villas.map((v) => v.slug).filter(Boolean);
  } catch {
    return [];
  }
}

export async function fetchDiscountsFromR2(): Promise<any> {
  try {
    return await fetchR2Json<any>('json/discounts.json');
  } catch {
    return { data: [], meta: { total_active: 0 } };
  }
}

// ─── Availability (per-villa, ringan) ────────────────────────────────────────

export interface R2AvailabilityData {
  id: string;
  slug: string;
  booked_dates: string[];
  maintenance_dates?: string[];
  unavailable_dates?: string[];
  range_start: string;
  range_end: string;
  updated_at: string;
}

export interface R2AvailabilityIndex {
  updated_at: string;
  villas: Record<string, string>; // slug -> last updated ISO string
}

/**
 * Fetch availability data per-villa dari R2.
 * File kecil (~1–5KB), CDN-friendly, update per-villa independent.
 * revalidate: 60 detik (availability bisa berubah karena booking baru).
 */
export async function fetchAvailabilityFromR2(slug: string): Promise<R2AvailabilityData | null> {
  const base = getStorageBase();
  if (!base) return null;
  const url = `${base}/json/availability/${slug}.json`;
  const isDev = process.env.NODE_ENV === 'development';

  try {
    const res = await fetch(url, {
      cache: isDev ? 'no-store' : 'force-cache',
      next: isDev ? undefined : { revalidate: 60, tags: ['r2-json', `r2-availability-${slug}`] },
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) return null;
    return res.json() as Promise<R2AvailabilityData>;
  } catch {
    return null;
  }
}

/**
 * Fetch availability index (meta timestamps per villa) dari R2.
 * Berguna untuk mendeteksi villa mana yang punya update terbaru.
 */
export async function fetchAvailabilityIndexFromR2(): Promise<R2AvailabilityIndex | null> {
  try {
    const res = await fetchR2Json<R2AvailabilityIndex>('json/availability/index.json');
    return res;
  } catch {
    return null;
  }
}

/**
 * Fetch all gallery images from global gallery.json on R2.
 */
export async function fetchGalleryFromR2(): Promise<any[]> {
  try {
    const data = await fetchR2Json<any[]>('json/gallery.json');
    if (Array.isArray(data) && data.length > 0) return data;
  } catch {
    // fallback ke local jika R2 offline
  }

  try {
    const { getLocalVillas } = await import('@/lib/local-villas');
    const local = await getLocalVillas();
    const fallbackList: any[] = [];
    local.forEach((villa: any) => {
      const imgs = villa.gallery_images || [];
      imgs.forEach((img: any, idx: number) => {
        fallbackList.push({
          id: img.id || `${villa.slug}-${idx}`,
          villaId: villa.slug,
          category: img.category || 'other',
          imageUrl: img.url || img.imageUrl,
          originalUrl: img.url || img.imageUrl,
          altText: img.alt || `${villa.name} - ${img.category || 'photo'}`,
          order: idx,
          isFeatured: !!img.isFeatured,
          villas: {
            id: villa.slug,
            slug: villa.slug,
            name: villa.name,
          },
        });
      });
    });
    return fallbackList;
  } catch {
    return [];
  }
}

/**
 * Fetch full calendar data from R2 json/calendar.json.
 */
export async function fetchCalendarFromR2(): Promise<any[]> {
  if (process.env.NODE_ENV === 'development') {
    return [];
  }

  try {
    const data = await fetchR2Json<any>('json/calendar.json');
    if (Array.isArray(data)) return data;
    if (data?.data && Array.isArray(data.data)) return data.data;
    return [];
  } catch {
    return [];
  }
}

/**
 * Fetch aggregated gallery thumbnails per villa from R2.
 */
export async function fetchCalendarThumbsFromR2(): Promise<Record<string, { header: string | null; gallery: { url: string; category: string | null }[] }>> {
  const base = getStorageBase();
  if (!base) return {};

  try {
    const villas = await fetchVillasFromR2();
    const groupedData: Record<string, { header: string | null; gallery: { url: string; category: string | null }[] }> = {};

    await Promise.all(
      villas.map(async (v) => {
        try {
          const detailRes = await fetch(`${base}/json/${v.slug}.json`, {
            cache: 'force-cache',
            next: { tags: ['r2-json'] },
            headers: { Accept: 'application/json' },
          });
          if (!detailRes.ok) return;

        const detail = await detailRes.json();
        const gallery = detail.gallery || [];
        const header = detail.media?.thumbnail || detail.thumbnail || (gallery.length > 0 ? gallery[0].imageUrl : null);

        const galleryUrls = gallery.map((img: any) => ({
          url: img.thumbUrl || img.imageUrl || img.url || '',
          category: img.category || 'all',
        })).filter((item: any) => item.url);

        groupedData[String(detail.id)] = {
          header,
          gallery: galleryUrls,
        };
      } catch {
        // ignore individual villa error
      }
    })
  );

    return groupedData;
  } catch {
    return {};
  }
}
