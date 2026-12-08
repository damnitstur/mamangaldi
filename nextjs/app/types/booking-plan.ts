import { Villa } from './villa';
import { DayType } from '@/app/lib/booking-calculator';

export interface BookingSearchFilters {
    budget: number;
    checkIn: string; // YYYY-MM-DD
    checkOut: string; // YYYY-MM-DD
    capacity: number;
}

export interface BookingSearchResult {
    villa: Villa;
    averagePrice: number;
    matchScore: number;
    reason?: string;
    priceGap?: number;
    isExactMatch: boolean;
}

export interface PriceBreakdown {
    date: string;
    dayType: DayType;
    price: number;
}

export interface VillaPricingComparison {
    villa: Villa;
    weekdayPrice: number;
    fridayPrice: number;
    weekendPrice: number;
}
