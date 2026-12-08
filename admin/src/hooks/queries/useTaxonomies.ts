import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import taxonomyApiClient, { type TaxonomyType } from '@/api/TaxonomyApiClient';

/**
 * Fetch semua taxonomy, opsional filter per type dan active status.
 *
 * Contoh:
 *   useTaxonomies()                        → semua taxonomy
 *   useTaxonomies({ type: 'tag' })         → tag saja
 *   useTaxonomies({ active: 'true' })      → yang aktif saja
 */
export function useTaxonomies(params?: {
  type?:   TaxonomyType;
  active?: 'true' | 'false' | 'all';
}) {
  return useQuery({
    queryKey: queryKeys.taxonomies.list(params?.type, params?.active),
    queryFn:  () => taxonomyApiClient.list({ type: params?.type, active: params?.active }),
    staleTime: 1000 * 60 * 5, // taxonomy jarang berubah, 5 menit
  });
}

/**
 * Fetch single taxonomy by ID.
 */
export function useTaxonomy(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.taxonomies.detail(id!),
    queryFn:  () => taxonomyApiClient.get(id!),
    enabled:  !!id,
  });
}
