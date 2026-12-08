import { useQuery } from '@tanstack/react-query';
import { galleryApiClient } from '@/api/GalleryApiClient';

export function usePropertyMedia(propertyId: number | null) {
  return useQuery({
    queryKey: ['property-media', propertyId],
    queryFn: () => {
      if (!propertyId) return [];
      return galleryApiClient.getGallery(propertyId);
    },
    enabled: !!propertyId,
    staleTime: 30000,
  });
}
