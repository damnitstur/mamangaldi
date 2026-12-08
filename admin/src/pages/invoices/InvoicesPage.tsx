import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { invoiceApiClient, Invoice } from '@/api/InvoiceApiClient';
import { useAuth } from '@/context/AuthContext';
import { ProtectedPage } from '@/components/ProtectedPage';
import InvoiceTable from '@/components/Invoice/InvoiceTable';
import titles from '@/config/titles.json';

// Client-side filtering utilities
const filterInvoices = (
  invoices: Invoice[],
  status: string,
  searchValue: string,
  searchType: string = 'invoice_no',
  sortBy: string = 'created_at',
  sortOrder: 'asc' | 'desc' = 'desc'
): Invoice[] => {
  let filtered = [...invoices];

  // Filter by status
  if (status) {
    filtered = filtered.filter((inv) => inv.status === status);
  }

  // Search by selected type
  if (searchValue) {
    const query = searchValue.toLowerCase();
    filtered = filtered.filter((inv) => {
      switch (searchType) {
        case 'invoice_no':
          return inv.invoice_no?.toLowerCase().includes(query);
        case 'customer_name':
          return inv.customer_name?.toLowerCase().includes(query);
        case 'villa_name':
          return inv.villa_name?.toLowerCase().includes(query);
        case 'booking_code':
          return inv.booking_code?.toLowerCase().includes(query);
        default:
          return false;
      }
    });
  }

  // Sort
  filtered.sort((a, b) => {
    let aVal: any = a[sortBy as keyof Invoice];
    let bVal: any = b[sortBy as keyof Invoice];

    if (typeof aVal === 'string') aVal = aVal.toLowerCase();
    if (typeof bVal === 'string') bVal = bVal.toLowerCase();

    const comparison = aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
    return sortOrder === 'desc' ? -comparison : comparison;
  });

  return filtered;
};

const paginateInvoices = (
  invoices: Invoice[],
  page: number,
  perPage: number
): { items: Invoice[]; totalPages: number } => {
  const totalPages = Math.ceil(invoices.length / perPage);
  const start = (page - 1) * perPage;
  const items = invoices.slice(start, start + perPage);
  return { items, totalPages };
};

const EMPTY_INVOICES: Invoice[] = [];

export default function InvoicesPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  // Display data (after filtering/sorting)
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  // UI State
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [page, setPage] = useState(1);
  const [perPage] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchType, setSearchType] = useState<
    'invoice_no' | 'customer_name' | 'villa_name' | 'booking_code'
  >('invoice_no');
  const [searchValue, setSearchValue] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  // Load all invoices via TanStack Query
  const { data, isLoading, error: queryError } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => invoiceApiClient.getInvoices(1, 20),
    enabled: !authLoading && !!user,
  });

  const allInvoices = data?.items || EMPTY_INVOICES;

  // Update query errors
  useEffect(() => {
    if (queryError) {
      const errMsg = (queryError as any).response?.data?.message || queryError.message || 'Unknown error';
      console.error('[Invoices] Error:', errMsg);
      setError(`Failed to load invoices: ${errMsg}`);
    }
  }, [queryError]);

  // Apply filters/search/sort when dependencies change
  useEffect(() => {
    applyFiltersAndSort();
  }, [allInvoices, filterStatus, searchValue, sortBy, sortOrder, page, searchType]);

  const applyFiltersAndSort = () => {
    const filtered = filterInvoices(
      allInvoices,
      filterStatus,
      searchValue,
      searchType,
      sortBy,
      sortOrder
    );

    const { items, totalPages: newTotalPages } = paginateInvoices(filtered, page, perPage);

    setInvoices(items);
    setTotalPages(newTotalPages);
  };

  const handleOpenDetail = (invoice: Invoice) => {
    navigate(`/admin/invoice/${invoice.id}/preview`);
  };

  // Delete mutations
  const deleteMutation = useMutation({
    mutationFn: (id: number) => invoiceApiClient.deleteInvoice(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      setSuccess(titles.pages.invoices.form.messages.deleteSuccess);
      setTimeout(() => setSuccess(''), 3000);
    },
    onError: (err: any) => {
      const errMsg = err.response?.data?.message || err.message;
      console.error('[Invoices] Error deleting:', errMsg);
      setError(`${titles.pages.invoices.form.messages.errorDelete}${errMsg}`);
    }
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: number[]) => Promise.all(ids.map((id) => invoiceApiClient.deleteInvoice(id))),
    onSuccess: (data, ids) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      setSuccess(`${titles.pages.invoices.form.messages.deleteSuccess} (${ids.length} items)`);
      setTimeout(() => setSuccess(''), 3000);
    },
    onError: (err: any) => {
      const errMsg = err.response?.data?.message || err.message;
      console.error('[Invoices] Error bulk deleting:', errMsg);
      setError(`${titles.pages.invoices.form.messages.errorDelete}${errMsg}`);
    }
  });

  const handleDelete = async (invoiceId: number) => {
    if (!window.confirm(titles.pages.invoices.form.messages.deleteConfirm)) return;
    setError('');
    deleteMutation.mutate(invoiceId);
  };

  const handleBulkDelete = async (ids: number[]) => {
    setError('');
    bulkDeleteMutation.mutate(ids);
  };

  const loading = isLoading || deleteMutation.isPending || bulkDeleteMutation.isPending;

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Invoice']}>
      <AdminLayout
        title={titles.pages.invoices.pageTitle}
        contentClassName="flex flex-col gap-4 p-0 md:p-0"
      >
        {/* Title Section */}
        <div className="flex sr-only items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">{titles.pages.invoices.heading}</h1>
            <p className="text-muted-foreground">{titles.pages.invoices.subheading}</p>
          </div>
        </div>

        {/* Messages */}
        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-50 border  border-green-300 text-green-700 px-4 py-3 rounded-lg text-sm">
            {success}
          </div>
        )}

        {/* Filters */}
        <div className="bg-card border mt-6 border-border rounded-lg p-3 space-y-3">
          <div className="flex items-center gap-2">
            {/* Search Type Selector */}
            <div className="w-40">
              <Select
                value={searchType}
                onValueChange={(value: any) => {
                  setSearchType(value);
                  setSearchValue('');
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel className="sr-only">Search Type</SelectLabel>
                    <SelectItem value="invoice_no">Nomor Invoice</SelectItem>
                    <SelectItem value="customer_name">Nama Pelanggan</SelectItem>
                    <SelectItem value="villa_name">Nama Villa</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            {/* Search Input */}
            <div className="flex-1">
              <Label className="sr-only">Query</Label>
              <Input
                placeholder={`Masukkan ${searchType === 'invoice_no' ? 'nomor invoice' : searchType === 'customer_name' ? 'nama pelanggan' : 'nama villa'}`}
                value={searchValue}
                onChange={(e) => {
                  setSearchValue(e.target.value);
                  setPage(1);
                }}
                type="text"
              />
            </div>

            {/* Status Filter */}
            <div className="w-40">
              <Select
                value={filterStatus || 'all'}
                onValueChange={(value) => {
                  setFilterStatus(value === 'all' ? '' : value);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Semua Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel className="sr-only">Status</SelectLabel>
                    <SelectItem value="all">Semua Status</SelectItem>
                    <SelectItem value="unpaid">Belum Dibayar</SelectItem>
                    <SelectItem value="partial">Sebagian Dibayar</SelectItem>
                    <SelectItem value="paid">Lunas</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            {/* Clear Filters Button */}
            {(searchValue || filterStatus) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchType('invoice_no');
                  setSearchValue('');
                  setFilterStatus('');
                  setPage(1);
                }}
              >
                Clear All
              </Button>
            )}
          </div>
        </div>
        {/* Table */}
        <InvoiceTable
          invoices={invoices}
          loading={loading}
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          onRowClick={handleOpenDetail}
          onBulkDelete={handleBulkDelete}
        />
      </AdminLayout>
    </ProtectedPage>
  );
}
