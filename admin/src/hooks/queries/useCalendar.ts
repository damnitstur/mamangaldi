import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { calendarApiClient } from '@/api/CalendarApiClient';

/**
 * Fetch calendar events untuk bulan/tahun tertentu.
 */
export function useCalendarEvents(month: number, year: number) {
  return useQuery({
    queryKey: queryKeys.calendar.events(month, year),
    queryFn:  () => calendarApiClient.getEvents(month, year),
    staleTime: 1000 * 60 * 2,
  });
}

/**
 * Fetch villa list untuk calendar filter dropdown.
 */
export function useCalendarVillas(search?: string) {
  return useQuery({
    queryKey: queryKeys.calendar.villas(),
    queryFn:  () => calendarApiClient.getVillas(search),
    staleTime: 1000 * 60 * 10,
  });
}
