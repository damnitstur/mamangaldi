export interface VillaTag {
  slug: string;
  name: string;
  color?: string | null;
  icon?: string | null;
}

export interface Villa {
  id: string;
  slug: string;
  name: string;
  description: string;
  capacity: number;
  bedrooms: number;
  bathrooms: number;
  /** Tags dari taxonomy type=tag di Laravel */
  tags?: VillaTag[];
  /** First tag slug — alias untuk backward compat dengan local villas.json */
  category?: string | null;
  amenities: {
    private_pool?: boolean;
    karaoke?: boolean;
    wifi?: boolean;
    water_heater?: boolean;
    kitchen_set?: boolean;
    alat_bbq?: boolean;
    biliard?: boolean;
    tenis?: boolean;
    gathering_space?: boolean;
    playground?: boolean;
    floaties?: boolean;
  };
  pricing: {
    weekday: number;
    friday: number;
    weekend: number;
    discounts?: Promotion[];
    pricing_rules?: PricingRule[];
  };
  summaryPrice?: number | null;
  summaryOriginalPrice?: number | null;
  thumbnail?: string;
  gallery_images?: VillaImage[];
  media: {
    gallery: string[];
    thumbnail?: string;
    cover_image?: {
      id?: number;
      title?: string;
      image_url?: string;
      category?: string;
    };
  };
  location: {
    area?: string | null;
    regency?: string | null;
    maps_text?: string | null;
    maps_url?: string | null;
    gmaps?: string | null;
    latitude?: string | null;
    longitude?: string | null;
    dari_jalan_utama?: string | null;
    parkir?: string | null;
    pemandangan?: string | null;
  };
  pool?: {
    length?: string | null;
    width?: string | null;
    depth_shallow?: string | null;
    depth_deep?: string | null;
  };
  property?: {
    jumlah_bangunan?: string | null;
    luas_total?: string | null;
    jumlah_lantai?: string | null;
    detail_lantai?: any[];
  };
  bed_configuration?: any[];
  rating?: string | null;
  kelebihan?: string[];
  kekurangan?: string[];
  additional?: any[];
  airbnb_link?: string | null;
  ical_url?: string | null;
  bookedDates?: string[];
  booked_dates?: string[];
  isFeatured?: boolean;
  isActive?: boolean;
}

export interface Promotion {
  id: string | number;
  name: string;
  promo_type: string;          // e.g. 'early_bird', 'last_minute', 'long_stay', 'general'
  discount_type: 'percentage' | 'fixed_amount';
  discount_value: number;      // e.g. 10 (percent) or 150000 (IDR)
  start_date?: string | null;
  end_date?: string | null;
  min_stay_days?: number | null;
}

export interface PricingRule {
  id?: string | number;
  name?: string;
  start_date: string;
  end_date: string;
  adjustment_type?: 'percentage' | 'fixed_amount' | 'fixed_price' | 'fixed';
  adjustment_value?: number;
  // Admin / dynamic pricing compatibility
  rule_type?: 'percentage' | 'fixed';
  type?: string;
  value?: number;
  day_type?: 'all' | 'weekday' | 'friday' | 'saturday';
  priority?: number;
}

export interface PricedNight {
  base: number;          // harga dasar asli (weekday/friday/weekend)
  adjusted: number;      // harga setelah seasonal adjustment (jika ada)
  final: number;         // harga akhir setelah diskon (jika ada)
  discount?: number;     // jumlah potongan (adjusted - final)
  promotion?: Promotion; // promo yang dipakai
  pricing_rule?: PricingRule; // rule musiman yang dipakai
  hasDiscount: boolean;
}

// Additional shared types for villa detail page
export interface VillaImage {
  id: string | number;
  // support both legacy and normalized field names for compatibility
  imageUrl: string;
  url: string;
  altText?: string;
  title?: string;
  caption?: string;
  category?: string;
  isFeatured?: boolean;
  featured?: boolean;
}

export interface VillaAmenity {
  id: string;
  key: string;
  name: string;
  category?: string;
  available?: boolean;
  description?: string;
}

export interface BedConfiguration {
  type?: string;
  count?: number;
  size?: string;
}

export interface VillaSpecs {
  capacity: number;
  bedrooms: number;
  bathrooms: number;
}

export interface VillaCalendar {
  weekday?: number;
  friday?: number;
  weekend?: number;
  special?: number | undefined;
  currency?: string;
}

// Backwards-compatible alias expected by some components
export type VillaPricing = VillaCalendar;

export interface VillaHighlights {
  kelebihan?: string[];
  kekurangan?: string[];
}

/**
 * VillaDetail: detailed villa object used on detail pages.
 * Extends base `Villa` with detail-specific fields used by the UI.
 */
export type VillaDetail = Villa & {
  galleryImages?: VillaImage[];
  amenities?: VillaAmenity[] | any;
  specs?: VillaSpecs;
  highlights?: VillaHighlights;
  pricing?: VillaCalendar | any;
  rating?: number | string;
  reviewCount?: number;
};

export interface ManualBooking {
  id: number;
  manual_booking_id: number;
  villaId: string;
  villa_name: string;
  checkin_date: string;
  checkout_date: string;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T> {
  data: T[];
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    links: Array<{
      url: string | null;
      label: string;
      active: boolean;
    }>;
    path: string;
    per_page: number;
    to: number;
    total: number;
  };
}
