import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { reservationApiClient } from '@/api/ReservationApiClient';

export interface ReservationListFilters {
  page?: number;
  per_page?: number;
  status?: string;
  property_id?: number;
  from_date?: string;
  to_date?: string;
  [key: string]: any;
}

/**
 * Fetch paginated reservation list.
 */
export function useReservations(filters?: ReservationListFilters) {
  return useQuery({
    queryKey: queryKeys.reservations.list(filters),
    queryFn:  () => reservationApiClient.listReservations(
      filters?.page ?? 1,
      filters?.per_page ?? 20,
      filters
    ),
  });
}

/**
 * Fetch reservation workspace (detail + invoices + payments).
 */
export function useReservationWorkspace(id: number | string | undefined) {
  return useQuery({
    queryKey: queryKeys.reservations.workspace(id!),
    queryFn:  () => reservationApiClient.getReservationWorkspace(Number(id)),
    enabled:  !!id,
  });
}

/**
 * Fetch pending reservation requests.
 */
export function useReservationRequests(filters?: Record<string, any>) {
  return useQuery({
    queryKey: queryKeys.reservations.requests(filters),
    queryFn:  () => reservationApiClient.listReservationRequests(
      filters?.page ?? 1,
      filters?.per_page ?? 20,
      filters
    ),
  });
}

/**
 * Fetch jumlah pending requests (untuk badge notifikasi).
 */
export function useReservationRequestsCount() {
  return useQuery({
    queryKey: queryKeys.reservations.requestsCount(),
    queryFn:  () => reservationApiClient.getRequestsCount(),
    staleTime: 1000 * 60,  // 1 menit — untuk badge
    refetchInterval: 1000 * 60 * 2, // auto-refetch tiap 2 menit
  });
}
