import { NextResponse } from 'next/server';
import { fetchVillasFromR2 } from '@/app/lib/r2';

export const revalidate = false; // Cache statically and only revalidate on-demand via admin sync

export async function GET() {
  try {
    const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '');
    if (!STORAGE_BASE) {
      return NextResponse.json({ success: true, data: {} });
    }

    const villas = await fetchVillasFromR2();
    if (!villas || villas.length === 0) {
      return NextResponse.json({ success: true, data: {} });
    }

    const groupedData: Record<string, { header: string | null; gallery: { url: string; category: string | null }[] }> = {};

    // Fetch details in parallel
    await Promise.all(
      villas.map(async (v) => {
        try {
          const detailRes = await fetch(`${STORAGE_BASE}/json/${v.slug}.json`, {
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
            category: img.category || 'all'
          })).filter((item: any) => item.url);

          groupedData[String(detail.id)] = {
            header,
            gallery: galleryUrls,
          };
        } catch (e) {
          console.error(`Failed to fetch details for ${v.slug}:`, e);
        }
      })
    );

    return NextResponse.json(
      { success: true, data: groupedData },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching calendar thumbnails:', error);
    return NextResponse.json(
      { success: true, data: {}, _source: 'empty-fallback' },
      { status: 200 }
    );
  }
}
