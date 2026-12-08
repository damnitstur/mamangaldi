import { useQuery } from '@tanstack/react-query';
import { calendarApiClient } from '@/api/CalendarApiClient';
import { propertyApiClient } from '@/api/PropertyApiClient';

export function useCalendarGrid(month: number, year: number, search?: string) {
  const propertiesQuery = useQuery({
    queryKey: ['calendar-properties', search],
    queryFn: () => propertyApiClient.getProperties(search),
    staleTime: 30000,
  });

  const eventsQuery = useQuery({
    queryKey: ['calendar-events', month, year],
    queryFn: () => calendarApiClient.getEvents(month, year),
    staleTime: 30000,
  });

  return {
    isLoading: propertiesQuery.isLoading || eventsQuery.isLoading,
    isError: propertiesQuery.isError || eventsQuery.isError,
    error: propertiesQuery.error || eventsQuery.error,
    properties: propertiesQuery.data?.villas || [],
    events: eventsQuery.data?.events || [],
    refetch: async () => {
      await Promise.all([propertiesQuery.refetch(), eventsQuery.refetch()]);
    },
  };
}
