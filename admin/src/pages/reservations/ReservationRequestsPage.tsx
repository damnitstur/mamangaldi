import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { reservationApiClient, ReservationRequest } from '@/api/ReservationApiClient';
import { useAuth } from '@/context/AuthContext';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { useTitles } from '@/hooks/useTitles';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Loader2, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';

// ─── Helpers ────────────────────────────────────────────────

const formatDate = (date: string | undefined) => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatCurrency = (val: number | undefined | null) => {
  if (!val) return '-';
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
};

const getStatusVariant = (status: string) => {
  if (['submitted', 'reviewing'].includes(status)) return 'secondary' as const;
  if (status === 'approved') return 'default' as const;
  if (['rejected', 'expired', 'conflict'].includes(status)) return 'destructive' as const;
  return 'outline' as const;
};

// ─── Component ──────────────────────────────────────────────

export default function ReservationRequestsPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const titles = useTitles();
  const t = titles.pages.bookings.reservationRequests;

  const [page, setPage] = useState(1);

  const { data, isLoading, error: queryError } = useQuery({
    queryKey: ['reservationRequests', page],
    queryFn: () => reservationApiClient.listReservationRequests(page, 20),
    enabled: !authLoading && !!user,
  });

  const requests = data?.items || [];
  const totalPages = data?.pagination?.last_page || 1;

  const error = queryError
    ? ((queryError as any).response?.data?.message || queryError.message || t.error)
    : '';

  return (
    <AdminLayout title={t.pageTitle}>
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
              <TableHead className="text-right">{t.table.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : requests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                  {t.empty}
                </TableCell>
              </TableRow>
            ) : (
              requests.map((req) => (
                <TableRow
                  key={req.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => navigate(`/admin/reservation-requests/${req.id}`)}
                >
                  <TableCell className="font-mono text-xs">{req.booking_code?.slice(0, 12)}...</TableCell>
                  <TableCell>
                    <div className="font-medium">{req.guest_name}</div>
                    <div className="text-xs text-muted-foreground">{req.guest_email}</div>
                  </TableCell>
                  <TableCell>{req.property?.name || '-'}</TableCell>
                  <TableCell>{formatDate(req.checkin_date)}</TableCell>
                  <TableCell>{formatDate(req.checkout_date)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(req.total_price)}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(req.status)}>{req.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/admin/reservation-requests/${req.id}`); }}>
                      <ExternalLink className="w-4 h-4 mr-1" /> Review
                    </Button>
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
          <span className="text-sm text-muted-foreground">{t.pagination.page} {page} {t.pagination.of} {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </AdminLayout>
  );
}
