import { VillaData } from './types';

export const dummyVillas: VillaData[] = [
  {
    id: '123',
    name: 'Villa Sunset Paradise',
    pricing: {
      weekday: 800000,
      friday: 1000000,
      weekend: 1500000,
      discounts: [
        { id: 1, name: 'Flash Sale', promo_type: 'general', discount_type: 'percentage', discount_value: 20, start_date: '2026-09-17', end_date: '2026-09-17' },
        { id: 2, name: 'Promo Khusus', promo_type: 'general', discount_type: 'percentage', discount_value: 15, start_date: '2026-09-24', end_date: '2026-09-24' },
        { id: 101, name: 'Flash Sale', promo_type: 'general', discount_type: 'percentage', discount_value: 20, start_date: '2025-10-22', end_date: '2025-10-22' },
        { id: 102, name: 'Promo Khusus', promo_type: 'general', discount_type: 'percentage', discount_value: 15, start_date: '2025-10-28', end_date: '2025-10-28' }
      ]
    },
    bookedDates: ['2026-09-18', '2026-09-25', '2025-10-26'],
    soldDates: ['2026-09-16', '2026-09-23', '2025-10-25'],
    lastCalendarUpdate: '2026-09-12T19:05:00Z'
  },
  {
    id: '456',
    name: 'Villa Ocean View',
    pricing: {
      weekday: 1200000,
      friday: 1800000,
      weekend: 2200000,
      discounts: [
        { id: 3, name: 'Early Bird', promo_type: 'early_bird', discount_type: 'percentage', discount_value: 25, start_date: '2026-09-15', end_date: '2026-09-15' },
        { id: 4, name: 'Mid Week', promo_type: 'general', discount_type: 'percentage', discount_value: 10, start_date: '2026-09-22', end_date: '2026-09-22' },
        { id: 103, name: 'Early Bird', promo_type: 'early_bird', discount_type: 'percentage', discount_value: 25, start_date: '2025-10-23', end_date: '2025-10-23' },
        { id: 104, name: 'Mid Week', promo_type: 'general', discount_type: 'percentage', discount_value: 10, start_date: '2025-10-30', end_date: '2025-10-30' }
      ]
    },
    bookedDates: ['2026-09-19', '2026-09-26', '2025-10-31'],
    soldDates: ['2026-09-13', '2026-09-20', '2025-10-24'],
    lastCalendarUpdate: '2026-09-12T19:00:00Z'
  },
  {
    id: '789',
    name: 'Villa Mountain Escape',
    pricing: {
      weekday: 650000,
      friday: 850000,
      weekend: 1100000,
      discounts: [
        { id: 5, name: 'Special Discount', promo_type: 'general', discount_type: 'percentage', discount_value: 30, start_date: '2026-09-21', end_date: '2026-09-21' },
        { id: 105, name: 'Special Discount', promo_type: 'general', discount_type: 'percentage', discount_value: 30, start_date: '2025-10-29', end_date: '2025-10-29' }
      ]
    },
    bookedDates: ['2026-09-15', '2026-09-22', '2025-10-28'],
    soldDates: ['2026-09-14', '2026-09-28', '2025-10-27'],
    lastCalendarUpdate: '2026-09-12T18:45:00Z'
  },
  {
    id: '101',
    name: 'Villa Garden Retreat',
    pricing: {
      weekday: 900000,
      friday: 1200000,
      weekend: 1600000,
      discounts: [
        { id: 6, name: 'Weekend Deal', promo_type: 'general', discount_type: 'percentage', discount_value: 35, start_date: '2026-09-18', end_date: '2026-09-18' },
        { id: 7, name: 'Last Minute', promo_type: 'last_minute', discount_type: 'percentage', discount_value: 20, start_date: '2026-09-27', end_date: '2026-09-27' },
        { id: 106, name: 'Weekend Deal', promo_type: 'general', discount_type: 'percentage', discount_value: 35, start_date: '2025-10-24', end_date: '2025-10-24' },
        { id: 107, name: 'Last Minute', promo_type: 'last_minute', discount_type: 'percentage', discount_value: 20, start_date: '2025-10-26', end_date: '2025-10-26' }
      ]
    },
    bookedDates: ['2026-09-12', '2026-09-29', '2025-10-30'],
    soldDates: ['2026-09-16', '2026-09-30', '2025-10-29'],
    lastCalendarUpdate: '2026-09-12T19:05:00Z'
  },
  {
    id: '202',
    name: 'Villa Beachfront Bliss',
    pricing: {
      weekday: 1500000,
      friday: 2000000,
      weekend: 2800000,
      discounts: [
        { id: 8, name: 'Beach Promo', promo_type: 'general', discount_type: 'percentage', discount_value: 40, start_date: '2026-09-25', end_date: '2026-09-25' },
        { id: 108, name: 'Beach Promo', promo_type: 'general', discount_type: 'percentage', discount_value: 40, start_date: '2025-10-25', end_date: '2025-10-25' }
      ]
    },
    bookedDates: ['2026-09-19', '2026-09-26', '2025-10-24'],
    soldDates: ['2026-09-18', '2026-09-27', '2025-10-23'],
    lastCalendarUpdate: '2026-09-12T17:30:00Z'
  },
  {
    id: '303',
    name: 'Villa Hillside Haven',
    pricing: {
      weekday: 750000,
      friday: 950000,
      weekend: 1300000,
      discounts: [
        { id: 9, name: 'Hillside Promo', promo_type: 'general', discount_type: 'percentage', discount_value: 25, start_date: '2026-09-23', end_date: '2026-09-23' },
        { id: 10, name: 'End of Month', promo_type: 'general', discount_type: 'percentage', discount_value: 30, start_date: '2026-09-30', end_date: '2026-09-30' },
        { id: 109, name: 'Hillside Promo', promo_type: 'general', discount_type: 'percentage', discount_value: 25, start_date: '2025-10-27', end_date: '2025-10-27' },
        { id: 110, name: 'End of Month', promo_type: 'general', discount_type: 'percentage', discount_value: 30, start_date: '2025-10-31', end_date: '2025-10-31' }
      ]
    },
    bookedDates: ['2026-09-14', '2026-09-28', '2025-10-26'],
    soldDates: ['2026-09-21', '2026-09-22', '2025-10-22'],
    lastCalendarUpdate: '2026-09-12T19:05:00Z'
  }
];