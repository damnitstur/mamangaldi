import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { galleryApiClient } from '@/api/GalleryApiClient';

/**
 * Fetch semua gambar gallery untuk satu villa.
 */
export function useGallery(villaId: number | string | undefined) {
  return useQuery({
    queryKey: queryKeys.gallery.villa(villaId!),
    queryFn:  () => galleryApiClient.getGallery(Number(villaId)),
    enabled:  !!villaId,
    staleTime: 1000 * 60 * 3,
  });
}

/**
 * Fetch stats gallery (jumlah foto, cover, featured) untuk satu villa.
 */
export function useGalleryStats(villaId: number | string | undefined) {
  return useQuery({
    queryKey: queryKeys.gallery.stats(villaId!),
    queryFn:  () => galleryApiClient.getGalleryStats(Number(villaId)),
    enabled:  !!villaId,
    staleTime: 1000 * 60 * 3,
  });
}
