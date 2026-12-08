import React, { useEffect, useState } from 'react';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Search, ShoppingBag, AlertCircle, RefreshCcw } from 'lucide-react';
import axios from 'axios';
import titles from '@/config/titles.json';

const API_BASE = import.meta.env.DEV ? '' : window.location.origin;

function getAuthHeader() {
  const token = localStorage.getItem('auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  confirmed:  'default',
  pending:    'secondary',
  cancelled:  'destructive',
  completed:  'outline',
};

const t = titles.channelManager.otaBookings;

export default function OtaBookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [search, setSearch]     = useState('');
  const [status, setStatus]     = useState('');
  const [page, setPage]         = useState(1);
  const [meta, setMeta]         = useState<any>(null);

  const load = async (p = page) => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, any> = { page: p, per_page: 20 };
      if (search) params.search = search;
      if (status) params.status = status;

      const res = await axios.get(`${API_BASE}/api/v1/admin/bookings`, {
        headers: { ...getAuthHeader(), Accept: 'application/json' },
        params,
      });
      setBookings(res.data?.data?.items ?? []);
      setMeta(res.data?.data?.pagination ?? null);
    } catch (e: any) {
      setError(e?.response?.data?.message || t.errorLoading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(1); }, []);

  const handleSearch = () => { setPage(1); load(1); };

  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Booking']}>
      <AdminLayout
        title={t.pageTitle}
        rightContent={
          <Button variant="outline" size="sm" onClick={() => load(1)} disabled={loading}>
            <RefreshCcw className="mr-2 h-4 w-4" />
            {titles.general.refresh}
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          {/* Filters */}
          <div className="flex gap-2 flex-wrap">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t.searchPlaceholder}
                className="pl-9"
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <Select value={status || 'all'} onValueChange={v => { setStatus(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder={titles.general.allStatuses} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{titles.general.allStatuses}</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleSearch} disabled={loading}>{titles.general.search}</Button>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Table */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ShoppingBag className="h-4 w-4" />
                {t.cardTitle}
              </CardTitle>
              <CardDescription>
                {meta ? `${titles.general.pagination.total} ${meta.total} booking` : t.cardDescription}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.headers.code}</TableHead>
                    <TableHead>{t.headers.guest}</TableHead>
                    <TableHead>{t.headers.villa}</TableHead>
                    <TableHead>{t.headers.checkin}</TableHead>
                    <TableHead>{t.headers.checkout}</TableHead>
                    <TableHead>{t.headers.status}</TableHead>
                    <TableHead>{t.headers.total}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-10">
                        <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ) : bookings.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                        {t.emptyState}
                      </TableCell>
                    </TableRow>
                  ) : (
                    bookings.map(b => (
                      <TableRow key={b.id}>
                        <TableCell className="font-mono text-xs">{b.booking_code ?? b.id}</TableCell>
                        <TableCell>
                          <div className="font-medium">{b.guest_name ?? b.customer?.name ?? '—'}</div>
                          <div className="text-xs text-muted-foreground">{b.guest_phone ?? b.customer?.phone ?? ''}</div>
                        </TableCell>
                        <TableCell>{b.villa?.name ?? b.listing?.name ?? '—'}</TableCell>
                        <TableCell className="text-sm">{formatDate(b.check_in ?? b.checkin_date)}</TableCell>
                        <TableCell className="text-sm">{formatDate(b.check_out ?? b.checkout_date)}</TableCell>
                        <TableCell>
                          <Badge variant={statusVariant[b.status] ?? 'outline'}>
                            {b.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          {b.total_price ? `Rp ${Number(b.total_price).toLocaleString('id-ID')}` : '—'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Pagination */}
          {meta && meta.last_page > 1 && (
            <div className="flex justify-between items-center text-sm text-muted-foreground">
              <span>{titles.general.pagination.page} {meta.current_page} {titles.general.pagination.of} {meta.last_page}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => { setPage(p => p - 1); load(page - 1); }}>
                  {titles.general.pagination.previous}
                </Button>
                <Button variant="outline" size="sm" disabled={page >= meta.last_page} onClick={() => { setPage(p => p + 1); load(page + 1); }}>
                  {titles.general.pagination.next}
                </Button>
              </div>
            </div>
          )}
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
