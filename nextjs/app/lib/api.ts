import { cache as reactCache } from 'react';
import { Villa, ManualBooking, ApiResponse, Promotion, PricingRule } from '@/app/types/villa';
import { calcNightPrice } from '@/app/lib/pricing-calculator';
import { API_CONFIG } from './config';

// USE_LOCAL_DATA fallback dihapus — data sekarang dari R2 via fetchVillasFromR2()
const USE_LOCAL_DATA = false;

const API_BASE = API_CONFIG.BASE_URL;
const API_KEY = process.env.PUBLIC_API_KEY || '';

// Simple cache to reduce duplicate API calls
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

function getCacheKey(url: string): string {
  return url;
}

function getCachedData<T>(key: string): T | null {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data as T;
  }
  return null;
}

function setCachedData(key: string, data: any): void {
  cache.set(key, { data, timestamp: Date.now() });
}

export async function fetchVillas(
  params: {
    search?: string;
    id?: string;
    per_page?: number;
    page?: number;
    capacity?: number;
  } = {}
): Promise<ApiResponse<Villa>> {
  const baseUrl = typeof window !== 'undefined'
    ? window.location.origin
    : (process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');

  // Try to fetch from local database first (API route)
  try {
    const url = new URL(`${baseUrl}/api/villas`);

    // Add query parameters
    if (params.search) {
      url.searchParams.set('search', params.search);
    }
    if (params.id) {
      url.searchParams.set('id', params.id);
    }
    if (params.per_page) {
      url.searchParams.set('per_page', params.per_page.toString());
    }
    if (params.page) {
      url.searchParams.set('page', params.page.toString());
    }

    const response = await fetch(url.toString(), {
      cache: process.env.NODE_ENV === 'development' ? 'no-store' : 'force-cache',
      headers: {
        'Accept': 'application/json',
        'X-Requested-By': 'elhafz-frontend',
      },
    });

    if (response.ok) {
      const data = await response.json();
      // Check if we have data (not empty array)
      if (data.data && data.data.length > 0) {
        return data;
      }
    }
  } catch (error) {
    // Silently fallback to local data
  }


  // Fallback: Use external API if local database and local data both fail
  const url = API_BASE.startsWith('http')
    ? new URL(`${API_BASE}/listings`)
    : new URL(`${baseUrl}${API_BASE}/listings`);

  // Map parameters according to API documentation
  if (params.search) {
    url.searchParams.set('search', params.search);
  }
  if (params.id) {
    url.searchParams.set('id', params.id);
  }
  if (params.capacity) {
    url.searchParams.set('capacity', params.capacity.toString());
  }
  if (params.per_page) {
    url.searchParams.set('per_page', Math.min(params.per_page, 100).toString());
  } else {
    url.searchParams.set('per_page', '15'); // Default per documentation
  }
  if (params.page) {
    url.searchParams.set('page', params.page.toString());
  }

  const cacheKey = getCacheKey(url.toString());

  // Check cache first for non-search queries to reduce API calls
  if (!params.search) {
    const cachedData = getCachedData<ApiResponse<Villa>>(cacheKey);
    if (cachedData) {
      return cachedData;
    }
  }

  const response = await fetch(url.toString(), {
    headers: {
      'X-Public-Api-Key': API_KEY,
      Accept: 'application/json',
    },
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error(`API error ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();

  if (!params.search) {
    setCachedData(cacheKey, data);
  }

  return data;
}

export async function fetchManualBookings(
  params: {
    villaId?: string;
    start_date?: string;
    end_date?: string;
    per_page?: number;
    page?: number;
  } = {}
): Promise<ApiResponse<ManualBooking>> {

  const url = new URL(`${API_BASE}/manual-bookings`);

  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value.toString());
  });

  const response = await fetch(url.toString(), {
    headers: {
      'X-Public-Api-Key': API_KEY,
      Accept: 'application/json',
    },
    next: { revalidate: API_CONFIG.REVALIDATE_TIME }, // Revalidate every 5 minutes
  });

  if (!response.ok) {
    throw new Error(`API error ${response.status}: ${response.statusText}`);
  }

  return response.json();
}

export async function fetchVillaById(id: string): Promise<Villa | null> {
  try {
    const response = await fetchVillas({ id });
    return response.data[0] || null;
  } catch (error) {
    console.error('Error fetching villa by ID:', error);
    return null;
  }
}

export async function fetchVillaBySlug(slug: string): Promise<Villa | null> {
  try {
    // Use /api/public/listings/slug/{slug} endpoint according to documentation
    const url = new URL(`${API_BASE}/listings/slug/${slug}`);

    const response = await fetch(url.toString(), {
      headers: {
        'X-Public-Api-Key': API_KEY,
        Accept: 'application/json',
      },
      next: { revalidate: 300 },
    });

    if (!response.ok) {
      // Fallback: try fetching all and find by slug
      const response = await fetchVillas({ per_page: 50 });
      const villa = response.data.find(v => v.slug === slug);
      return villa || null;
    }

    const data = await response.json();
    return data.data || data || null;
  } catch (error) {
    console.error('Error fetching villa by slug:', error);
    return null;
  }
}

// Fetch villa gallery from API
export async function fetchVillaGallery(
  villaId: string | number,
  params: {
    category?: string;
    per_page?: number;
    page?: number;
  } = {}
): Promise<any> {
  try {
    const url = new URL(`${API_BASE}/villas/${villaId}/galleries`);

    if (params.category) {
      url.searchParams.set('category', params.category);
    }
    if (params.per_page) {
      url.searchParams.set('per_page', params.per_page.toString());
    }
    if (params.page) {
      url.searchParams.set('page', params.page.toString());
    }

    const response = await fetch(url.toString(), {
      headers: {
        'X-Public-Api-Key': API_KEY,
        Accept: 'application/json',
      },
      next: { revalidate: 300 },
    });

    if (!response.ok) {
      throw new Error(`API error ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching villa gallery:', error);
    return { data: [], meta: { total: 0 } };
  }
}

// Fetch single villa detail by ID
// Di-wrap dengan React.cache() agar dalam satu SSR request tidak double-query
// (generateMetadata dan VillaDetailPage keduanya memanggil fetchVillaDetail(id))
export const fetchVillaDetail = reactCache(async (identifier: string | number): Promise<Villa | null> => {
  try {
    // Fetch from local Prisma API, not backend
    // Villa data is static and cached in Prisma database
    const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    const url = new URL(`${baseUrl}/api/villas/${identifier}`);

    const response = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
      },
      next: { revalidate: process.env.NODE_ENV === 'development' ? 0 : 3600 },
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return data || null;
  } catch (error) {
    console.error('Error fetching villa detail:', error);
    return null;
  }
}); // end cache(fetchVillaDetail)

// Fetch gallery categories
export async function fetchGalleryCategories(): Promise<any[]> {
  try {
    const url = new URL(`${API_BASE}/gallery/categories`);

    const response = await fetch(url.toString(), {
      headers: {
        'X-Public-Api-Key': API_KEY,
        Accept: 'application/json',
      },
      next: { revalidate: 3600 }, // Cache for 1 hour
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    return data.data || data || [];
  } catch (error) {
    console.error('Error fetching gallery categories:', error);
    return [];
  }
}

// Simplified interface for BookingForm
interface SimpleVilla {
  slug: string;
  name: string;
  maxGuests: number;
  pricePerNight: number;
  id: string;
}

interface SimpleBooking {
  villaSlug: string;
  checkIn: string;
  checkOut: string;
}

// Helper functions for BookingForm
export async function getVillas(): Promise<SimpleVilla[]> {
  try {
    const response = await fetchVillas({ per_page: 100 }); // Get all villas
    return response.data.map(villa => ({
      slug: villa.slug,
      name: villa.name,
      maxGuests: villa.capacity || 4, // Default to 4 if not specified
      pricePerNight: villa.pricing?.weekday || villa.pricing?.weekend || 0,
      id: villa.id // Include id for API calls
    }));
  } catch (error) {
    console.error('Error getting villas for booking form:', error);
    return [];
  }
}

export async function getBookings(): Promise<SimpleBooking[]> {
  try {
    const response = await fetchManualBookings({ per_page: 100 }); // Get all bookings
    const villasResponse = await fetchVillas({ per_page: 100 }); // Get villas to map id to slug

    return response.data.map(booking => {
      // Find the villa with matching id to get the slug
      const villa = villasResponse.data.find(v => v.id === booking.villaId);
      return {
        villaSlug: villa?.slug || booking.villaId, // Use slug if found, fallback to villaId
        checkIn: booking.checkin_date,
        checkOut: booking.checkout_date
      };
    });
  } catch (error) {
    console.error('Error getting bookings for booking form:', error);
    return [];
  }
}

// ============================================
// Pricing & Discounts API (Separate Endpoints)
// ============================================

// Types for Pricing & Discounts

export interface PricingData {
  id: string;
  pricing: {
    weekday: number;
    friday: number;
    weekend: number;
    updated_at: string;
  };
  discounts?: Promotion[];
  pricing_rules?: PricingRule[];
}

export interface DiscountData {
  id: string;
  villa_name: string;
  villa_slug: string;
  villa_thumbnail?: string;
  base_price: number;
  discounts: Array<{
    discount: number;
    discount_type: string;
    start_date: string;
    end_date: string;
    discounted_price: number;
    original_price: number;
  }>;
  updated_at: string;
}

/**
 * Fetch pricing data for calendar and listing
 * Cache: 60 seconds (shorter than villa data)
 * 
 * @param params Query parameters
 * @returns Pricing data with cache metadata
 */
export async function fetchPricing(
  params: {
    id?: string;
    ids?: string | string[];
    date_range_start?: string;
    date_range_end?: string;
    include_discounts?: boolean;
  } = {}
): Promise<ApiResponse<PricingData>> {
  // Try internal API endpoint first (Next.js wrapper)
  // This avoids exposing the public API key to the browser
  try {
    const baseUrl = typeof window === 'undefined'
      ? (process.env.INTERNAL_API_BASE_URL || process.env.NEXT_PUBLIC_ADMIN_URL || 'https://project.itstur.tech/api')
      : (process.env.NEXT_PUBLIC_API_BASE_URL || '/api');

    // Handle both absolute and relative URLs
    const url = baseUrl.startsWith('http')
      ? new URL(`${baseUrl}/pricing`)
      : new URL(`${baseUrl}/pricing`, process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');

    // Handle query parameters
    if (params.id) {
      url.searchParams.set('id', params.id);
    }

    if (params.ids) {
      const ids = Array.isArray(params.ids)
        ? params.ids.join(',')
        : params.ids;
      url.searchParams.set('ids', ids);
    }

    if (params.date_range_start) {
      url.searchParams.set('date_range_start', params.date_range_start);
    }

    if (params.date_range_end) {
      url.searchParams.set('date_range_end', params.date_range_end);
    }

    if (params.include_discounts !== undefined) {
      url.searchParams.set('include_discounts', params.include_discounts.toString());
    }

    // For relative URLs, use pathname + search
    const urlString = baseUrl.startsWith('http')
      ? url.toString()
      : `${baseUrl}/pricing?${url.searchParams.toString()}`;

    console.log('📍 [fetchPricing] Requesting internal endpoint:', urlString);

    const response = await fetch(urlString, {
      headers: {
        Accept: 'application/json',
        // ✅ NO X-Public-Api-Key sent from frontend!
        // Internal endpoint will use server-side API key
      },
      next: { revalidate: 60 }, // Cache 60 detik (lebih pendek dari villa data)
    });

    if (response.ok) {
      const responseData = await response.json();
      console.log('✅ [fetchPricing] Raw response:', responseData);

      // Handle Laravel response format: { success, data, meta }
      if (responseData.success === false) {
        console.warn('⚠️ [fetchPricing] Laravel returned success=false:', responseData.message);
        throw new Error(responseData.message || 'Pricing endpoint returned false');
      }

      // Normalize response to expected format
      const normalizedData = {
        data: responseData.data || [],
        links: responseData.links || { first: '', last: '', prev: null, next: null },
        meta: responseData.meta || {
          current_page: 1,
          from: 1,
          last_page: 1,
          links: [],
          path: '',
          per_page: (responseData.data || []).length,
          to: (responseData.data || []).length,
          total: (responseData.data || []).length,
        },
      };

      console.log('✅ [fetchPricing] Normalized:', normalizedData);
      return normalizedData;
    } else {
      const errorText = await response.text();
      console.warn('⚠️ [fetchPricing] HTTP Error', response.status, ':', errorText);
    }
  } catch (error) {
    console.warn('⚠️ [fetchPricing] Exception:', error);
    console.warn('⚠️ Falling back to villa data pricing extraction...');
  }

  // Fallback: Extract pricing from villa data
  // This maintains backward compatibility
  try {
        const ids = params.ids
      ? (Array.isArray(params.ids) ? params.ids : params.ids.split(','))
      : params.id
        ? [params.id]
        : [];

    const villaParams: any = {};
    if (ids.length === 1) {
      villaParams.id = ids[0];
    } else if (ids.length > 1) {
      // Multiple IDs - fetch all and filter
      villaParams.per_page = 100;
    }

    const villasResponse = await fetchVillas(villaParams);

    let villas = villasResponse.data;
    if (ids.length > 1) {
      villas = villas.filter(v =>
        ids.includes(v.id)
      );
    }

    const pricingData: PricingData[] = villas.map(villa => ({
      id: villa.id,
      pricing: {
        weekday: villa.pricing?.weekday || 0,
        friday: villa.pricing?.friday || 0,
        weekend: villa.pricing?.weekend || 0,
        updated_at: new Date().toISOString(),
      },
      discounts: params.include_discounts !== false
        ? (villa.pricing?.discounts || [])
        : undefined,
    }));

    return {
      data: pricingData,
      links: {
        first: '',
        last: '',
        prev: null,
        next: null,
      },
      meta: {
        current_page: 1,
        from: 1,
        last_page: 1,
        links: [],
        path: '',
        per_page: pricingData.length,
        to: pricingData.length,
        total: pricingData.length,
      },
    };
  } catch (error) {
    console.error('Error fetching pricing (fallback):', error);
    throw error;
  }
}

/**
 * Fetch availability/booking data for villa dates
 * Cache: 30 seconds
 * 
 * @param params Query parameters
 * @returns Availability data with booked dates
 */
export async function fetchAvailability(
  params: {
    id?: string;
    ids?: string | string[];
    start_date: string;
    end_date: string;
  }
): Promise<ApiResponse<{
  id: string;
  villa_name: string;
  booked_dates: string[];
  total_booked: number;
}>> {
  // Try external API first (if endpoint exists)
  try {
    const url = new URL(`${API_BASE}/availability`);

    if (params.id) {
      url.searchParams.set('id', params.id);
    }

    if (params.ids) {
      const ids = Array.isArray(params.ids)
        ? params.ids.join(',')
        : params.ids;
      url.searchParams.set('ids', ids);
    }

    url.searchParams.set('start_date', params.start_date);
    url.searchParams.set('end_date', params.end_date);

    const response = await fetch(url.toString(), {
      headers: {
        'X-Public-Api-Key': API_KEY,
        Accept: 'application/json',
      },
      next: { revalidate: 30 }, // Cache 30 detik
    });

    if (response.ok) {
      const data = await response.json();
      return data;
    }
  } catch (error) {
    console.warn('⚠️ Availability endpoint not available, falling back to bookings:', error);
  }

  // Fallback: Use bookings endpoint
  try {
    const bookingsResponse = await fetchManualBookings({
      villaId: params.id,
      start_date: params.start_date,
      end_date: params.end_date,
      per_page: 1000,
    });

    // Group by villaId
    const grouped: Record<string, string[]> = {};
    bookingsResponse.data.forEach(booking => {
      const villaId = booking.villaId;
      if (!grouped[villaId]) {
        grouped[villaId] = [];
      }

      // Generate dates between checkin and checkout
      const checkin = new Date(booking.checkin_date);
      const checkout = new Date(booking.checkout_date);
      const current = new Date(checkin);

      while (current < checkout) {
        const dateStr = current.toISOString().split('T')[0];
        if (!grouped[villaId].includes(dateStr)) {
          grouped[villaId].push(dateStr);
        }
        current.setDate(current.getDate() + 1);
      }
    });

    // Format response - hanya kirim booked_dates (available_dates dihitung di frontend)
    const result = Object.entries(grouped).map(([villaId, bookedDates]) => ({
      id: villaId,
      villa_name: 'Unknown',
      booked_dates: bookedDates,
      total_booked: bookedDates.length,
    }));

    return {
      data: result,
      links: {
        first: '',
        last: '',
        prev: null,
        next: null,
      },
      meta: {
        current_page: 1,
        from: 1,
        last_page: 1,
        links: [],
        path: '',
        per_page: result.length,
        to: result.length,
        total: result.length,
      },
    };
  } catch (error) {
    console.error('Error fetching availability (fallback):', error);
    throw error;
  }
}

/**
 * Fetch calendar data (pricing + events: booking + discount)
 * Cache: 60 seconds
 * 
 * @param params Query parameters
 * @returns Calendar data with dates array
 */
export async function fetchCalendar(
  params: {
    id?: string;
    ids?: string | string[];
    start_date: string;
    end_date: string;
    include_pricing?: boolean;
    include_discounts?: boolean;
    include_bookings?: boolean;
  }
): Promise<ApiResponse<{
  id: string;
  villa_name: string;
  pricing: {
    weekday: number;
    friday: number;
    weekend: number;
  } | null;
  dates: Array<{
    date: string;
    price: number;
    base_price: number;
    final_price: number;
    events: {
      is_booked: boolean;
      has_discount: boolean;
      discount?: {
        discount: number;
        discount_type: string;
      };
    };
  }>;
  updated_at: string;
}>> {
  // Try external API first (if endpoint exists)
  try {
    const url = new URL(`${API_BASE}/calendar`);

    if (params.id) {
      url.searchParams.set('id', params.id);
    }

    if (params.ids) {
      const ids = Array.isArray(params.ids)
        ? params.ids.join(',')
        : params.ids;
      url.searchParams.set('ids', ids);
    }

    url.searchParams.set('start_date', params.start_date);
    url.searchParams.set('end_date', params.end_date);

    if (params.include_pricing !== undefined) {
      url.searchParams.set('include_pricing', params.include_pricing.toString());
    }
    if (params.include_discounts !== undefined) {
      url.searchParams.set('include_discounts', params.include_discounts.toString());
    }
    if (params.include_bookings !== undefined) {
      url.searchParams.set('include_bookings', params.include_bookings.toString());
    }

    const response = await fetch(url.toString(), {
      headers: {
        'X-Public-Api-Key': API_KEY,
        Accept: 'application/json',
      },
      next: { revalidate: 60 }, // Cache 60 detik
    });

    if (response.ok) {
      const data = await response.json();
      return data;
    }
  } catch (error) {
    console.warn('⚠️ Calendar endpoint not available, falling back to separate calls:', error);
  }

  // Fallback: Combine separate calls
  try {
    const ids = params.ids
      ? (Array.isArray(params.ids) ? params.ids : params.ids.split(','))
      : params.id
        ? [params.id]
        : [];

    // Fetch data in parallel
    const [villasResponse, bookingsResponse, pricingResponse] = await Promise.all([
      fetchVillas({ per_page: 100 }),
      params.include_bookings !== false
        ? fetchManualBookings({
          villaId: params.id,
          start_date: params.start_date,
          end_date: params.end_date,
          per_page: 1000,
        })
        : Promise.resolve({ data: [] }),
      params.include_pricing !== false || params.include_discounts !== false
        ? fetchPricing({
          ids: ids.length > 0 ? ids : undefined,
          include_discounts: params.include_discounts !== false,
        })
        : Promise.resolve({ data: [] }),
    ]);

    // Filter villas by ids if provided
    let villas = villasResponse.data;
    if (ids.length > 0) {
      villas = villas.filter(v => ids.includes(v.id));
    }

    // Build dates array
    const start = new Date(params.start_date);
    const end = new Date(params.end_date);
    const dateRange: string[] = [];
    const current = new Date(start);

    while (current <= end) {
      dateRange.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }

    // Build booked dates map
    const bookedDatesMap: Record<string, Set<string>> = {};
    bookingsResponse.data.forEach(booking => {
      const villaId = booking.villaId;
      if (!bookedDatesMap[villaId]) {
        bookedDatesMap[villaId] = new Set();
      }

      const checkin = new Date(booking.checkin_date);
      const checkout = new Date(booking.checkout_date);
      const current = new Date(checkin);

      while (current < checkout) {
        bookedDatesMap[villaId].add(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
      }
    });

    // Build pricing map
    const pricingMap = new Map<string, PricingData>();
    pricingResponse.data.forEach((item: PricingData) => {
      pricingMap.set(item.id, item);
    });

    // Build result
    const result = villas.map(villa => {
      const pricing = params.include_pricing !== false
        ? (pricingMap.get(villa.id)?.pricing || villa.pricing)
        : null;
      const discounts = params.include_discounts !== false
        ? (pricingMap.get(villa.id)?.discounts || villa.pricing?.discounts || [])
        : [];
      const pricingRules = pricingMap.get(villa.id)?.pricing_rules || villa.pricing?.pricing_rules || [];
      const bookedDates = bookedDatesMap[villa.id] || new Set<string>();

      const dates = dateRange.map(dateStr => {
        const date = new Date(dateStr);
        const dayOfWeek = date.getDay();

        // Calculate base price berdasarkan hari
        // IMPORTANT: Minggu-Kamis (0-4) = weekday, Jumat (5) = friday, Sabtu (6) = weekend
        let basePrice = 0;
        if (pricing) {
          if (dayOfWeek === 5) {
            // Jumat = harga sendiri
            basePrice = pricing.friday || 0;
          } else if (dayOfWeek === 6) {
            // Sabtu = harga sendiri (weekend)
            basePrice = pricing.weekend || 0;
          } else {
            // Minggu-Kamis (0-4) = harga sama (weekday)
            basePrice = pricing.weekday || 0;
          }
        }

        const priced = calcNightPrice(
          pricing || { weekday: 0, friday: 0, weekend: 0 },
          discounts,
          dateStr,
          pricingRules
        );

        return {
          date: dateStr,
          price: basePrice,
          base_price: basePrice,
          final_price: priced.final,
          events: {
            is_booked: bookedDates.has(dateStr),
            has_discount: priced.hasDiscount,
            discount: priced.promotion ? {
              discount: priced.promotion.discount_value,
              discount_type: priced.promotion.discount_type,
            } : undefined,
          },
        };
      });

      return {
        id: villa.id,
        villa_name: villa.name,
        pricing: pricing ? {
          weekday: pricing.weekday || 0,
          friday: pricing.friday || 0,
          weekend: pricing.weekend || 0,
          discounts: discounts,
          pricing_rules: pricingRules,
        } : null,
        dates,
        updated_at: new Date().toISOString(),
      };
    });

    return {
      data: result,
      links: {
        first: '',
        last: '',
        prev: null,
        next: null,
      },
      meta: {
        current_page: 1,
        from: 1,
        last_page: 1,
        links: [],
        path: '',
        per_page: result.length,
        to: result.length,
        total: result.length,
      },
    };
  } catch (error) {
    console.error('Error fetching calendar (fallback):', error);
    throw error;
  }
}

/**
 * Fetch active discounts for homepage discount section
 * Cache: 30 seconds (shortest cache for frequently changing data)
 * 
 * @param params Query parameters
 * @returns Discount data with cache metadata
 */
export async function fetchDiscounts(
  params: {
    id?: string;
    active_only?: boolean;
    start_date?: string;
    end_date?: string;
    limit?: number;
    sort_by?: 'end_date' | 'discount_desc' | 'discount_asc';
  } = {}
): Promise<ApiResponse<DiscountData>> {
  // Try external API first (if endpoint exists)
  try {
    const url = new URL(`${API_BASE}/discounts`);

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, value.toString());
      }
    });

    const response = await fetch(url.toString(), {
      headers: {
        'X-Public-Api-Key': API_KEY,
        Accept: 'application/json',
      },
      next: { revalidate: 30 }, // Cache 30 detik (paling pendek)
    });

    if (response.ok) {
      const data = await response.json();
      return data;
    }
  } catch (error) {
    console.warn('⚠️ Discounts endpoint not available, falling back to villa data:', error);
  }

  // Fallback: Extract discounts from villa data
  // This maintains backward compatibility
  try {
    const villasResponse = await fetchVillas({ per_page: 100 });
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const discountData: DiscountData[] = [];

    for (const villa of villasResponse.data) {
      // Filter active villas
      if (villa.isActive === false) continue;

      const discounts = villa.pricing?.discounts || [];
      if (discounts.length === 0) continue;

      // Filter active discounts
      const activeDiscounts = discounts.filter((discount: any) => {
        if (params.active_only === false) return true;

        const discountDate = discount.date || discount.end_date || discount.date_end;
        if (!discountDate) return false;

        const endDate = new Date(discountDate);
        endDate.setHours(23, 59, 59, 999);

        return endDate >= now;
      });

      if (activeDiscounts.length === 0) continue;

      const basePrice = villa.pricing?.weekday || 0;

      const formattedDiscounts = activeDiscounts.map((discount: any) => {
        const discountPercent = discount.discount || discount.discount_value || 0;
        const discountType = discount.discount_type || 'percentage';

        let discountedPrice = basePrice;
        if (discountType === 'percentage') {
          discountedPrice = Math.round(basePrice * (1 - discountPercent / 100));
        } else {
          discountedPrice = Math.round(basePrice - discountPercent);
        }

        return {
          discount: discountPercent,
          discount_type: discountType,
          start_date: discount.start_date || discount.date || new Date().toISOString().split('T')[0],
          end_date: discount.end_date || discount.date || new Date().toISOString().split('T')[0],
          discounted_price: discountedPrice,
          original_price: basePrice,
        };
      });

      discountData.push({
        id: villa.id,
        villa_name: villa.name,
        villa_slug: villa.slug,
        villa_thumbnail: villa.media?.thumbnail,
        base_price: basePrice,
        discounts: formattedDiscounts,
        updated_at: new Date().toISOString(),
      });
    }

    // Sort
    discountData.sort((a, b) => {
      if (params.sort_by === 'discount_desc') {
        return (b.discounts[0]?.discount || 0) - (a.discounts[0]?.discount || 0);
      } else if (params.sort_by === 'discount_asc') {
        return (a.discounts[0]?.discount || 0) - (b.discounts[0]?.discount || 0);
      } else {
        // Default: sort by end_date
        const aDate = new Date(a.discounts[0]?.end_date || 0);
        const bDate = new Date(b.discounts[0]?.end_date || 0);
        return aDate.getTime() - bDate.getTime();
      }
    });

    // Apply limit
    const limitedData = params.limit
      ? discountData.slice(0, params.limit)
      : discountData;

    return {
      data: limitedData,
      links: {
        first: '',
        last: '',
        prev: null,
        next: null,
      },
      meta: {
        current_page: 1,
        from: 1,
        last_page: 1,
        links: [],
        path: '',
        per_page: limitedData.length,
        to: limitedData.length,
        total: discountData.length,
      },
    };
  } catch (error) {
    console.error('Error fetching discounts (fallback):', error);
    throw error;
  }
}