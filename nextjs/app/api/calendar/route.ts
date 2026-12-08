import { NextRequest, NextResponse } from 'next/server';
import { getLocalVillas } from '@/lib/local-villas';
import { calcNightPrice } from '@/app/lib/pricing-calculator';
import { sortVillasElhafzFirst } from '@/app/lib/villa-sort';

const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '');

let calendarCache: { data: any; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

async function generateMockCalendarData() {
  try {
    const villas = await getLocalVillas();
    const calendarList: any[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (const villa of villas) {
      const dates: any[] = [];
      const bp = villa.pricing || {};
      const weekdayPrice = bp.weekday || 1000000;
      const fridayPrice = bp.friday || 1200000;
      const weekendPrice = bp.weekend || 1500000;
      const pricingRules = bp.pricing_rules || [];

      // Generate 180 days (6 months)
      for (let i = 0; i < 180; i++) {
        const currentDate = new Date(today);
        currentDate.setDate(today.getDate() + i);
        const dateStr = currentDate.toISOString().split('T')[0];

        const priced = calcNightPrice(
          { weekday: weekdayPrice, friday: fridayPrice, weekend: weekendPrice },
          bp.discounts || [],
          currentDate,
          pricingRules
        );
        const basePrice = priced.base || weekdayPrice;
        const finalPrice = priced.final || basePrice;
        const pricingRule = priced.pricing_rule || null;

        // Mock check if booked (e.g. book alternate weekends for testing)
        const weekIndex = Math.floor(i / 7);
        const day = currentDate.getDay();
        const isBooked = (day === 5 || day === 6) && (weekIndex % 2 === 0);

        const discounts = bp.discounts || [];
        let discountInfo = null;
        let hasDiscount = priced.hasDiscount;
        if (hasDiscount && priced.promotion) {
          discountInfo = {
            discount: priced.promotion.discount_value,
            discount_type: priced.promotion.discount_type === 'fixed_amount' ? 'fixed' : 'percentage',
          };
        } else if (discounts.length > 0) {
          const promo = discounts[0];
          const inRange = (!promo.start_date || dateStr >= promo.start_date) &&
                          (!promo.end_date || dateStr <= promo.end_date);
          if (inRange) {
            hasDiscount = true;
            discountInfo = {
              discount: promo.discount_value,
              discount_type: promo.discount_type === 'fixed_amount' ? 'fixed' : 'percentage',
            };
          }
        }

        dates.push({
          date: dateStr,
          price: finalPrice,
          base_price: basePrice,
          final_price: finalPrice,
          pricing_rule: pricingRule,
          is_booked: isBooked,
          events: {
            is_booked: isBooked,
            has_discount: hasDiscount,
            discount: discountInfo
          }
        });
      }

      
      calendarList.push({
        id: villa.id,
        villa_name: villa.name,
        villa_slug: villa.slug,
        slug: villa.slug,
        pricing: {
          weekday: weekdayPrice,
          friday: fridayPrice,
          weekend: weekendPrice
        },
        dates,
        updated_at: new Date().toISOString(),
      });
    }
    
    return {
      success: true,
      data: calendarList,
      meta: {
        total_active: calendarList.length,
        source: 'local-mock-generator'
      }
    };
  } catch (error) {
    console.error('Error generating mock calendar data:', error);
    return null;
  }
}

async function getCalendarFromR2() {
  const now = Date.now();
  if (calendarCache && now - calendarCache.fetchedAt < CACHE_TTL_MS) {
    return calendarCache.data;
  }

  // Try R2 fetch first
  if (STORAGE_BASE) {
    try {
      const res = await fetch(`${STORAGE_BASE}/json/calendar.json`, {
        cache: 'force-cache',
        next: { tags: ['r2-json'] },
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const json = await res.json();
        calendarCache = { data: json, fetchedAt: now };
        return json;
      }
    } catch { /* ignore */ }
  }

  // Fallback: Generate dynamically from villas.json
  const mockCalendar = await generateMockCalendarData();
  if (mockCalendar) {
    calendarCache = { data: mockCalendar, fetchedAt: now };
    return mockCalendar;
  }

  return null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id           = searchParams.get('id');
  const ids_str      = searchParams.get('ids');
  const start_date   = searchParams.get('start_date');
  const end_date     = searchParams.get('end_date');

  const r2 = await getCalendarFromR2();

  if (!r2 || !Array.isArray(r2.data)) {
    return NextResponse.json({ success: false, data: [], meta: { source: 'r2-json', error: 'calendar.json not available' } }, { status: 200 });
  }

  // Filter villa yang diminta (urutkan Elhafz terlebih dulu)
  let results: any[] = sortVillasElhafzFirst(r2.data);

  if (id) {
    results = results.filter((v: any) => v.id === id);
  } else if (ids_str) {
    const ids = ids_str.split(',').map(s => s.trim()).filter(Boolean);
    results = results.filter((v: any) => ids.includes(v.id));
  }

  // Filter dates jika diminta
  if (start_date || end_date) {
    results = results.map((v: any) => ({
      ...v,
      dates: (v.dates || []).filter((d: any) => {
        if (start_date && d.date < start_date) return false;
        if (end_date   && d.date > end_date)   return false;
        return true;
      }),
    }));
  }

  return NextResponse.json({
    success: true,
    data: results,
    meta: {
      villa_count:  results.length,
      generated_at: r2.meta?.generated_at || r2._meta?.generated_at,
      range_start:  r2.meta?.range_start,
      range_end:    r2.meta?.range_end,
      source:       r2.meta?.source || 'r2',
    },
  }, {
    headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' },
  });
}

