import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { Loader2, Search, CalendarCheck, RefreshCcw, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { OtaApiClient } from '@/api/OtaApiClient';
import { formatRupiah } from '@/utils/formatters';
import titles from '@/config/titles.json';

const ota = new OtaApiClient();
const t = titles.channelManager.availability;

export default function OtaAvailabilityPage() {
  const navigate = useNavigate();
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await ota.getProperties({ search: search || undefined, per_page: 50 });
      setProperties(res.data ?? []);
    } catch (e: any) {
      setError(e?.response?.data?.message || t.errorLoading);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() + i);
    const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { val, label: d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) };
  });

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout
        title={t.pageTitle}
        rightContent={
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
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
                onKeyDown={e => e.key === 'Enter' && load()}
              />
            </div>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map(m => (
                  <SelectItem key={m.val} value={m.val}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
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
                <CalendarCheck className="h-4 w-4" />
                {t.cardTitle}
              </CardTitle>
              <CardDescription>
                {t.cardDescription}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.headers.property}</TableHead>
                    <TableHead>{t.headers.status}</TableHead>
                    <TableHead>{t.headers.priceWeekday}</TableHead>
                    <TableHead>{t.headers.priceWeekend}</TableHead>
                    <TableHead>{t.headers.activeChannels}</TableHead>
                    <TableHead className="text-right">{t.headers.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10">
                        <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
                      </TableCell>
                    </TableRow>
                  ) : properties.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                        {t.emptyState}
                      </TableCell>
                    </TableRow>
                  ) : (
                    properties.map(p => (
                      <TableRow key={p.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/ota/properties/${p.id}/calendar`)}>
                        <TableCell>
                          <div className="font-medium">{p.name}</div>
                          <div className="text-xs text-muted-foreground">{p.slug}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={p.status === 'published' ? 'default' : 'secondary'}>
                            {p.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{p.base_price ? formatRupiah(p.base_price.price_weekday) : '—'}</TableCell>
                        <TableCell>{p.base_price ? formatRupiah(p.base_price.price_weekend) : '—'}</TableCell>
                        <TableCell>
                          {p.channel_connections?.filter((c: any) => c.sync_enabled).length ?? 0} channel
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={e => { e.stopPropagation(); navigate(`/ota/properties/${p.id}/calendar`); }}
                          >
                            {titles.general.viewCalendar}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
