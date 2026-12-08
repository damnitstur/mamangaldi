export interface BookingLink {
  id: number;
  property_id: number;
  admin_id: number;
  admin_name: string;
  whatsapp_number: string | null;
  link_token: string;
  booking_url: string;
  full_booking_url: string;
  admin_booking_url?: string;
  public_booking_url?: string;
  urls?: {
    admin?: string;
    public?: string;
  };
  is_active: boolean;
  booking_link_pricing_id: number | null;
  /** Admin-configured payment gateway. null = follow global config. */
  payment_gateway: 'midtrans' | 'xendit' | null;
  created_at: string;
  updated_at: string;
  villa?: {
    id: number;
    nama_villa: string;
    slug: string;
  };
}

export interface BookingLinkListResponse {
  data: BookingLink[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface AvailabilityCheckRequest {
  villa_id?: number;
  checkin_date: string;
  checkout_date: string;
}

export interface AvailabilityResult {
  available: boolean;
  villa_name?: string; // Optional because it might not be present when checking all villas
  message: string;
  total_nights?: number;
  checkin?: string;
  checkout?: string;
  booking_url?: string;
  conflicting_bookings?: Array<{
    layer?: 'reservation' | 'soft_hold' | 'booking_link';
    type?: string;
    checkin: string;
    checkout: string;
    guest_name: string;
    booking_code: string;
    admin_name?: string;
    status?: string;
    expires_at?: string;
  }>;
  available_villas?: Array<{
    villa_name: string;
    total_nights: number;
    checkin: string;
    checkout: string;
    booking_url?: string;
  }>;
  unavailable_villas?: Array<{
    villa_name: string;
    conflicting_bookings: Array<{
      layer?: 'reservation' | 'soft_hold' | 'booking_link';
      type?: string;
      checkin: string;
      checkout: string;
      guest_name: string;
      booking_code: string;
      admin_name?: string;
      status?: string;
      expires_at?: string;
    }>;
  }>;
}

export interface GenerateLinkRequest {
  property_ids: number[];
  whatsapp_number?: string;
  is_active: boolean;
  /** Admin-configured payment gateway for this link. */
  payment_gateway?: 'midtrans' | 'xendit';
  // Optional: if provided, availability is checked per villa
  checkin_date?: string;
  checkout_date?: string;
}

export interface GenerateLinkResponse {
  created: number;
  updated: number;
  failed: number;
  links: BookingLink[];
  skipped?: Array<{
    property_id: number;
    villa_name?: string;
    reason: 'no_pricing' | 'not_available' | 'internal_error' | string;
    message?: string;
    conflicting_bookings?: Array<{
      layer?: 'reservation' | 'soft_hold' | 'booking_link';
      type?: string;
      booking_code: string;
      guest_name: string;
      checkin: string;
      checkout: string;
      status: string;
      expires_at?: string;
    }>;
  }>;
}

export interface RegenerateTokenRequest {
  property_id: number;
}

export interface RegenerateTokenResponse {
  success: boolean;
  link: BookingLink;
  message: string;
}

export interface BookingLinkPricing {
  id: number;
  booking_link_id: number;
  checkin_date: string;
  checkout_date: string;
  fixed_total_price: number;
  weekday_price: number;
  friday_price: number;
  weekend_price: number;
  capacity?: number | null;
  daily_pricing: Array<{
    date: string;
    day_name: string;
    day_type: 'weekday' | 'friday' | 'weekend';
    price: number;
  }>;
  note?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PricingSuggestion {
  weekday_price: number;
  friday_price: number;
  weekend_price: number;
  weekday_subtotal: number;
  friday_subtotal: number;
  weekend_subtotal: number;
  total: number;
  weekday_count: number;
  friday_count: number;
  weekend_count: number;
}

export interface DateBreakdown {
  date: string;
  day_name: string;
  day_type: 'weekday' | 'friday' | 'weekend';
}

export interface CalculateSuggestionRequest {
  checkin_date: string;
  checkout_date: string;
  fixed_total_price: number;
}

export interface CalculateSuggestionResponse {
  success: boolean;
  data: {
    suggestion: PricingSuggestion;
    breakdown: DateBreakdown[];
  };
}

export interface CreatePricingRequest {
  checkin_date: string;
  checkout_date: string;
  fixed_total_price: number;
  weekday_price: number;
  friday_price: number;
  weekend_price: number;
  capacity?: number;
  note?: string;
}

export interface CreatePricingResponse {
  success: boolean;
  message: string;
  data: BookingLinkPricing;
}
