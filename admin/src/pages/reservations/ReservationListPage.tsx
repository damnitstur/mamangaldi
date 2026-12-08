import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { reservationApiClient } from '@/api/ReservationApiClient';
import { Reservation } from '@/types/booking';
import { useAuth } from '@/context/AuthContext';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { useTitles } from '@/hooks/useTitles';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Loader2, Search, ChevronLeft, ChevronRight } from 'lucide-react';

// ─── Helpers ────────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

const formatDate = (date: string | Date | undefined) => {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatCurrency = (val: number | string | undefined) => {
  if (!val) return 'Rp 0';
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
};

const getStatusBadge = (status: string) => {
  const s = status?.toLowerCase();
  if (['approved', 'confirmed'].includes(s)) return 'default' as const;
  if (['pending', 'submitted', 'reviewing'].includes(s)) return 'secondary' as const;
  if (['cancelled', 'cancel', 'rejected', 'conflict', 'expired'].includes(s)) return 'destructive' as const;
  return 'outline' as const;
};

// ─── Component ──────────────────────────────────────────────

export default function ReservationListPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const titles = useTitles();
  const t = titles.pages.bookings.reservationList;
  const statusLabels = t.statusLabels as Record<string, string>;

  const [page, setPage] = useState(1);
  const [searchValue, setSearchValue] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('confirmed');

  const debouncedSearch = useDebounce(searchValue, 500);
  const debouncedStatus = useDebounce(filterStatus, 300);

  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [user, authLoading, navigate]);

  const { data, isLoading, error: queryError } = useQuery({
    queryKey: ['reservations', page, debouncedSearch, debouncedStatus],
    queryFn: async () => {
      const filters: Record<string, string | number> = {};
      if (debouncedSearch) filters['filter[guest_name]'] = debouncedSearch;
      if (debouncedStatus) filters['filter[status]'] = debouncedStatus;
      return reservationApiClient.listReservations(page, 20, filters);
    },
    enabled: !authLoading && !!user,
  });

  const reservations = data?.items || [];
  const totalPages = data?.pagination?.last_page || 1;

  const error = queryError
    ? ((queryError as any).response?.data?.message || queryError.message || t.error)
    : '';

  const getStatusLabel = (status: string): string => {
    return statusLabels[status] || status;
  };

  return (
    <AdminLayout title={t.pageTitle}>
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <InputGroup className="flex-1">
          <InputGroupAddon><Search className="w-4 h-4 text-muted-foreground" /></InputGroupAddon>
          <InputGroupInput
            placeholder={t.filters.searchPlaceholder}
            value={searchValue}
            onChange={(e) => { setSearchValue(e.target.value); setPage(1); }}
          />
        </InputGroup>
        <Select value={filterStatus} onValueChange={(v) => { setFilterStatus(v); setPage(1); }}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={t.filters.allStatus} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t.filters.allStatus}</SelectItem>
            <SelectItem value="pending">{t.filters.pending}</SelectItem>
            <SelectItem value="confirmed">{t.filters.confirmed}</SelectItem>
            <SelectItem value="checked_in">{t.filters.checkedIn}</SelectItem>
            <SelectItem value="checked_out">{t.filters.completed}</SelectItem>
            <SelectItem value="cancelled">{t.filters.cancelled}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded text-sm text-destructive">{error}</div>
      )}

      {/* Table */}
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.table.code}</TableHead>
              <TableHead>{t.table.guest}</TableHead>
              <TableHead>{t.table.property}</TableHead>
              <TableHead>{t.table.checkin}</TableHead>
              <TableHead>{t.table.checkout}</TableHead>
              <TableHead className="text-right">{t.table.total}</TableHead>
              <TableHead>{t.table.status}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : reservations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  {t.empty}
                </TableCell>
              </TableRow>
            ) : (
              reservations.map((r) => (
                <TableRow
                  key={r.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => navigate(`/admin/reservations/${r.id}`)}
                >
                  <TableCell className="font-mono text-xs">{r.booking_code}</TableCell>
                  <TableCell className="font-medium">{r.guest_name}</TableCell>
                  <TableCell>{r.property?.name || r.villa?.name || '-'}</TableCell>
                  <TableCell>{formatDate(r.checkin_date)}</TableCell>
                  <TableCell>{formatDate(r.checkout_date)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(r.total_amount || r.total_price)}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadge(r.status)}>
                      {getStatusLabel(r.status)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm text-muted-foreground">
            {t.pagination.page} {page} {t.pagination.of} {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </AdminLayout>
  );
}
