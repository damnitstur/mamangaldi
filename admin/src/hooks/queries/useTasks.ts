import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { taskApiClient, MyTaskResponse } from '@/api/TaskApiClient';

export function useMyTask(enabled: boolean = true) {
  return useQuery<MyTaskResponse>({
    queryKey: queryKeys.tasks.myTask(),
    queryFn: () => taskApiClient.getMyTask(),
    enabled,
    staleTime: 1000 * 60 * 5, // 5 menit
    refetchOnWindowFocus: false,
  });
}
