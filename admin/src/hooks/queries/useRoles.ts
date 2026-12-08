import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import roleApiClient from '@/api/RoleApiClient';

/**
 * Fetch semua roles.
 */
export function useRoles(filters?: Record<string, any>) {
  return useQuery({
    queryKey: queryKeys.roles.list(filters),
    queryFn:  () => roleApiClient.getRoles(filters),
    staleTime: 1000 * 60 * 10,
  });
}

/**
 * Fetch semua roles tanpa filter (untuk dropdown).
 */
export function useAllRoles() {
  return useQuery({
    queryKey: queryKeys.roles.list(),
    queryFn:  () => roleApiClient.getAllRoles(),
    staleTime: 1000 * 60 * 10,
  });
}

/**
 * Fetch single role detail.
 */
export function useRole(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.roles.detail(id!),
    queryFn:  () => roleApiClient.getRole(id!),
    enabled:  !!id,
  });
}

/**
 * Fetch semua permissions yang tersedia.
 */
export function usePermissions() {
  return useQuery({
    queryKey: queryKeys.roles.permissions(),
    queryFn:  () => roleApiClient.getPermissions(),
    staleTime: 1000 * 60 * 10,
  });
}
