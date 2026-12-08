import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/queryKeys';
import taxonomyApiClient, {
  type CreateTaxonomyPayload,
  type UpdateTaxonomyPayload,
} from '@/api/TaxonomyApiClient';

// ─── Create ───────────────────────────────────────────────────────────────────

export function useCreateTaxonomy() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTaxonomyPayload) =>
      taxonomyApiClient.create(payload),

    onSuccess: (newTax) => {
      qc.invalidateQueries({ queryKey: queryKeys.taxonomies.lists() });
      toast.success(`Taxonomy "${newTax.name}" berhasil dibuat.`);
    },

    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? 'Gagal membuat taxonomy.';
      toast.error(msg);
    },
  });
}

// ─── Update ───────────────────────────────────────────────────────────────────

export function useUpdateTaxonomy() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateTaxonomyPayload }) =>
      taxonomyApiClient.update(id, payload),

    onSuccess: (updated) => {
      // Update cache detail langsung
      qc.setQueryData(queryKeys.taxonomies.detail(updated.id), updated);
      // Invalidate semua list (bisa ada di berbagai type filter)
      qc.invalidateQueries({ queryKey: queryKeys.taxonomies.lists() });
      toast.success('Taxonomy berhasil disimpan.');
    },

    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? 'Gagal menyimpan taxonomy.';
      toast.error(msg);
    },
  });
}

// ─── Delete / Deactivate ──────────────────────────────────────────────────────

export function useDeleteTaxonomy() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => taxonomyApiClient.destroy(id),

    onSuccess: (result, id) => {
      qc.removeQueries({ queryKey: queryKeys.taxonomies.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.taxonomies.lists() });

      // Backend bisa soft-deactivate jika taxonomy dipakai
      if (result.action === 'deactivated') {
        toast.warning('Taxonomy masih dipakai — dinonaktifkan, bukan dihapus.');
      } else {
        toast.success('Taxonomy berhasil dihapus.');
      }
    },

    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? 'Gagal menghapus taxonomy.';
      toast.error(msg);
    },
  });
}
