import { useMutation, useQueryClient } from '@tanstack/react-query';
import { galleryApiClient } from '@/api/GalleryApiClient';

export function useUploadPropertyMedia(propertyId: number | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (formData: FormData) => {
      if (!propertyId) throw new Error('Property ID is required');
      return galleryApiClient.uploadGalleryImages(propertyId, formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property-media', propertyId] });
      queryClient.invalidateQueries({ queryKey: ['calendar-properties'] });
    },
  });
}
