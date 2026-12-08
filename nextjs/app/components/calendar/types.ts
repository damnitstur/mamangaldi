import { Promotion, PricingRule } from '@/app/types/villa';

export interface VillaPricing {
  weekday: number;
  friday: number;
  weekend: number;
  discounts: Promotion[];
  pricing_rules?: PricingRule[];
}

export interface VillaData {
  id: string;
  name: string;
  slug?: string;
  pricing: VillaPricing;
  bookedDates: string[];
  soldDates?: string[];
  maintenanceDates?: string[];
  datePrices?: Record<string, { base: number, final: number, hasDiscount: boolean, rule?: any, promo?: any }>;
  lastCalendarUpdate?: string;
  thumbnail_image?: string;
  thumbnail?: string;
  kapasitas?: number;
  bedroom?: number;
  wifi?: boolean;
  gallery_images?: Array<{
    imageUrl?: string;
    url?: string;
    image_url?: string;
    category?: string;
    altText?: string;
  }>;
  gallery?: Array<{
    imageUrl?: string;
    url?: string;
    image_url?: string;
    category?: string;
  }>;
}

export interface PriceInfo {
  base: number;
  final: number;
  discount?: any;
}

export interface CalendarCell {
  type: 'prev-month' | 'current-month' | 'next-month';
  day: number;
  date?: Date;
  key: string;
}

export type HargaFormat = 'jt' | 'm';