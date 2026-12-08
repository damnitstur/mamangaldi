// API Configuration
function getApiBaseUrl(): string {
  // Use local data if configured
  if (process.env.NEXT_PUBLIC_USE_LOCAL_DATA === 'true') {
    return '/api';
  }

  // Server-side: use internal or configured backend URL
  if (typeof window === 'undefined') {
    return process.env.INTERNAL_API_BASE_URL || process.env.NEXT_PUBLIC_ADMIN_URL || 'https://project.itstur.tech/api';
  }

  // Client-side: use public URL - use /api endpoints (Next.js wrappers) instead of direct Laravel
  return process.env.NEXT_PUBLIC_API_BASE_URL || '/api';
}

export const API_CONFIG = {
  BASE_URL: getApiBaseUrl(),
  // Public API for availability, discounts, calendar
  PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_PUBLIC_API_BASE_URL || `${process.env.NEXT_PUBLIC_ADMIN_URL || 'https://project.itstur.tech'}/api`,
  DEFAULT_TIMEOUT: 10000, // 10 seconds
  REVALIDATE_TIME: 300, // 5 minutes
  USE_LOCAL_DATA: process.env.NEXT_PUBLIC_USE_LOCAL_DATA === 'true',
};

// Villa Configuration
export const VILLA_CONFIG = {
  DEFAULT_PER_PAGE: 12,
  MAX_PER_PAGE: 50,
  DEFAULT_AMENITIES: [
    'private_pool',
    'wifi',
    'kitchen_set',
    'water_heater',
    'karaoke',
    'alat_bbq',
    'biliard',
    'tenis',
    'gathering_space',
    'playground',
    'floaties',
  ],
  AMENITY_LABELS: {
    private_pool: 'Private Pool',
    wifi: 'WiFi',
    kitchen_set: 'Kitchen Set',
    water_heater: 'Water Heater',
    karaoke: 'Karaoke',
    alat_bbq: 'BBQ Equipment',
    biliard: 'Billiard',
    tenis: 'Tennis',
    gathering_space: 'Gathering Space',
    playground: 'Playground',
    floaties: 'Pool Floaties',
  },
};

// UI Configuration
export const UI_CONFIG = {
  LOADING_SKELETON_COUNT: 8,
  MAX_VISIBLE_PAGES: 5,
  SEARCH_DEBOUNCE_MS: 500,
  AMENITIES_DISPLAY_LIMIT: 5,
};

// Validation helpers
export const validateApiConfig = () => {
  const errors = [];

  if (!API_CONFIG.BASE_URL) {
    errors.push('NEXT_PUBLIC_API_BASE_URL is required');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

// Currency config
export const USD_EXCHANGE_RATE = 17907; // 1 USD → IDR
export const SAR_EXCHANGE_RATE = 4788.33;  // 1 SAR → IDR (≈ USD/3.75)

/**
 * Get IDR exchange rate for the given currency.
 * Returns how many IDR = 1 unit of that currency.
 */
export const getExchangeRate = (_currency?: string): number => 1;

/**
 * Resolve the Intl locale string for currency formatting.
 * - USD always uses en-US
 * - SAR follows the page locale (ar → ar-SA, otherwise en-US for Latin digits)
 * - IDR uses the page locale: ar → ar-SA, id → id-ID, otherwise en-US
 */
export const getCurrencyLocale = (_pageLocale?: string, _currency = 'IDR'): string => 'id-ID';

// Format currency helper
export const formatCurrency = (
  amount: number | undefined | null,
  locale = 'id-ID',
  currency = 'IDR',
  showAskAdmin: boolean = false
) => {
  // Handle undefined, null, 0, or falsy values
  if (amount === undefined || amount === null || amount === 0 || !amount) {
    return showAskAdmin ? 'Ask Admin' : 'Rp 0';
  }

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format date helper
export const formatDate = (date: string | Date, locale = 'id-ID') => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

// Get amenity label
export const getAmenityLabel = (amenityKey: string) => {
  return (
    VILLA_CONFIG.AMENITY_LABELS[
    amenityKey as keyof typeof VILLA_CONFIG.AMENITY_LABELS
    ] || amenityKey.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
  );
};
