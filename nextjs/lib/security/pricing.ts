/**
 * Server-side pricing calculation
 * NEVER trust client-sent price values
 * Always recalculate on the backend
 */

// No prisma import needed

interface PricingCalculation {
    villaId: string;
    nights: number;
    checkIn: Date;
    checkOut: Date;
    totalPrice: number;
    pricePerNight: number;
    currency: string;
}

/**
 * Calculate actual price based on villa rates and dates
 * This ensures:
 * - No price manipulation from client
 * - Accurate pricing
 * - Consistent with database villa configuration
 *
 * @param villaSlug Villa slug
 * @param checkInDate Check-in date
 * @param checkOutDate Check-out date
 * @returns Calculated price or null if villa not found
 */
export const calculateBookingPrice = async (
    villaSlug: string,
    checkInDate: Date,
    checkOutDate: Date
): Promise<PricingCalculation | null> => {
    try {
        // Fetch villa from R2 JSON
        const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '');
        let villa: any = null;
        if (STORAGE_BASE) {
            try {
                const res = await fetch(`${STORAGE_BASE}/json/index.json`, {
                    cache: 'force-cache',
                    next: { tags: ['r2-json'] },
                    headers: { Accept: 'application/json' },
                });
                if (res.ok) {
                    const villas = await res.json();
                    villa = villas.find((v: any) => v.slug === villaSlug);
                }
            } catch { /* ignore */ }
        }

        // Fallback to local JSON if R2 is offline or villa not found
        if (!villa) {
            try {
                const { getLocalVillas } = await import('@/lib/local-villas');
                const villas = await getLocalVillas();
                const found = villas.find((v: any) => v.slug === villaSlug);
                if (found) {
                    villa = found;
                }
            } catch (err) {
                console.error('Failed to load local villa for pricing calculation:', err);
            }
        }

        // Map fields to match expected format
        if (villa) {
            villa = {
                id: villa.id || 'unknown',
                slug: villa.slug,
                name: villa.name || villa.villa_name,
                priceWeekday: villa.price_weekday || villa.pricing?.weekday || 0,
                priceFriday: villa.price_friday || villa.pricing?.friday || 0,
                priceWeekend: villa.price_weekend || villa.pricing?.weekend || 0,
            };
        }

        if (!villa) {
            return null;
        }

        // Ensure we have at least one price defined
        const defaultPrice = villa.priceWeekday || villa.priceWeekend || villa.priceFriday || 0;

        if (defaultPrice === 0) {
            console.warn(`No pricing defined for villa: ${villaSlug}`);
        }

        // Calculate nights
        const nights = Math.ceil(
            (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        if (nights <= 0) {
            return null;
        }

        // For simplicity, use weekday price (can be enhanced with dynamic pricing)
        // In production, you might calculate nightly rates based on day of week
        const pricePerNight = villa.priceWeekday || defaultPrice;
        const totalPrice = nights * pricePerNight;

        return {
            villaId: villa.id,
            nights,
            checkIn: checkInDate,
            checkOut: checkOutDate,
            pricePerNight,
            totalPrice,
            currency: 'IDR', // Adjust based on your currency
        };
    } catch (error) {
        console.error('Error calculating booking price:', error);
        return null;
    }
};

/**
 * Validate that client-provided price is reasonable
 * (optional safety check - never rely on this)
 * @param clientPrice Price sent from client
 * @param serverPrice Price calculated on server
 * @param tolerance Acceptable variance in percentage (default: 10%)
 * @returns Boolean - true if prices match within tolerance
 */
export const validatePriceMatch = (
    clientPrice: number | null | undefined,
    serverPrice: number,
    tolerance: number = 10
): boolean => {
    if (!clientPrice) {
        // No client price provided, assume OK (we'll use server price)
        return true;
    }

    const difference = Math.abs(clientPrice - serverPrice);
    const percentageDiff = (difference / serverPrice) * 100;

    return percentageDiff <= tolerance;
};

/**
 * Get recommended pricing for a villa date range
 * Useful for frontend to show accurate pricing
 * (but this should ONLY be for display, never stored)
 */
export const getRecommendedPrice = async (
    villaSlug: string,
    checkInDate: Date,
    checkOutDate: Date
): Promise<number | null> => {
    const calculation = await calculateBookingPrice(villaSlug, checkInDate, checkOutDate);
    return calculation?.totalPrice ?? null;
};
