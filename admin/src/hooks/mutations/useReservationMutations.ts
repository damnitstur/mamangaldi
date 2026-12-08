import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/queryKeys';
import { reservationApiClient } from '@/api/ReservationApiClient';

// ─── Approve reservation ──────────────────────────────────────────────────────

export function useApproveReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => reservationApiClient.approveReservation(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.reservations.workspace(id) });
      qc.invalidateQueries({ queryKey: queryKeys.reservations.lists() });
      toast.success('Reservasi berhasil disetujui.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal menyetujui reservasi.');
    },
  });
}

// ─── Cancel reservation ───────────────────────────────────────────────────────

export function useCancelReservation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      reservationApiClient.cancelReservation(id, reason),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.reservations.workspace(id) });
      qc.invalidateQueries({ queryKey: queryKeys.reservations.lists() });
      toast.success('Reservasi berhasil dibatalkan.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal membatalkan reservasi.');
    },
  });
}

// ─── Approve / Reject request ─────────────────────────────────────────────────

export function useApproveRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (requestId: number) => reservationApiClient.approveRequest(requestId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.reservations.all() });
      toast.success('Request disetujui.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal menyetujui request.');
    },
  });
}

export function useRejectRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) =>
      reservationApiClient.rejectRequest(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.reservations.all() });
      toast.success('Request ditolak.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal menolak request.');
    },
  });
}

// ─── Create billing ───────────────────────────────────────────────────────────

export function useCreateBilling() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ reservationId, data }: { reservationId: number; data: any }) =>
      reservationApiClient.createBilling(reservationId, data),
    onSuccess: (_, { reservationId }) => {
      qc.invalidateQueries({ queryKey: queryKeys.reservations.workspace(reservationId) });
      toast.success('Invoice berhasil dibuat.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal membuat invoice.');
    },
  });
}
