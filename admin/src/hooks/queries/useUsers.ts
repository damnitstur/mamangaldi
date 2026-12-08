import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import userApiClient from '@/api/UserApiClient';

export interface UserListFilters {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
}

/**
 * Fetch paginated user list.
 */
export function useUsers(filters?: UserListFilters) {
  return useQuery({
    queryKey: queryKeys.users.list(filters),
    queryFn:  () => userApiClient.getUsers(
      filters?.page ?? 1,
      filters?.limit ?? 20,
      filters
    ),
  });
}

/**
 * Fetch single user by ID.
 */
export function useUser(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.users.detail(id!),
    queryFn:  () => userApiClient.getUser(id!),
    enabled:  !!id,
  });
}

/**
 * Fetch user stats.
 */
export function useUserStats() {
  return useQuery({
    queryKey: queryKeys.users.stats(),
    queryFn:  () => userApiClient.getStats(),
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Fetch all roles (untuk dropdown assign role).
 */
export function useUserRoles() {
  return useQuery({
    queryKey: queryKeys.users.roles(),
    queryFn:  () => userApiClient.getRoles(),
    staleTime: 1000 * 60 * 10, // roles jarang berubah
  });
}
