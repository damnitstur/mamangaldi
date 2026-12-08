import { useQuery } from '@tanstack/react-query';
import { propertyApiClient } from '@/api/PropertyApiClient';

export function usePropertyUnits(propertyId: number | null) {
  return useQuery({
    queryKey: ['property-units', propertyId],
    queryFn: async () => {
      if (!propertyId) return [];
      const response = await propertyApiClient.getProperties();
      const property = response.villas.find(p => p.id === propertyId);
      return property ? property.units : [];
    },
    enabled: !!propertyId,
    staleTime: 30000,
  });
}
