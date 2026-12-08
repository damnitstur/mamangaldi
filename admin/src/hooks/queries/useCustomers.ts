import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { customerApiClient } from '@/api/CustomerApiClient';

export interface CustomerListFilters {
  page?: number;
  limit?: number;
  search?: string;
}

/**
 * Fetch paginated customer list.
 */
export function useCustomers(filters?: CustomerListFilters) {
  return useQuery({
    queryKey: queryKeys.customers.list(filters),
    queryFn:  () => customerApiClient.getCustomers(
      filters?.page ?? 1,
      filters?.limit ?? 20,
      filters
    ),
  });
}

/**
 * Fetch single customer by ID.
 */
export function useCustomer(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.customers.detail(id!),
    queryFn:  () => customerApiClient.getCustomer(id!),
    enabled:  !!id,
  });
}

/**
 * Fetch customer stats.
 */
export function useCustomerStats() {
  return useQuery({
    queryKey: queryKeys.customers.stats(),
    queryFn:  () => customerApiClient.getStats(),
    staleTime: 1000 * 60 * 5,
  });
}
