import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/queryKeys';
import { villaApiClient } from '@/api/VillaApiClient';
import type { CreateVillaPayload } from '@/api/VillaApiClient';

// ─── Create ───────────────────────────────────────────────────────────────────

export function useCreateVilla() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateVillaPayload) =>
      villaApiClient.createVilla(payload),

    onSuccess: (newVilla) => {
      // Invalidate semua list → akan refetch otomatis
      qc.invalidateQueries({ queryKey: queryKeys.villas.lists() });
      toast.success(`Villa "${newVilla.nama_villa}" berhasil dibuat.`);
    },

    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? 'Gagal membuat villa.';
      toast.error(msg);
    },
  });
}

// ─── Update ───────────────────────────────────────────────────────────────────

export function useUpdateVilla() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<CreateVillaPayload> }) =>
      villaApiClient.updateVilla(id, payload),

    onSuccess: (updatedVilla, { id }) => {
      // Update cache detail langsung tanpa refetch
      qc.setQueryData(queryKeys.villas.detail(id), updatedVilla);
      // Invalidate list supaya data fresh di halaman list
      qc.invalidateQueries({ queryKey: queryKeys.villas.lists() });
      toast.success('Villa berhasil disimpan.');
    },

    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? 'Gagal menyimpan villa.';
      toast.error(msg);
    },
  });
}

// ─── Delete ───────────────────────────────────────────────────────────────────

export function useDeleteVilla() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => villaApiClient.deleteVilla(id),

    onSuccess: (_, id) => {
      // Hapus cache detail
      qc.removeQueries({ queryKey: queryKeys.villas.detail(id) });
      // Invalidate list
      qc.invalidateQueries({ queryKey: queryKeys.villas.lists() });
      toast.success('Villa berhasil dihapus.');
    },

    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? 'Gagal menghapus villa.';
      toast.error(msg);
    },
  });
}
