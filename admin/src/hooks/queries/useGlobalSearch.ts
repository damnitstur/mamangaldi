import { useQuery } from '@tanstack/react-query';
import { searchApiClient } from '@/api/SearchApiClient';

/**
 * Global search query hook.
 * Queries search results flat array from unified search endpoint.
 * Cache is active for 30s, garbage collection for 5m.
 * Enabled only when query length is 3 or more.
 */
export function useGlobalSearch(query: string) {
  const cleanQuery = (query || '').trim();

  return useQuery({
    queryKey: ['global-search', cleanQuery],
    queryFn: () => searchApiClient.search(cleanQuery),
    enabled: cleanQuery.length >= 3,
    staleTime: 30_000, // 30 seconds
    gcTime: 300_000, // 5 minutes
  });
}
