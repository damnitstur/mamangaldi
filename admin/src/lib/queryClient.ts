import { QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,       // 2 menit — data dianggap fresh
      gcTime:    1000 * 60 * 10,       // 10 menit — cache dipertahankan di memory
      retry: 1,                         // 1x retry, bukan default 3x
      refetchOnWindowFocus: false,      // jangan refetch saat switch tab
    },
    mutations: {
      onError: (err: any) => {
        // Global fallback — hanya tampil jika mutation tidak punya onError sendiri
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          'Terjadi kesalahan, coba lagi.';
        toast.error(msg);
      },
    },
  },
});
