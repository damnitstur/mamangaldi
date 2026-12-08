/**
 * Booking Calculator Utility
 * Handles pricing logic, date categorization, and villa filtering
 */

import { Villa } from '@/app/types/villa';
import { calcNightPrice } from '@/app/lib/pricing-calculator';
import { PricingRule } from '@/app/types/villa';

export type DayType = 'weekday' | 'friday' | 'weekend';

/**
 * Determines the day type based on date
 * Sunday-Thursday: weekday
 * Friday: friday
 * Saturday: weekend
 */
export function getDayType(date: Date | string): DayType {
    const d = typeof date === 'string' ? new Date(date) : date;
    const dayOfWeek = d.getDay();

    if (dayOfWeek === 5) return 'friday'; // Friday
    if (dayOfWeek === 6) return 'weekend'; // Saturday
    return 'weekday'; // Sunday(0) - Thursday(4)
}

/**
 * Calculate pricing for each night in a date range
 * Returns array of {date, dayType, price}
 */
export function calculatePricingForDateRange(
    checkInStr: string,
    checkOutStr: string,
    pricing: { weekday: number; friday: number; weekend: number },
    pricingRules: PricingRule[] = []
) {
    const checkIn = new Date(checkInStr);
    const checkOut = new Date(checkOutStr);
    const result: Array<{ date: string; dayType: DayType; price: number; pricing_rule?: PricingRule }> = [];

    let current = new Date(checkIn);
    while (current < checkOut) {
        const dateStr = current.toISOString().split('T')[0];
        const dayType = getDayType(current);
        const priced = calcNightPrice(pricing, [], current, pricingRules);
        const price = priced.final || pricing[dayType];

        result.push({
            date: dateStr,
            dayType,
            price,
            pricing_rule: priced.pricing_rule,
        });

        current.setDate(current.getDate() + 1);
    }

    return result;
}

/**
 * Calculate average price per night for a date range
 * Weighted by actual night counts per day type
 */
export function getAveragePriceByDateRange(
    checkInStr: string,
    checkOutStr: string,
    pricing: { weekday: number; friday: number; weekend: number },
    pricingRules: PricingRule[] = []
): number {
    const priceBreakdown = calculatePricingForDateRange(checkInStr, checkOutStr, pricing, pricingRules);

    if (priceBreakdown.length === 0) return 0;

    const totalPrice = priceBreakdown.reduce((sum, night) => sum + night.price, 0);
    return Math.round(totalPrice / priceBreakdown.length);
}

/**
 * Filter villas by budget with tolerance range
 *@param villas All villas
 * @param checkInStr Check-in date (YYYY-MM-DD)
 * @param checkOutStr Check-out date (YYYY-MM-DD)
 * @param budget Target budget per night
 * @param tolerance Range tolerance (default 500000)
 */
export function filterVillasByBudget(
    villas: Villa[],
    checkInStr: string,
    checkOutStr: string,
    budget: number,
    tolerance: number = 500000
): Villa[] {
    const minPrice = budget - tolerance;
    const maxPrice = budget + tolerance;

    return villas.filter((villa) => {
        const avgPrice = getAveragePriceByDateRange(checkInStr, checkOutStr, villa.pricing);
        return avgPrice >= minPrice && avgPrice <= maxPrice;
    });
}

/**
 * Filter villas by capacity
 * @param villas All villas
 * @param requiredCapacity Minimum required capacity
 */
export function filterVillasByCapacity(villas: Villa[], requiredCapacity: number): Villa[] {
    return villas.filter((villa) => villa.capacity >= requiredCapacity);
}

/**
 * Search results with match categorization
 */
export interface BookingSearchResult {
    villa: Villa;
    averagePrice: number;
    matchScore: number; // 0-100: 100 = exact match, 50-99 = good, < 50 = recommendation
    reason?: string; // Why not perfect match
    priceGap?: number; // Difference from budget if any
    isExactMatch: boolean;
}

/**
 * Categorize search results into matches and recommendations
 * Exact match: meets ALL criteria (budget range + capacity)
 * Recommendation: meets some criteria but not all
 */
export function categorizeSearchResults(
    allVillas: Villa[],
    checkInStr: string,
    checkOutStr: string,
    budget: number,
    requiredCapacity: number,
    budgetTolerance: number = 500000
): {
    matches: BookingSearchResult[];
    recommendations: BookingSearchResult[];
} {
    const minBudget = budget - budgetTolerance;
    const maxBudget = budget + budgetTolerance;

    const results: BookingSearchResult[] = allVillas
        .map((villa) => {
            const avgPrice = getAveragePriceByDateRange(checkInStr, checkOutStr, villa.pricing);
            const capacityMatch = villa.capacity >= requiredCapacity;
            const budgetMatch = avgPrice >= minBudget && avgPrice <= maxBudget;
            const priceGap = avgPrice - budget;

            let matchScore = 0;
            let reason = '';
            let isExactMatch = false;

            if (capacityMatch && budgetMatch) {
                matchScore = 100;
                isExactMatch = true;
            } else if (capacityMatch && !budgetMatch) {
                // Has capacity but price is off
                matchScore = priceGap > 0 ? 60 : 70; // Prefer higher price than lower
                reason = priceGap > 0
                    ? `Harga Rp ${Math.abs(priceGap).toLocaleString('id-ID')}/malam lebih mahal`
                    : `Harga Rp ${Math.abs(priceGap).toLocaleString('id-ID')}/malam lebih murah`;
            } else if (!capacityMatch && budgetMatch) {
                // Has budget but not capacity
                matchScore = 40;
                reason = `Kapasitas maksimal ${villa.capacity} orang (Anda butuh ${requiredCapacity})`;
            } else {
                // Neither match
                matchScore = 20;
                reason = `Kapasitas ${villa.capacity} orang, harga Rp ${avgPrice.toLocaleString('id-ID')}/malam`;
            }

            return {
                villa,
                averagePrice: avgPrice,
                matchScore,
                reason,
                priceGap: priceGap > 0 ? priceGap : undefined,
                isExactMatch,
            };
        })
        .sort((a, b) => {
            // Sort: exact matches first, then by price gap (smallest first)
            if (a.isExactMatch && !b.isExactMatch) return -1;
            if (!a.isExactMatch && b.isExactMatch) return 1;

            // Both exact: sort by average price
            if (a.isExactMatch && b.isExactMatch) {
                return a.averagePrice - b.averagePrice;
            }

            // Both non-exact: sort by match score desc, then by price gap asc
            if (a.matchScore !== b.matchScore) {
                return b.matchScore - a.matchScore;
            }

            const gapA = a.priceGap || 0;
            const gapB = b.priceGap || 0;
            return Math.abs(gapA) - Math.abs(gapB);
        });

    const matches = results.filter((r) => r.isExactMatch);
    const recommendations = results.filter((r) => !r.isExactMatch && r.matchScore >= 20);

    return { matches, recommendations };
}

/**
 * Format price to Indonesian Rupiah format
 */
export function formatPrice(price: number): string {
    return `Rp ${price.toLocaleString('id-ID')}`;
}

/**
 * Get price by day type for a villa
 */
export function getPriceByDayType(villa: Villa, dayType: DayType): number {
    return villa.pricing[dayType];
}
