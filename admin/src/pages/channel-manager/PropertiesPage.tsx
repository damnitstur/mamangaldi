import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
import { Loader2, Search, Radio, TrendingUp, Link2 } from 'lucide-react';
import { OtaApiClient, Property } from '@/api/OtaApiClient';
import { formatRupiah } from '@/utils/formatters';

const ota = new OtaApiClient();

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  published: 'default',
  draft:     'secondary',
  archived:  'outline',
  suspended: 'destructive',
};

const syncDot: Record<string, string> = {
  healthy:      'text-green-500',
  warning:      'text-yellow-500',
  failed:       'text-red-500',
  disconnected: 'text-muted-foreground',
};

export default function PropertiesPage() {
  const navigate = useNavigate();

  const [properties, setProperties] = useState<Property[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [status, setStatus]         = useState('');
  const [page, setPage]             = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const res = await ota.getProperties({
        search:   search || undefined,
        status:   status || undefined,
        per_page: 20,
        page,
      });
      setProperties(res.data ?? []);
      setPagination(res.pagination ?? null);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [search, status, page]);

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout title="Channel Manager — Properties" contentClassName="flex flex-col gap-4 p-0 md:p-0">

        <h1 className="text-2xl font-bold tracking-tight">Properties</h1>
        <p className="text-sm text-muted-foreground -mt-3">
          OTA-connected properties. Rate calendar &amp; channel connections managed per property.
        </p>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search property..."
              className="pl-8"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <Select value={status} onValueChange={v => { setStatus(v === 'all' ? '' : v); setPage(1); }}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="All status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Property</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Guests</TableHead>
                <TableHead>Weekday</TableHead>
                <TableHead>Fri</TableHead>
                <TableHead>Weekend</TableHead>
                <TableHead>Channels</TableHead>
                <TableHead className="w-[140px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                  </TableCell>
                </TableRow>
              ) : properties.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                    No properties found.
                  </TableCell>
                </TableRow>
              ) : (
                properties.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      <div>{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.slug}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[p.status] ?? 'outline'}>{p.status}</Badge>
                    </TableCell>
                    <TableCell>{p.max_guests}</TableCell>
                    <TableCell>
                      {p.base_price ? formatRupiah(p.base_price.price_weekday) : '—'}
                    </TableCell>
                    <TableCell>
                      {p.base_price ? formatRupiah(p.base_price.price_friday) : '—'}
                    </TableCell>
                    <TableCell>
                      {p.base_price ? formatRupiah(p.base_price.price_weekend) : '—'}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {p.channel_connections?.map(cc => (
                          <span key={cc.channel_id} className="flex items-center gap-1 text-xs">
                            <span className={`text-[10px] ${syncDot[cc.sync_status] ?? syncDot.disconnected}`}>●</span>
                            <span className="text-muted-foreground">{cc.channel}</span>
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/ota/properties/${p.id}/pricing`)}
                        >
                          <TrendingUp className="h-4 w-4 mr-1" />
                          Rates
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/ota/properties/${p.id}/channels`)}
                        >
                          <Radio className="h-4 w-4 mr-1" />
                          Channels
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {pagination && (
          <div className="flex items-center justify-end space-x-2 py-2">
            <div className="flex-1 text-sm text-muted-foreground">
              Page {pagination.current_page} of {pagination.last_page} &nbsp;·&nbsp; {pagination.total} properties
            </div>
            <div className="space-x-2">
              <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                Previous
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page === pagination.last_page}>
                Next
              </Button>
            </div>
          </div>
        )}

      </AdminLayout>
    </ProtectedPage>
  );
}
