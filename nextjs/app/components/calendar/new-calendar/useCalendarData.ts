import { useState, useEffect, useRef } from 'react';

export interface CalendarData {
    bookedDates: string[];
    lastUpdated?: string | null;
    lastUpdatedInfo?: { iso: string; formatted: string } | null;
    pricing?: any;
    discounts?: any;
}

// Cache untuk menyimpan calendar data per villaId+dateRange
const calendarCache = new Map<string, CalendarData>();
const fetchingPromises = new Map<string, Promise<CalendarData>>();

function getCacheKey(villaId: string, year: number, month: number): string {
    return `${villaId}:${year}:${month}`;
}

function formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
}

function formatLastUpdated(timestamp?: string | null): { iso: string; formatted: string } | null {
    if (!timestamp) return null;
    try {
        const date = new Date(timestamp);
        return {
            iso: date.toISOString(),
            formatted: date.toLocaleString('id-ID', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
            }),
        };
    } catch {
        return null;
    }
}

export function useCalendarData(
    villaId: string | null,
    year: number,
    month: number
) {
    const [data, setData] = useState<CalendarData>({
        bookedDates: [],
        lastUpdated: null,
        lastUpdatedInfo: null,
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const isMountedRef = useRef(true);

    useEffect(() => {
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        if (!villaId) {
            setData({
                bookedDates: [],
                lastUpdated: null,
                lastUpdatedInfo: null,
            });
            return;
        }

        const villaIdStr = String(villaId);
        const cacheKey = getCacheKey(villaIdStr, year, month);

        // Check if data is already in cache
        if (calendarCache.has(cacheKey)) {
            const cachedData = calendarCache.get(cacheKey)!;
            setData(cachedData);
            return;
        }

        // Check if request is already in progress
        if (fetchingPromises.has(cacheKey)) {
            const existingPromise = fetchingPromises.get(cacheKey)!;
            setLoading(true);
            existingPromise
                .then((cachedData) => {
                    if (isMountedRef.current) {
                        setData(cachedData);
                        setLoading(false);
                    }
                })
                .catch((err) => {
                    if (isMountedRef.current) {
                        setError(err.message);
                        setLoading(false);
                    }
                });
            return;
        }

        setLoading(true);
        setError(null);

        // Build request parameters
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);

        const startDate = formatDate(firstDay);
        const endDate = formatDate(lastDay);

        // Create fetch promise
        const fetchPromise = fetch(
            `/api/calendar?id=${villaIdStr}&start_date=${startDate}&end_date=${endDate}&include_bookings=1&include_pricing=1&include_discounts=1`
        )
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`API call failed: ${response.statusText}`);
                }
                return response.json();
            })
            .then((apiData: any) => {
                // Debug logging
                console.log('[useCalendarData] Raw API Response:', {
                    topLevelKeys: Object.keys(apiData).slice(0, 20),
                    hasData: !!apiData.data,
                    hasMeta: !!apiData.meta,
                });

                // Handle wrapped response { data: [...], meta: {...} }
                let calendarItem = apiData;
                let metaData = null;

                if (apiData.data && Array.isArray(apiData.data)) {
                    calendarItem = apiData.data[0]; // Get first villa
                    metaData = apiData.meta;
                }

                // Extract update timestamp from multiple possible locations
                const lastUpdateField =
                    calendarItem?.updated_at ||
                    calendarItem?.last_updated ||
                    calendarItem?.lastUpdated ||
                    metaData?.last_updated ||
                    metaData?.updated_at;

                // Extract booked dates - handle both formats
                const bookedDatesList = calendarItem?.booked_dates ||
                    calendarItem?.bookedDates ||
                    (calendarItem?.dates?.filter((d: any) => d.events?.is_booked).map((d: any) => d.date)) ||
                    [];

                const formattedData: CalendarData = {
                    bookedDates: bookedDatesList,
                    lastUpdated: lastUpdateField || null,
                    lastUpdatedInfo: formatLastUpdated(lastUpdateField),
                    pricing: calendarItem?.pricing,
                    discounts: calendarItem?.discounts,
                };

                console.log('[useCalendarData] Formatted Data:', {
                    lastUpdated: formattedData.lastUpdated,
                    lastUpdatedInfo: formattedData.lastUpdatedInfo,
                    bookedDatesCount: formattedData.bookedDates.length,
                });

                // Cache the data
                calendarCache.set(cacheKey, formattedData);
                fetchingPromises.delete(cacheKey);

                if (isMountedRef.current) {
                    setData(formattedData);
                    setLoading(false);
                }

                return formattedData;
            })
            .catch((err) => {
                console.error('[useCalendarData] Error fetching calendar data:', err);
                fetchingPromises.delete(cacheKey);

                if (isMountedRef.current) {
                    setError(err.message);
                    setLoading(false);
                }

                // Return empty data on error
                return {
                    bookedDates: [],
                    lastUpdated: null,
                    lastUpdatedInfo: null,
                };
            });

        // Store the promise for deduplication
        fetchingPromises.set(cacheKey, fetchPromise);
    }, [villaId, year, month]);

    return { data, loading, error };
}

/**
 * Clear calendar data cache - useful for forcing refresh
 */
export function clearCalendarCache() {
    calendarCache.clear();
    fetchingPromises.clear();
}

/**
 * Invalidate specific calendar cache entry
 */
export function invalidateCalendarCache(villaId: string, year: number, month: number) {
    const cacheKey = getCacheKey(villaId, year, month);
    calendarCache.delete(cacheKey);
    fetchingPromises.delete(cacheKey);
}
