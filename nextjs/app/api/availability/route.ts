/**
 * GET /api/availability
 *
 * Serves availability (booked_dates) per villa dari R2 per-villa JSON.
 * Source: R2 json/availability/{slug}.json — file kecil, CDN-friendly.
 *
 * Fallback ke calendar.json lama jika per-villa file belum ada.
 */

import { NextRequest, NextResponse } from 'next/server';
import { fetchAvailabilityFromR2 } from '@/app/lib/r2';

export const dynamic = 'force-dynamic';
export const revalidate = false;

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const id        = searchParams.get('id');
    const ids_str   = searchParams.get('ids');
    const slugParam = searchParams.get('slug');
    const slugs_str = searchParams.get('slugs');
    const start_date = searchParams.get('start_date');
    const end_date   = searchParams.get('end_date');

    if (!start_date || !end_date) {
      return NextResponse.json(
        { error: 'start_date and end_date are required' },
        { status: 400 }
      );
    }

    // Build slugs array — support both slug-based and id-based queries
    // Per-villa JSON files are keyed by slug.
    // id-based requests resolve slug from slug param or ids_str (pass slugs as ids for now).
    let slugsArray: string[] = [];
    if (slugParam) {
      slugsArray = [slugParam];
    } else if (slugs_str) {
      slugsArray = slugs_str.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (ids_str) {
      // ids can be slugs too (legacy compat)
      slugsArray = ids_str.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (id) {
      slugsArray = [id];
    }

    if (slugsArray.length === 0) {
      return NextResponse.json(
        { error: 'slug, slugs, id or ids is required' },
        { status: 400 }
      );
    }

    const start = new Date(start_date).getTime();
    const end   = new Date(end_date).getTime();

    // ── Fetch per-villa files in parallel ────────────────────────────────────
    const results = await Promise.all(
      slugsArray.map(async (slug) => {
        // Try per-villa availability JSON first (fast, small)
        const avData = await fetchAvailabilityFromR2(slug);

        if (avData) {
          const filteredBooked = avData.booked_dates.filter((date: string) => {
            const t = new Date(date).getTime();
            return t >= start && t <= end;
          });

          return {
            id:          avData.id,
            slug:        avData.slug,
            villa_name:  avData.slug,   // name not stored in availability file
            booked_dates: filteredBooked,
            total_booked: filteredBooked.length,
            is_available: filteredBooked.length === 0,
            _source:     'r2-per-villa',
          };
        }

        // ── Fallback: calendar.json (legacy, slow) ───────────────────────────
        const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '');
        if (STORAGE_BASE) {
          try {
            const calRes = await fetch(`${STORAGE_BASE}/json/calendar.json`, {
              cache: 'force-cache',
              next: { tags: ['r2-json'] },
              headers: { Accept: 'application/json' },
            });
            if (calRes.ok) {
              const calJson = await calRes.json();
              const calendarData: any[] = calJson?.data || calJson || [];
              const villaCal = calendarData.find(
                (v: any) => v.slug === slug || v.id === slug
              );
              if (villaCal) {
                const bookedDates: string[] = villaCal.booked_dates ||
                  (villaCal.dates || [])
                    .filter((d: any) => d.is_booked)
                    .map((d: any) => d.date);

                const filteredBooked = bookedDates.filter((date: string) => {
                  const t = new Date(date).getTime();
                  return t >= start && t <= end;
                });

                return {
                  id:          villaCal.id,
                  slug:        villaCal.slug,
                  villa_name:  villaCal.villa_name || villaCal.slug,
                  booked_dates: filteredBooked,
                  total_booked: filteredBooked.length,
                  is_available: filteredBooked.length === 0,
                  pricing: villaCal.pricing || {},
                  _source: 'r2-calendar-fallback',
                };
              }
            }
          } catch {
            /* ignore */
          }
        }

        // Not found
        return null;
      })
    );

    const data = results.filter(Boolean);

    return NextResponse.json(
      {
        success: true,
        data,
        meta: {
          date_range:   { start: start_date, end: end_date },
          total_villas: data.length,
        },
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error('Error fetching availability:', error);
    return NextResponse.json(
      {
        error:   'Failed to fetch availability',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
