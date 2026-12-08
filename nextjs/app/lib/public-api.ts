/**
 * Public API Client for Availability, Discounts, and Calendar
 * 
 * ✅ FIXED: Frontend now calls INTERNAL BACKEND ROUTES
 * Backend routes proxy to external API with API key (hidden from browser)
 * 
 * Previously: Frontend -> External API (API key exposed in headers) ❌
 * Now: Frontend -> /api/discounts -> External API (API key hidden in backend) ✅
 */

// Use internal backend routes instead of external API
const INTERNAL_API_BASE = '/api'; // Points to /app/api/discounts, /api/availability, etc

// Types
export interface AvailabilityData {
  id: string;
  villa_name: string;
  booked_dates: string[];
  total_booked: number;
}

export interface DiscountData {
  id: string;
  villa_name: string;
  villa_slug: string;
  villa_thumbnail: string | null;
  base_price: number;
  discounts: Array<{
    discount: number;
    discount_type: 'percentage' | 'fixed';
    start_date: string;
    end_date: string;
    discounted_price: number;
    original_price: number;
  }>;
  updated_at: string;
}

export interface CalendarDateData {
  date: string;
  price: number;
  base_price: number;
  final_price: number;
  is_booked?: boolean;
  pricing_rule?: any;
  promotion?: any;
  events: {
    is_booked: boolean;
    has_discount: boolean;
    discount?: {
      discount: number;
      discount_type: 'percentage' | 'fixed';
    } | null;
  };
}

export interface CalendarData {
  id: string;
  villa_name: string;
  slug?: string;
  villa_slug?: string;
  pricing: {
    weekday: number;
    friday: number;
    weekend: number;
  };
  dates: CalendarDateData[];
  updated_at: string;
}

export interface PublicApiResponse<T> {
  data: T[];
  meta: {
    date_range?: {
      start: string;
      end: string;
    };
    total_active?: number;
    cache_duration: number;
    last_updated: string;
  };
}

/**
 * Generic API request helper - calls INTERNAL backend routes
 */
// Get base URL for server/client SSR compatibility
function getBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000';
}

async function publicApiRequest<T>(
  endpoint: string,
  params: Record<string, any> = {}
): Promise<PublicApiResponse<T>> {
  const baseUrl = getBaseUrl();
  const url = new URL(`${INTERNAL_API_BASE}/${endpoint}`, baseUrl);

  // Add query parameters
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      if (Array.isArray(value)) {
        url.searchParams.set(key, value.join(','));
      } else {
        url.searchParams.set(key, String(value));
      }
    }
  });

  try {
    const response = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        // ✅ NO X-Public-Api-Key header sent from frontend
        // Backend route will use internal API key
      },
      next: { revalidate: process.env.NODE_ENV === 'development' ? 0 : 30 }, // Cache 30 seconds
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'API request failed' }));
      throw new Error(error.message || `API request failed: ${response.status}`);
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      console.error(`Network error accessing ${url.toString()}:`, error);
      throw new Error(
        `Failed to connect to API. Please check your connection.`
      );
    }
    throw error;
  }
}

/**
 * 1. Availability API
 * GET /api/public/availability
 *
 * Check ketersediaan tanggal untuk villa (apakah sudah di-book atau tidak)
 * Cache: 30 seconds
 */
export async function fetchPublicAvailability(params: {
  id?: string;
  ids?: string | string[];
  start_date: string;
  end_date: string;
}): Promise<PublicApiResponse<AvailabilityData>> {
  const queryParams: Record<string, any> = {
    start_date: params.start_date,
    end_date: params.end_date,
  };

  if (params.id) {
    queryParams.id = params.id;
  } else if (params.ids) {
    queryParams.ids = Array.isArray(params.ids)
      ? params.ids.join(',')
      : params.ids;
  }

  return publicApiRequest<AvailabilityData>('availability', queryParams);
}

/**
 * 2. Discounts API
 * GET /api/public/discounts
 *
 * Daftar diskon aktif untuk homepage discount section
 * Cache: 30 seconds
 */
export async function fetchPublicDiscounts(
  params: {
    id?: string;
    active_only?: boolean;
    start_date?: string;
    end_date?: string;
    limit?: number;
    sort_by?: 'end_date' | 'discount_desc' | 'discount_asc';
  } = {}
): Promise<PublicApiResponse<DiscountData>> {
  const queryParams: Record<string, any> = {
    // Convert boolean to "1" or "0" for Laravel validation
    active_only: params.active_only ?? true ? '1' : '0',
    limit: params.limit ?? 10,
    sort_by: params.sort_by ?? 'end_date',
  };

  if (params.id) {
    queryParams.id = params.id;
  }
  if (params.start_date) {
    queryParams.start_date = params.start_date;
  }
  if (params.end_date) {
    queryParams.end_date = params.end_date;
  }

  return publicApiRequest<DiscountData>('discounts', queryParams);
}

/**
 * 3. Calendar API
 * GET /api/public/calendar
 *
 * Data lengkap untuk calendar: harga per tanggal + events (booking + discount)
 * Cache: 60 seconds
 */
export async function fetchPublicCalendar(params: {
  id?: string;
  ids?: string | string[];
  start_date: string;
  end_date: string;
  include_pricing?: boolean;
  include_discounts?: boolean;
  include_bookings?: boolean;
}): Promise<PublicApiResponse<CalendarData>> {
  const queryParams: Record<string, any> = {
    start_date: params.start_date,
    end_date: params.end_date,
    // Convert boolean to "1" or "0" for Laravel validation
    include_pricing: params.include_pricing ?? true ? '1' : '0',
    include_discounts: params.include_discounts ?? true ? '1' : '0',
    include_bookings: params.include_bookings ?? true ? '1' : '0',
  };

  if (params.id) {
    queryParams.id = params.id;
  } else if (params.ids) {
    queryParams.ids = Array.isArray(params.ids)
      ? params.ids.join(',')
      : params.ids;
  }

  return publicApiRequest<CalendarData>('calendar', queryParams);
}

/**
 * Helper: Generate date range array
 */
export function generateDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);
  const current = new Date(start);

  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }

  return dates;
}

/**
 * Helper: Calculate available dates from booked dates
 */
export function calculateAvailableDates(
  startDate: string,
  endDate: string,
  bookedDates: string[]
): string[] {
  const allDates = generateDateRange(startDate, endDate);
  const bookedSet = new Set(bookedDates);
  return allDates.filter((date) => !bookedSet.has(date));
}

export async function fetchCalendarThumbs(): Promise<{
  success: boolean;
  data: Record<string, { header: string | null; gallery: { url: string; category: string | null }[] }>;
}> {
  try {
    const baseUrl = getBaseUrl();
    const url = new URL(`${INTERNAL_API_BASE}/gallery/calendar-thumbs`, baseUrl);
    
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
    });
    
    if (!response.ok) {
      throw new Error(`API returned ${response.status}: ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch calendar thumbs:', error);
    return { success: false, data: {} };
  }
}
