import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Share2,
  Search,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  AlertCircle,
  ArrowRight,
  Code2,
} from 'lucide-react';
import { villaApiClient, Villa } from '@/api/VillaApiClient';
import { otaSyncApiClient, VillaOtaData } from '@/api/OtaSyncApiClient';
import { toast } from 'sonner';

export default function OtaSyncListPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [villas, setVillas] = useState<Villa[]>([]);
  const [search, setSearch] = useState('');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [otaDataMap, setOtaDataMap] = useState<Record<number, VillaOtaData>>({});

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  const fetchVillasAndOta = async () => {
    try {
      setLoading(true);
      const res = await villaApiClient.getVillas(1, 100);
      const villaList: Villa[] = Array.isArray(res.data)
        ? res.data
        : (res.data as any)?.items || [];
      setVillas(villaList);

      // Load OTA summary for each villa concurrently
      const promises = villaList.map(async (v) => {
        try {
          const otaRes = await otaSyncApiClient.getVillaOta(v.id);
          return { id: v.id, data: otaRes.data };
        } catch {
          return { id: v.id, data: null };
        }
      });

      const resolved = await Promise.all(promises);
      const mapping: Record<number, VillaOtaData> = {};
      resolved.forEach((item) => {
        if (item.data) mapping[item.id] = item.data;
      });
      setOtaDataMap(mapping);
    } catch (err: any) {
      toast.error('Gagal memuat data villa: ' + (err.message || 'Error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchVillasAndOta();
    }
  }, [authLoading, user]);

  const handleCopyIcal = (e: React.MouseEvent, slug: string) => {
    e.stopPropagation();
    const url = `${window.location.origin}/api/v1/calendar/ical/${slug}.ics`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    toast.success('Link iCal Mamang Aldi disalin ke clipboard');
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const filteredVillas = villas.filter((v) =>
    v.nama_villa.toLowerCase().includes(search.toLowerCase()) ||
    v.slug.toLowerCase().includes(search.toLowerCase())
  );

  const getChannelBadge = (channel: string) => {
    switch (channel.toLowerCase()) {
      case 'airbnb':
        return <Badge key={channel} className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-200">Airbnb</Badge>;
      case 'booking':
        return <Badge key={channel} className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-200">Booking.com</Badge>;
      case 'agoda':
        return <Badge key={channel} className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200">Agoda</Badge>;
      case 'traveloka':
        return <Badge key={channel} className="bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-200">Traveloka</Badge>;
      default:
        return <Badge key={channel} variant="secondary">{channel.toUpperCase()}</Badge>;
    }
  };

  return (
    <AdminLayout title="Sinkron OTA">
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Share2 className="h-6 w-6 text-primary" />
              Sinkronisasi OTA & Channel Manager
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Kelola kalender multi-channel (Airbnb, Booking.com, Agoda) via iCal & developer sandbox API.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchVillasAndOta}
              disabled={loading}
              className="gap-1.5"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh Data
            </Button>
          </div>
        </div>

        {/* Informational Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-card to-muted/30 border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-emerald-500" />
                  1. Link iCal Mamang Aldi (Export)
                </CardTitle>
                <Badge variant="outline" className="text-xs">Outbound</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Feed RFC 5545 .ics resmi Mamang Aldi. Tempelkan ke Airbnb / OTA untuk memblokir tanggal secara otomatis saat ada booking internal.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-card to-muted/30 border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Layers className="h-4 w-4 text-primary" />
                  2. Tarik Kalender OTA (Import)
                </CardTitle>
                <Badge variant="outline" className="text-xs">Inbound</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tarik ketersediaan dari feed iCal Airbnb/Booking.com. Mamang Aldi mengamankan tanggal dan mendeteksi potensi bentrok (overbooking).
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-card to-muted/30 border-border">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-amber-500" />
                  3. Via API (Developer Sandbox)
                </CardTitle>
                <Badge variant="secondary" className="text-xs bg-amber-500/10 text-amber-600 dark:text-amber-400">Testing</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tahap pengujian simulasi koneksi 2-Way API & Webhook sebelum pendaftaran akun partner / broker resmi OTA selesai.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari nama villa atau slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-card"
            />
          </div>
          <div className="text-xs text-muted-foreground">
            Menampilkan <span className="font-semibold text-foreground">{filteredVillas.length}</span> properti
          </div>
        </div>

        {/* Table of Villas */}
        <Card className="border-border shadow-xs overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[280px]">Nama Villa</TableHead>
                <TableHead>Channel Terhubung</TableHead>
                <TableHead>Feed iCal Mamang Aldi</TableHead>
                <TableHead>Link Listing OTA</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Memuat daftar villa dan status koneksi OTA...
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredVillas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    Tidak ada villa yang cocok dengan pencarian.
                  </TableCell>
                </TableRow>
              ) : (
                filteredVillas.map((villa) => {
                  const otaData = otaDataMap[villa.id];
                  const channels = otaData?.channels || [];
                  const activeChannels = channels.filter((c) => c.sync_enabled);
                  const icalUrl = `${window.location.origin}/api/v1/calendar/ical/${villa.slug}.ics`;
                  const airbnbUrl = otaData?.airbnb_link || channels.find((c) => c.channel === 'airbnb')?.listing_url;

                  return (
                    <TableRow
                      key={villa.id}
                      className="cursor-pointer hover:bg-muted/40 transition-colors"
                      onClick={() => navigate(`/ota-sync/${villa.id}`)}
                    >
                      {/* Villa Name & Info */}
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground text-sm flex items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            {villa.nama_villa}
                          </span>
                          <span className="text-xs text-muted-foreground font-mono">
                            /{villa.slug}
                          </span>
                        </div>
                      </TableCell>

                      {/* Connected Channels */}
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        {activeChannels.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {activeChannels.map((ch) => getChannelBadge(ch.channel))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">
                            Belum ada channel terhubung
                          </span>
                        )}
                      </TableCell>

                      {/* Mamang Aldi iCal Link */}
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5 max-w-[240px]">
                          <span className="text-xs font-mono text-muted-foreground truncate" title={icalUrl}>
                            {villa.slug}.ics
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground shrink-0"
                            onClick={(e) => handleCopyIcal(e, villa.slug)}
                            title="Salin Link Feed iCal"
                          >
                            {copiedSlug === villa.slug ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                      </TableCell>

                      {/* Listing URL */}
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        {airbnbUrl ? (
                          <a
                            href={airbnbUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline flex items-center gap-1 max-w-[200px] truncate"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            {airbnbUrl.replace(/^https?:\/\//, '')}
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="gap-1.5 font-medium"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/ota-sync/${villa.id}`);
                          }}
                        >
                          Kelola OTA
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </AdminLayout>
  );
}
