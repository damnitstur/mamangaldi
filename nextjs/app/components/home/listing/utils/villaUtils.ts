import { Villa } from '@/app/types/villa';
import { VillaData, formatYMD } from '@/app/components/calendar/index';

export const convertVillaToCalendarData = (villa: Villa): VillaData => {
  return {
    id: villa.id,
    name: villa.name,
    pricing: {
      weekday: villa.pricing?.weekday || 0,
      friday: villa.pricing?.friday || 0,
      weekend: villa.pricing?.weekend || 0,
      discounts: villa.pricing?.discounts || []
    },
    bookedDates: [], // For now, empty - would need to fetch from API
    lastCalendarUpdate: new Date().toISOString(),
  };
};