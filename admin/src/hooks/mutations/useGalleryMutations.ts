import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/queryKeys';
import { galleryApiClient } from '@/api/GalleryApiClient';

// ─── Upload single image ──────────────────────────────────────────────────────

export function useUploadGalleryImage(villaId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) =>
      galleryApiClient.uploadGalleryImage(villaId, formData),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.gallery.villa(villaId) });
      toast.success('Foto berhasil diupload.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal upload foto.');
    },
  });
}

// ─── Upload multiple images ───────────────────────────────────────────────────

export function useUploadGalleryImages(villaId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) =>
      galleryApiClient.uploadGalleryImages(villaId, formData),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.gallery.villa(villaId) });
      toast.success('Foto berhasil diupload.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal upload foto.');
    },
  });
}

// ─── Update image metadata ────────────────────────────────────────────────────

export function useUpdateGalleryImage(villaId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ imageId, data }: { imageId: number; data: Record<string, any> }) =>
      galleryApiClient.updateGalleryImage(villaId, imageId, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.gallery.villa(villaId) });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal update foto.');
    },
  });
}

// ─── Batch update ─────────────────────────────────────────────────────────────

export function useBatchUpdateGallery(villaId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (updates: Array<{ id: number; [key: string]: any }>) =>
      galleryApiClient.batchUpdateGalleryImages(villaId, updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.gallery.villa(villaId) });
      toast.success('Gallery berhasil diperbarui.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal update gallery.');
    },
  });
}

// ─── Delete image ─────────────────────────────────────────────────────────────

export function useDeleteGalleryImage(villaId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (imageId: number) =>
      galleryApiClient.deleteGalleryImage(villaId, imageId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.gallery.villa(villaId) });
      toast.success('Foto berhasil dihapus.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal hapus foto.');
    },
  });
}

// ─── Reorder gallery ──────────────────────────────────────────────────────────

export function useReorderGallery(villaId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (imageIds: number[]) =>
      galleryApiClient.reorderGallery(villaId, imageIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.gallery.villa(villaId) });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal menyimpan urutan.');
    },
  });
}
