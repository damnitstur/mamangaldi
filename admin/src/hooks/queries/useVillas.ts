import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { villaApiClient } from '@/api/VillaApiClient';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface VillaListFilters {
  status?: 'published' | 'draft' | 'archived';
  nama_villa?: string;
  page?: number;
  per_page?: number;
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

/**
 * Fetch paginated villa list.
 * Data di-cache 2 menit, background refetch saat stale.
 */
export function useVillas(filters?: VillaListFilters) {
  const page    = filters?.page     ?? 1;
  const perPage = filters?.per_page ?? 20;
  const apiFilters: Record<string, any> = {};
  if (filters?.status)     apiFilters.status     = filters.status;
  if (filters?.nama_villa) apiFilters.nama_villa = filters.nama_villa;

  return useQuery({
    queryKey: queryKeys.villas.list(filters),
    queryFn:  () => villaApiClient.getVillas(page, perPage, apiFilters),
  });
}

/**
 * Fetch single villa by ID.
 * Enabled hanya jika id tersedia.
 */
export function useVilla(id: number | string | undefined) {
  return useQuery({
    queryKey: queryKeys.villas.detail(id!),
    queryFn:  () => villaApiClient.getVilla(Number(id)),
    enabled:  !!id,
  });
}

/**
 * Fetch villa stats untuk dashboard.
 */
export function useVillaStats() {
  return useQuery({
    queryKey: queryKeys.villas.stats(),
    queryFn:  () => villaApiClient.getStats(),
    staleTime: 1000 * 60 * 5, // harga jarang berubah, 5 menit
  });
}
