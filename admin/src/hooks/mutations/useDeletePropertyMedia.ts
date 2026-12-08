import { useMutation, useQueryClient } from '@tanstack/react-query';
import { galleryApiClient } from '@/api/GalleryApiClient';

export function useDeletePropertyMedia(propertyId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (imageIds: number[]) => {
      if (!propertyId) throw new Error('Property ID is required');
      if (imageIds.length === 1) {
        return galleryApiClient.deleteGalleryImage(propertyId, imageIds[0]);
      } else {
        return galleryApiClient.batchDeleteGalleryImages(propertyId, imageIds);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-media', propertyId] });
      queryClient.invalidateQueries({ queryKey: ['calendar-properties'] });
    },
  });
}
