import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/queryKeys';
import { invoiceApiClient } from '@/api/InvoiceApiClient';

// ─── Update invoice ───────────────────────────────────────────────────────────

export function useUpdateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      invoiceApiClient.updateInvoice(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.invoices.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.invoices.lists() });
      toast.success('Invoice berhasil diperbarui.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal memperbarui invoice.');
    },
  });
}

// ─── Delete invoice ───────────────────────────────────────────────────────────

export function useDeleteInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => invoiceApiClient.deleteInvoice(id),
    onSuccess: (_, id) => {
      qc.removeQueries({ queryKey: queryKeys.invoices.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.invoices.lists() });
      toast.success('Invoice berhasil dihapus.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal menghapus invoice.');
    },
  });
}

// ─── Send invoice email ───────────────────────────────────────────────────────

export function useSendInvoiceEmail() {
  return useMutation({
    mutationFn: ({ id, params }: { id: number; params?: any }) =>
      invoiceApiClient.sendInvoiceEmail(id, params),
    onSuccess: () => {
      toast.success('Invoice berhasil dikirim via email.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal mengirim email invoice.');
    },
  });
}

// ─── Regenerate pricing ───────────────────────────────────────────────────────

export function useRegeneratePricing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, checkin, checkout }: { id: number; checkin?: string; checkout?: string }) =>
      invoiceApiClient.regeneratePricing(id, checkin, checkout),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.invoices.detail(id) });
      toast.success('Pricing berhasil dihitung ulang.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal menghitung ulang pricing.');
    },
  });
}
