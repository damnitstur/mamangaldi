import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Calendar,
  Share2,
  Copy,
  Check,
  Download,
  Save,
  RefreshCw,
  Plus,
  Trash2,
  AlertTriangle,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { villaApiClient, Villa } from '@/api/VillaApiClient';
import {
  otaSyncApiClient,
  VillaOtaData,
  OtaChannel,
  OtaConflict,
  OtaSyncResult,
} from '@/api/OtaSyncApiClient';
import { toast } from 'sonner';

const OTA_PRESETS = [
  { channel: 'airbnb', channel_name: 'Airbnb', placeholderListing: 'https://airbnb.com/rooms/12345678', placeholderIcal: 'https://www.airbnb.com/calendar/ical/12345678.ics?s=...' },
  { channel: 'booking', channel_name: 'Booking.com', placeholderListing: 'https://booking.com/hotel/id/villa-elhafz.html', placeholderIcal: 'https://ical.booking.com/v1/export?t=...' },
  { channel: 'agoda', channel_name: 'Agoda', placeholderListing: 'https://agoda.com/villa-elhafz', placeholderIcal: 'https://www.agoda.com/api/cron/ical/v1/export/...' },
  { channel: 'traveloka', channel_name: 'Traveloka', placeholderListing: 'https://traveloka.com/hotel/villa-elhafz', placeholderIcal: '' },
  { channel: 'other', channel_name: 'Platform Lain', placeholderListing: 'https://...', placeholderIcal: 'https://.../calendar.ics' },
];

export default function OtaIcsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();

  const [villas, setVillas] = useState<Villa[]>([]);
  const [selectedVillaId, setSelectedVillaId] = useState<number | null>(null);
  const [loadingVillas, setLoadingVillas] = useState(true);
  const [loadingOta, setLoadingOta] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [otaData, setOtaData] = useState<VillaOtaData | null>(null);
  const [channels, setChannels] = useState<OtaChannel[]>([]);
  const [copiedIcal, setCopiedIcal] = useState(false);

  // Sync results & conflicts
  const [syncResults, setSyncResults] = useState<OtaSyncResult[] | null>(null);
  const [conflicts, setConflicts] = useState<OtaConflict[]>([]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  // 1. Load All Villas
  useEffect(() => {
    const fetchVillas = async () => {
      try {
        setLoadingVillas(true);
        const res = await villaApiClient.getVillas(1, 100);
        const list: Villa[] = Array.isArray(res.data) ? res.data : (res.data as any)?.items || [];
        setVillas(list);

        const paramId = searchParams.get('villa');
        if (paramId && list.some((v) => String(v.id) === paramId)) {
          setSelectedVillaId(Number(paramId));
        } else if (list.length > 0) {
          setSelectedVillaId(list[0].id);
        }
      } catch (err: any) {
        toast.error('Gagal memuat daftar villa: ' + err.message);
      } finally {
        setLoadingVillas(false);
      }
    };

    if (!authLoading && user) {
      fetchVillas();
    }
  }, [authLoading, user]);

  // 2. Load Selected Villa OTA Data
  const loadVillaOta = async (id: number) => {
    try {
      setLoadingOta(true);
      const res = await otaSyncApiClient.getVillaOta(id);
      setOtaData(res.data);
      setChannels(res.data.channels || []);
      setSyncResults(null);
    } catch (err: any) {
      toast.error('Gagal memuat data iCal villa: ' + (err.message || 'Error'));
    } finally {
      setLoadingOta(false);
    }
  };

  useEffect(() => {
    if (selectedVillaId) {
      loadVillaOta(selectedVillaId);
      setSearchParams({ villa: String(selectedVillaId) });
    }
  }, [selectedVillaId]);

  // Add Channel from Preset
  const handleAddChannel = (preset: typeof OTA_PRESETS[0]) => {
    const newChan: OtaChannel = {
      channel: preset.channel,
      channel_name: preset.channel_name,
      listing_url: '',
      ical_url: '',
      sync_enabled: true,
    };
    setChannels((prev) => [...prev, newChan]);
  };

  const handleUpdateChannel = (index: number, field: keyof OtaChannel, value: any) => {
    setChannels((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleRemoveChannel = (index: number) => {
    setChannels((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveChannels = async () => {
    if (!selectedVillaId) return;
    try {
      setSaving(true);
      await otaSyncApiClient.updateVillaOta(selectedVillaId, {
        channels,
      });
      toast.success('Pengaturan iCal berhasil disimpan');
      await loadVillaOta(selectedVillaId);
    } catch (err: any) {
      toast.error('Gagal menyimpan: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSyncNow = async () => {
    if (!selectedVillaId) return;
    try {
      setSyncing(true);
      await otaSyncApiClient.updateVillaOta(selectedVillaId, {
        channels,
      });
      const res = await otaSyncApiClient.syncVillaOta(selectedVillaId);
      setSyncResults(res.results || []);
      setConflicts(res.conflicts || []);
      toast.success(res.message || 'Sinkronisasi iCal OTA berhasil');
      await loadVillaOta(selectedVillaId);
    } catch (err: any) {
      toast.error('Gagal sinkronisasi iCal: ' + err.message);
    } finally {
      setSyncing(false);
    }
  };

  const elhafzIcalUrl = otaData?.slug
    ? `${window.location.origin}/api/v1/calendar/ical/${otaData.slug}.ics`
    : '';

  return (
    <AdminLayout
      title="OTA via ICS"

    >
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleSyncNow}
          disabled={syncing || !selectedVillaId}
          className="gap-1.5 text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Sinkronisasi...' : 'Sync iCal Sekarang'}
        </Button>
        <Button
          size="sm"
          onClick={handleSaveChannels}
          disabled={saving || !selectedVillaId}
          className="gap-1.5 text-xs bg-primary"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </Button>
      </div>

      <div className="space-y-6 max-w-7xl mx-auto w-full">
        {/* ── PILIH VILLA SELECTOR TABS ─────────────────────────────────────── */}
        <div className="flex flex-col gap-4">
          <div className="flex lg:flex-wrap gap-1.5 overflow-x-auto no-scrollbar">
            {villas.map((v) => (
              <Button
                key={v.id}
                variant={selectedVillaId === v.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedVillaId(v.id)}
                className={`text-xs h-8 px-3 ${selectedVillaId === v.id
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
                  }`}
              >
                {v.nama_villa}
              </Button>
            ))}
          </div>
        </div>

        {selectedVillaId && otaData && (
          <div className="space-y-6">
            {/* ── CARD 1: EXPORT ICAL MAMANG ALDI KE OTA ───────────────────── */}
            <Card className="border-border shadow-xs bg-gradient-to-b from-card to-muted/20">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <Share2 className="h-5 w-5 text-emerald-500" />
                      Url Ics
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Salin URL iCal ini lalu tempelkan pada dashboard kalender OTA (aribnb, tiket, ect) {otaData.property_name}.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-foreground">
                    URL Feed iCalendar (ICS) Resmi Villa:
                  </Label>
                  <div className="flex flex-wrap lg:flex-nowrap gap-2">
                    <Input
                      readOnly
                      value={elhafzIcalUrl}
                      className="font-mono text-xs bg-muted/50 border-input select-all"
                    />
                    <Button
                      size="sm"
                      onClick={() => {
                        if (elhafzIcalUrl) {
                          navigator.clipboard.writeText(elhafzIcalUrl);
                          setCopiedIcal(true);
                          toast.success('URL iCal berhasil disalin');
                          setTimeout(() => setCopiedIcal(false), 2000);
                        }
                      }}
                      className="gap-1.5 shrink-0"
                    >
                      {copiedIcal ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                      {copiedIcal ? 'Tersalin' : 'Salin URL'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(elhafzIcalUrl, '_blank')}
                      className="gap-1.5 shrink-0"
                      title="Download/Pratinjau ICS"
                    >
                      <Download className="h-4 w-4" />
                      Unduh
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border shadow-xs min-w-0 relative">
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="space-y-1">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-primary" />
                      Impor Channel via ics
                    </CardTitle>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {OTA_PRESETS.map((p) => (
                      <Button
                        key={p.channel}
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddChannel(p)}
                        className="text-xs h-7 gap-1"
                      >
                        <Plus className="h-3 w-3" />
                        {p.channel_name}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {channels.length === 0 ? (
                  <div className="text-center py-8 border border-dashed rounded-lg bg-muted/10 space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">
                      Belum ada data {otaData.property_name}.
                    </p>
                  </div>
                ) : (
                  <div className="border rounded-lg overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40 text-xs">
                          <TableHead className="w-[120px]">Platform</TableHead>
                          <TableHead className="w-[140px]">Nama Label</TableHead>
                          <TableHead>URL Ekspor iCal dari Platform OTA</TableHead>
                          <TableHead className="w-[170px]">Sync Terakhir</TableHead>
                          <TableHead className="w-[90px] text-center">Status</TableHead>
                          <TableHead className="w-[60px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {channels.map((chan, idx) => (
                          <TableRow key={idx} className="text-xs">
                            <TableCell className="font-medium capitalize">
                              <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-primary/80" />
                                {chan.channel}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Input
                                value={chan.channel_name}
                                onChange={(e) => handleUpdateChannel(idx, 'channel_name', e.target.value)}
                                className="h-8 text-xs"
                                placeholder="Contoh: Airbnb Kamar 1"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                value={chan.ical_url || ''}
                                onChange={(e) => handleUpdateChannel(idx, 'ical_url', e.target.value)}
                                className="h-8 text-xs font-mono"
                                placeholder="https://www.airbnb.com/calendar/ical/..."
                              />
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <Badge
                                  variant="outline"
                                  className={
                                    chan.sync_status === 'healthy'
                                      ? 'text-emerald-600 border-emerald-500/30 bg-emerald-500/10'
                                      : chan.sync_status === 'failed'
                                        ? 'text-destructive border-destructive/30 bg-destructive/10'
                                        : 'text-muted-foreground'
                                  }
                                >
                                  {chan.sync_status === 'healthy' ? 'Sehat' : chan.sync_status === 'failed' ? 'Gagal' : 'Belum sync'}
                                </Badge>
                                <p className="text-[11px] text-muted-foreground leading-tight">
                                  {chan.last_synced_at
                                    ? `Sync: ${new Date(chan.last_synced_at).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`
                                    : 'Belum pernah sync'}
                                </p>
                                {chan.api_config?.ota_last_feed_stamp && (
                                  <p className="text-[11px] text-muted-foreground leading-tight">
                                    Feed OTA per: {new Date(chan.api_config.ota_last_feed_stamp).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                )}
                                {chan.last_sync_error && (
                                  <p className="text-[11px] text-destructive leading-tight" title={chan.last_sync_error}>
                                    {chan.last_sync_error.slice(0, 60)}
                                  </p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              <Switch
                                checked={chan.sync_enabled}
                                onCheckedChange={(val) => handleUpdateChannel(idx, 'sync_enabled', val)}
                              />
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRemoveChannel(idx)}
                                className="h-7 w-7 text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {/* Status Terakhir Sinkronisasi & Konflik */}
                {syncResults && (
                  <div className=" bg-card p-3 space-y-2">
                    <h5 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      Hasil Sinkronisasi Terakhir:
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      {syncResults.map((r, i) => (
                        <div key={i} className="p-2 rounded bg-muted/40 border border-border/50">
                          <p className="font-semibold text-foreground">{r.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            Status: {r.status === 'success' ? 'Sukses' : r.status === 'skipped' ? 'Dilewati' : 'Gagal'}
                            {' • '}Event: {r.events_found || 0}
                            {r.status === 'success' && (
                              r.changed ? ` • Diimpor: ${r.dates_imported || 0} tgl` : ' • Tidak ada perubahan'
                            )}
                          </p>
                          {r.feed_stamp && (
                            <p className="text-[11px] text-muted-foreground">
                              Feed OTA per: {new Date(r.feed_stamp).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {conflicts.length > 0 && (
                  <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                      <h5 className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        Peringatan Konflik Ketersediaan ({conflicts.length}):
                      </h5>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Ditemukan tanggal yang tumpang tindih antara pemesanan website dan platform OTA:
                    </p>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {conflicts.map((c, i) => (
                        <div key={i} className="text-xs bg-background p-1.5 rounded border border-border flex justify-between">
                          <span>Tanggal: <strong>{c.date}</strong></span>
                          <span className="text-muted-foreground">
                            {c.channelA} vs {c.channelB} ({c.event})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
