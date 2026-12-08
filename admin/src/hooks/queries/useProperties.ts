import { useQuery } from '@tanstack/react-query';
import { propertyApiClient } from '@/api/PropertyApiClient';

export function useProperties(search?: string) {
  return useQuery({
    queryKey: ['properties', search],
    queryFn: () => propertyApiClient.getProperties(search),
    staleTime: 30000,
  });
}
