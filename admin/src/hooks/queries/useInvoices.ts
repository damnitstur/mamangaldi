import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { invoiceApiClient } from '@/api/InvoiceApiClient';

/**
 * Fetch paginated invoice list.
 */
export function useInvoices(page = 1, perPage = 20) {
  return useQuery({
    queryKey: queryKeys.invoices.list(page, perPage),
    queryFn:  () => invoiceApiClient.getInvoices(page, perPage),
  });
}

/**
 * Fetch single invoice.
 */
export function useInvoice(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.invoices.detail(id!),
    queryFn:  () => invoiceApiClient.getInvoice(id!),
    enabled:  !!id,
  });
}

/**
 * Fetch invoice stats.
 */
export function useInvoiceStats(fromDate?: string, toDate?: string) {
  return useQuery({
    queryKey: queryKeys.invoices.stats(fromDate, toDate),
    queryFn:  () => invoiceApiClient.getInvoiceStats(fromDate, toDate),
    staleTime: 1000 * 60 * 5,
  });
}
