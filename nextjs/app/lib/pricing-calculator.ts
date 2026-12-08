/**
 * pricing-calculator.ts
 * Utility untuk menghitung harga akhir villa berdasarkan base_price + promotions.
 * Dipakai di UI (VillaCard, CalendarGrid, BookingForm, dll).
 */

import { Promotion, PricedNight, PricingRule } from '@/app/types/villa';

/**
 * Determine price type based on day of week:
 * - Sunday to Thursday: weekday
 * - Friday: friday
 * - Saturday: weekend
 */
export function getPriceType(date: Date | string): 'weekday' | 'friday' | 'weekend' {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sunday, 1 = Monday, ..., 5 = Friday, 6 = Saturday

  if (day === 5) return 'friday';
  if (day === 6) return 'weekend';
  return 'weekday';
}

/**
 * Calculate final price for a single night.
 * 1. Determine base price from weekday/friday/weekend.
 * 2. Apply Pricing Rules (Seasons) - Priority based.
 * 3. Apply Promotions (Discounts) - Best deal.
 */
export function calcNightPrice(
  pricing: { weekday: number; friday: number; weekend: number },
  promotions: Promotion[] = [],
  targetDate: Date | string,
  pricingRules: PricingRule[] = [],
  forceType?: 'weekday' | 'friday' | 'weekend'
): PricedNight {
  const tDate = new Date(targetDate);
  tDate.setHours(0, 0, 0, 0);
  const targetTime = tDate.getTime();

  // 1. Get base price for this day of week
  const type = forceType || getPriceType(tDate);
  const basePrice = pricing[type] || 0;

  if (basePrice <= 0) {
    return { base: 0, adjusted: 0, final: 0, hasDiscount: false };
  }

  // 2. Apply Pricing Rules (Seasons)
  let adjustedBase = basePrice;
  let appliedRule: PricingRule | undefined;

  if (pricingRules && pricingRules.length > 0) {
    // Sort by priority (highest first)
    const sortedRules = [...pricingRules].sort((a, b) => (b.priority || 0) - (a.priority || 0));

    for (const rule of sortedRules) {
      const start = new Date(rule.start_date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(rule.end_date);
      end.setHours(23, 59, 59, 999);

      if (targetTime >= start.getTime() && targetTime <= end.getTime()) {
        const adjustmentType = rule.adjustment_type || rule.rule_type || rule.type;
        const adjustmentValue = Number(rule.adjustment_value ?? rule.value ?? 0);
        if (adjustmentType === 'fixed_price') {
          adjustedBase = adjustmentValue;
        } else if (adjustmentType === 'percentage') {
          adjustedBase = basePrice + (basePrice * (adjustmentValue / 100));
        } else if (adjustmentType === 'fixed_amount' || adjustmentType === 'fixed') {
          adjustedBase = basePrice + adjustmentValue;
        }
        appliedRule = rule;
        break; // First matching rule wins
      }
    }
  }

  // 3. Apply Promotions (Discounts)
  const validPromos = promotions.filter(p => {
    if (p.start_date && p.end_date) {
      const start = new Date(p.start_date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(p.end_date);
      end.setHours(23, 59, 59, 999);
      return targetTime >= start.getTime() && targetTime <= end.getTime();
    }
    return true; // General promo
  });

  let bestFinal = adjustedBase;
  let bestDiscount = 0;
  let bestPromo: Promotion | undefined;

  for (const promo of validPromos) {
    let currentFinal = adjustedBase;
    if (promo.discount_type === 'percentage') {
      currentFinal = adjustedBase * (1 - promo.discount_value / 100);
    } else if (promo.discount_type === 'fixed_amount') {
      currentFinal = adjustedBase - promo.discount_value;
    }

    currentFinal = Math.max(0, currentFinal);
    const saving = adjustedBase - currentFinal;

    if (saving > bestDiscount) {
      bestDiscount = saving;
      bestFinal = currentFinal;
      bestPromo = promo;
    }
  }

  return {
    base: basePrice,
    adjusted: adjustedBase,
    final: bestFinal,
    discount: adjustedBase - bestFinal,
    promotion: bestPromo,
    pricing_rule: appliedRule,
    hasDiscount: bestFinal < adjustedBase,
  };
}

/**
 * Calculate total price for a booking range.
 * DOES NOT include the checkout date in price calculation.
 */
export function calcTotalBookingPrice(
  checkIn: Date | string,
  checkOut: Date | string,
  pricing: { weekday: number; friday: number; weekend: number },
  promotions: Promotion[] = [],
  pricingRules: PricingRule[] = []
) {
  const start = new Date(checkIn);
  start.setHours(0, 0, 0, 0);
  const end = new Date(checkOut);
  end.setHours(0, 0, 0, 0);

  const nights: PricedNight[] = [];
  let totalPrice = 0;
  let current = new Date(start);

  while (current < end) { // Exclusive of checkout date
    const nightPrice = calcNightPrice(pricing, promotions, new Date(current), pricingRules);
    nights.push(nightPrice);
    totalPrice += nightPrice.final;
    current.setDate(current.getDate() + 1);
  }

  return {
    nights,
    totalPrice,
    nightCount: nights.length,
  };
}

/**
 * Formatters (keeping existing ones)
 */
export function formatPriceShort(price: number): string {
  if (!price || price <= 0) return '-';
  if (price >= 1_000_000) {
    return `${(price / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt`;
  }
  if (price >= 1_000) {
    return `${(price / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })}rb`;
  }
  return price.toLocaleString('id-ID');
}

export function formatPriceFull(price: number): string {
  if (!price || price <= 0) return 'Ask Admin';
  return `Rp ${price.toLocaleString('id-ID')}`;
}

export function calcDiscountPercent(base: number, final: number): number {
  if (!base || base <= 0) return 0;
  return Math.round(((base - final) / base) * 100);
}
