import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '10');
  const now = new Date();

  // ─── R2 JSON PATH (zero DB) ────────────────────────────────────────────────
  const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '');
  let allDiscounts: any[] = [];
  let jsonWasGenerated = false;

  if (STORAGE_BASE) {
    try {
      const r2Res = await fetch(`${STORAGE_BASE}/json/discounts.json`, {
        cache: 'force-cache',
        next: { tags: ['r2-json'] },
        headers: { Accept: 'application/json' },
      });
      if (r2Res.ok) {
        const r2Data = await r2Res.json();
        allDiscounts = r2Data?.data || [];
        jsonWasGenerated = !!r2Data?._meta?.generated_at || !!r2Data?.meta?.last_updated;
      }
    } catch { /* fallback ke DB */ }
  }

  if (jsonWasGenerated) {
    // Filter: hanya tampilkan diskon yang masih valid saat ini (runtime check)
    const valid = allDiscounts
      .map((villa: any) => ({
        ...villa,
        discounts: villa.discounts.filter((d: any) => {
          const afterStart = !d.start_date || new Date(d.start_date) <= now;
          const beforeEnd  = !d.end_date   || new Date(d.end_date)   >= now;
          return afterStart && beforeEnd;
        }),
      }))
      .filter((villa: any) => villa.discounts.length > 0);

    const limited = limit > 0 ? valid.slice(0, limit) : valid;

    return NextResponse.json(
      {
        success: true,
        data: limited,
        meta: { total_active: limited.length },
        _source: 'static-json',
      },
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      }
    );
  }
  // Fallback ke local JSON jika R2 CDN tidak dapat diakses atau kosong
  try {
    const { getLocalVillas } = await import('@/lib/local-villas');
    const villas = await getLocalVillas();
    
    const localDiscounts = villas
      .map((villa: any) => {
        const bp = villa.pricing || {};
        const discounts = bp.discounts || [];
        
        return {
          id: villa.id,
          villa_name: villa.name,
          villa_slug: villa.slug,
          villa_thumbnail: villa.thumbnail,
          base_price: bp.weekday || 0,
          discounts: discounts.map((d: any) => ({
            discount: d.discount_value || 0,
            discount_type: d.discount_type === 'percentage' ? 'percentage' : 'fixed',
            start_date: d.start_date || '',
            end_date: d.end_date || '',
            discounted_price: d.discount_type === 'percentage' 
              ? (bp.weekday || 0) * (1 - (d.discount_value || 0) / 100)
              : Math.max(0, (bp.weekday || 0) - (d.discount_value || 0)),
            original_price: bp.weekday || 0,
          })),
          updated_at: villa.updatedAt || new Date().toISOString(),
        };
      })
      .filter((v: any) => v.discounts.length > 0);

    // Filter: hanya tampilkan diskon yang masih valid saat ini (runtime check)
    const valid = localDiscounts
      .map((villa: any) => ({
        ...villa,
        discounts: villa.discounts.filter((d: any) => {
          const afterStart = !d.start_date || new Date(d.start_date) <= now;
          const beforeEnd  = !d.end_date   || new Date(d.end_date)   >= now;
          return afterStart && beforeEnd;
        }),
      }))
      .filter((villa: any) => villa.discounts.length > 0);

    const limited = limit > 0 ? valid.slice(0, limit) : valid;

    return NextResponse.json(
      {
        success: true,
        data: limited,
        meta: { total_active: limited.length },
        _source: 'local-static-fallback',
      },
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        },
      }
    );
  } catch (err) {
    console.error('Error fallback discounts in API:', err);
  }

  return NextResponse.json(
    { success: true, data: [], meta: { total_active: 0 }, _source: 'static-json-fallback' },
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=15, s-maxage=15',
      },
    }
  );
}
