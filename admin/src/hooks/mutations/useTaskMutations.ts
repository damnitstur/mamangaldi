import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import {
  taskApiClient,
  SaveDraftPayload,
  SubmitVillaPayload,
  MyTaskResponse,
} from '@/api/TaskApiClient';
import { toast } from 'sonner';

export function useSaveDraftMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: SaveDraftPayload) => taskApiClient.saveDraft(payload),
    onSuccess: (_, variables) => {
      // Jaga cache my-task tetap segar: simpan & keluar lalu balik lagi harus
      // membaca draft terbaru, bukan cache basi (staleTime 5 menit).
      // Draft HANYA menimpa user_tasks.draftAnswers — tidak menyentuh tabel properti live.
      // Sengaja setQueryData (bukan invalidate) agar form yang sedang diisi tidak ke-reset.
      qc.setQueryData<MyTaskResponse | undefined>(queryKeys.tasks.myTask(), (old) => {
        if (!old?.task) return old;
        return {
          ...old,
          task: {
            ...old.task,
            currentPropertyIndex: variables.currentPropertyIndex,
            currentStep: variables.currentStep,
            draftAnswers: variables.draftAnswers,
          },
        };
      });
    },
    onError: (err: any) => {
      console.error('Auto-save draft failed:', err);
    },
  });
}

export function useSubmitVillaMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: SubmitVillaPayload) => taskApiClient.submitVilla(payload),
    onSuccess: (_, variables) => {
      // Invalidate query task dan villas agar sinkron
      qc.invalidateQueries({ queryKey: queryKeys.tasks.myTask() });
      qc.invalidateQueries({ queryKey: queryKeys.villas.all() });
      if (variables.propertyId) {
        qc.invalidateQueries({ queryKey: queryKeys.villas.detail(variables.propertyId) });
      }
    },
  });
}

export function useCompleteTaskMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (taskId: number) => taskApiClient.completeTask(taskId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.tasks.all() });
      qc.invalidateQueries({ queryKey: queryKeys.villas.all() });
    },
    onError: (err: any) => {
      toast.error('Gagal menyelesaikan tugas: ' + (err?.message || 'Terjadi kesalahan'));
    },
  });
}
