import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import dashboardApiClient from '@/api/DashboardApiClient';

/**
 * Fetch semua dashboard stats.
 * staleTime 5 menit — data aggregate tidak perlu terlalu fresh.
 */
export function useDashboard(fromDate?: string, toDate?: string) {
  return useQuery({
    queryKey: queryKeys.dashboard.stats(fromDate, toDate),
    queryFn:  () => dashboardApiClient.getDashboardData(fromDate, toDate),
    staleTime: 1000 * 60 * 5,
  });
}
