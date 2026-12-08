import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ArrowLeft,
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
  CheckCircle2,
  ExternalLink,
  Code2,
  Send,
  Building2,
  Sparkles,
  Info,
  Smartphone,
  CalendarDays,
  Unlink,
} from 'lucide-react';
import {
  otaSyncApiClient,
  VillaOtaData,
  OtaChannel,
  OtaConflict,
  OtaSyncResult,
} from '@/api/OtaSyncApiClient';
import {
  googleCalendarApiClient,
  GoogleCalendarStatus,
} from '@/api/GoogleCalendarApiClient';
import { toast } from 'sonner';

const OTA_PRESETS = [
  { channel: 'airbnb', channel_name: 'Airbnb', placeholderListing: 'https://airbnb.com/rooms/12345678', placeholderIcal: 'https://www.airbnb.com/calendar/ical/12345678.ics?s=...' },
  { channel: 'booking', channel_name: 'Booking.com', placeholderListing: 'https://booking.com/hotel/id/mamang-aldi.html', placeholderIcal: 'https://ical.booking.com/v1/export?t=...' },
  { channel: 'agoda', channel_name: 'Agoda', placeholderListing: 'https://agoda.com/mamang-aldi', placeholderIcal: 'https://www.agoda.com/api/cron/ical/v1/export/...' },
  { channel: 'traveloka', channel_name: 'Traveloka', placeholderListing: 'https://traveloka.com/hotel/mamang-aldi', placeholderIcal: '' },
  { channel: 'other', channel_name: 'Platform Lain', placeholderListing: 'https://...', placeholderIcal: 'https://.../calendar.ics' },
];

export default function OtaSyncDetailPage() {
  const { villaId } = useParams<{ villaId: string }>();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [testingApi, setTestingApi] = useState(false);

  const [otaData, setOtaData] = useState<VillaOtaData | null>(null);
  const [channels, setChannels] = useState<OtaChannel[]>([]);
  const [copiedIcal, setCopiedIcal] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  // Sync results & conflicts
  const [syncResults, setSyncResults] = useState<OtaSyncResult[] | null>(null);
  const [conflicts, setConflicts] = useState<OtaConflict[]>([]);

  // Developer API sandbox state
  const [apiPlatform, setApiPlatform] = useState('Airbnb Direct Partner API');
  const [apiKey, setApiKey] = useState('dev_sandbox_key_' + Math.random().toString(36).substring(7));
  const [apiClientId, setApiClientId] = useState('SANDBOX-CLIENT-MAMANGALDI-01');
  const [apiSecret, setApiSecret] = useState('sk_sandbox_secret_987654321');
  const [apiTestResponse, setApiTestResponse] = useState<any | null>(null);

  const [searchParams] = useSearchParams();

  // Google Calendar state
  const [gcalStatus, setGcalStatus] = useState<GoogleCalendarStatus | null>(null);
  const [loadingGcal, setLoadingGcal] = useState(false);
  const [syncingGcal, setSyncingGcal] = useState(false);
  const [savingGcalConfig, setSavingGcalConfig] = useState(false);
  const [simulatingGcal, setSimulatingGcal] = useState(false);
  const [gcalClientId, setGcalClientId] = useState('');
  const [gcalClientSecret, setGcalClientSecret] = useState('');
  const [copiedGcalRedirect, setCopiedGcalRedirect] = useState(false);
  const [copiedGcalWebhook, setCopiedGcalWebhook] = useState(false);
  const [userCalendars, setUserCalendars] = useState<Array<{ id: string; summary: string; primary?: boolean }>>([]);
  const [loadingCalendars, setLoadingCalendars] = useState(false);
  const [creatingDedicated, setCreatingDedicated] = useState(false);
  const [switchingCalendar, setSwitchingCalendar] = useState(false);

  // Simulation Form
  const [simBlockType, setSimBlockType] = useState<'maintenance' | 'booked'>('maintenance');
  const [simEventTitle, setSimEventTitle] = useState('Perbaikan Kolam Renang');
  const [simStartDate, setSimStartDate] = useState('2026-10-15');
  const [simEndDate, setSimEndDate] = useState('2026-10-18');
  const [simMessage, setSimMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  const loadData = async () => {
    if (!villaId) return;
    try {
      setLoading(true);
      const res = await otaSyncApiClient.getVillaOta(villaId);
      setOtaData(res.data);
      setChannels(res.data.channels || []);
    } catch (err: any) {
      toast.error('Gagal memuat pengaturan OTA: ' + (err.message || 'Error'));
    } finally {
      setLoading(false);
    }
  };

  const loadUserCalendars = async () => {
    if (!villaId) return;
    try {
      setLoadingCalendars(true);
      const res = await googleCalendarApiClient.getUserCalendars(villaId);
      setUserCalendars(res.data || []);
    } catch (err: any) {
      console.warn('Gagal memuat kalender pengguna:', err.message);
    } finally {
      setLoadingCalendars(false);
    }
  };

  const loadGcalStatus = async () => {
    if (!villaId) return;
    try {
      setLoadingGcal(true);
      const res = await googleCalendarApiClient.getStatus(villaId);
      setGcalStatus(res.data);
      if (res.data.api_client_id) {
        setGcalClientId(res.data.api_client_id);
      }
      if (res.data.connected) {
        loadUserCalendars();
      }
    } catch (e: any) {
      console.warn('Gcal status error:', e.message);
    } finally {
      setLoadingGcal(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user && villaId) {
      loadData();
      loadGcalStatus();
    }
  }, [authLoading, user, villaId]);

  useEffect(() => {
    if (searchParams.get('gcal_success')) {
      toast.success('Akun Google Calendar berhasil terhubung!');
    } else if (searchParams.get('gcal_error')) {
      toast.error('Gagal menghubungkan Google: ' + searchParams.get('gcal_error'));
    }
  }, [searchParams]);

  const handleConnectGoogle = () => {
    if (!gcalStatus?.auth_url) {
      toast.error('URL otorisasi Google belum siap.');
      return;
    }
    window.location.href = gcalStatus.auth_url;
  };

  const handleSyncGcal = async () => {
    if (!villaId) return;
    try {
      setSyncingGcal(true);
      const res = await googleCalendarApiClient.syncNow(villaId);
      toast.success(res.message);
      await loadGcalStatus();
      await loadData();
    } catch (err: any) {
      toast.error('Gagal sinkronisasi Google Calendar: ' + err.message);
    } finally {
      setSyncingGcal(false);
    }
  };

  const handleDisconnectGcal = async () => {
    if (!villaId) return;
    if (!confirm('Apakah Anda yakin ingin memutuskan koneksi Google Calendar?')) return;
    try {
      await googleCalendarApiClient.disconnect(villaId);
      toast.success('Koneksi Google Calendar berhasil diputus');
      setUserCalendars([]);
      await loadGcalStatus();
    } catch (err: any) {
      toast.error('Gagal memutuskan koneksi: ' + err.message);
    }
  };

  const handleCreateDedicatedCalendar = async () => {
    if (!villaId) return;
    try {
      setCreatingDedicated(true);
      const res = await googleCalendarApiClient.createDedicatedCalendar(villaId);
      toast.success(res.message);
      await loadGcalStatus();
      await loadUserCalendars();
    } catch (err: any) {
      toast.error('Gagal membuat kalender khusus: ' + (err.message || 'Error'));
    } finally {
      setCreatingDedicated(false);
    }
  };

  const handleSelectCalendar = async (calendarId: string, calendarName: string) => {
    if (!villaId) return;
    try {
      setSwitchingCalendar(true);
      const res = await googleCalendarApiClient.selectCalendar(villaId, { calendarId, calendarName });
      toast.success(res.message);
      await loadGcalStatus();
    } catch (err: any) {
      toast.error('Gagal memilih kalender: ' + (err.message || 'Error'));
    } finally {
      setSwitchingCalendar(false);
    }
  };

  const handleSaveGcalConfig = async () => {
    if (!villaId) return;
    try {
      setSavingGcalConfig(true);
      await googleCalendarApiClient.saveConfig(villaId, {
        apiClientId: gcalClientId,
        apiClientSecret: gcalClientSecret,
      });
      toast.success('Kredensial Google Cloud API berhasil disimpan');
      await loadGcalStatus();
    } catch (err: any) {
      toast.error('Gagal menyimpan kredensial: ' + err.message);
    } finally {
      setSavingGcalConfig(false);
    }
  };

  const handleSimulateGcal = async (action: 'create_event' | 'delete_event') => {
    if (!villaId) return;
    try {
      setSimulatingGcal(true);
      setSimMessage(null);
      const res = await googleCalendarApiClient.simulateEvent(villaId, {
        action,
        summary: simEventTitle,
        startDate: simStartDate,
        endDate: simEndDate,
        blockType: simBlockType,
      });
      setSimMessage(res.message);
      toast.success(res.message);
      await loadData();
    } catch (err: any) {
      toast.error('Gagal simulasi event: ' + err.message);
    } finally {
      setSimulatingGcal(false);
    }
  };

  // Export iCal URL
  const icalExportUrl = otaData?.slug
    ? `${window.location.origin}/api/v1/calendar/ical/${otaData.slug}.ics`
    : '';

  const webhookUrl = otaData?.slug
    ? `${window.location.origin}/api/v1/ota/webhook/${otaData.slug}`
    : '';

  const handleCopyIcal = () => {
    if (!icalExportUrl) return;
    navigator.clipboard.writeText(icalExportUrl);
    setCopiedIcal(true);
    toast.success('Link iCal Mamang Aldi disalin ke clipboard');
    setTimeout(() => setCopiedIcal(false), 2000);
  };

  const handleCopyWebhook = () => {
    if (!webhookUrl) return;
    navigator.clipboard.writeText(webhookUrl);
    setCopiedWebhook(true);
    toast.success('Webhook URL disalin ke clipboard');
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  const handleDownloadIcs = () => {
    if (!icalExportUrl) return;
    window.open(icalExportUrl, '_blank');
  };

  // Channel Operations
  const handleAddPresetChannel = (preset: typeof OTA_PRESETS[0]) => {
    const existing = channels.find((c) => c.channel === preset.channel);
    if (existing) {
      toast.info(`Channel ${preset.channel_name} sudah ada dalam daftar.`);
      return;
    }
    const newChan: OtaChannel = {
      channel: preset.channel,
      channel_name: preset.channel_name,
      listing_url: '',
      ical_url: '',
      sync_enabled: true,
      sync_status: 'idle',
    };
    setChannels([...channels, newChan]);
  };

  const handleRemoveChannel = (index: number) => {
    setChannels(channels.filter((_, i) => i !== index));
  };

  const handleUpdateChannel = (index: number, field: keyof OtaChannel, value: any) => {
    const updated = [...channels];
    updated[index] = { ...updated[index], [field]: value };
    setChannels(updated);
  };

  // Save Settings
  const handleSave = async () => {
    if (!villaId) return;
    try {
      setSaving(true);
      const airbnb = channels.find((c) => c.channel === 'airbnb');
      await otaSyncApiClient.updateVillaOta(villaId, {
        channels,
        airbnb_link: airbnb?.listing_url || '',
      });
      toast.success('Pengaturan OTA dan link listing berhasil disimpan');
      await loadData();
    } catch (err: any) {
      toast.error('Gagal menyimpan: ' + (err.message || 'Error'));
    } finally {
      setSaving(false);
    }
  };

  // Trigger iCal Inbound Sync
  const handleSyncNow = async () => {
    if (!villaId) return;
    try {
      setSyncing(true);
      setSyncResults(null);
      setConflicts([]);

      // Auto save first if there are channels
      const airbnb = channels.find((c) => c.channel === 'airbnb');
      await otaSyncApiClient.updateVillaOta(villaId, {
        channels,
        airbnb_link: airbnb?.listing_url || '',
      });

      const res = await otaSyncApiClient.syncVillaOta(villaId);
      setSyncResults(res.results || []);
      setConflicts(res.conflicts || []);

      if (res.conflicts && res.conflicts.length > 0) {
        toast.warning(`Sinkronisasi selesai dengan ${res.conflicts.length} bentrok tanggal!`);
      } else {
        toast.success(res.message || 'Sinkronisasi kalender OTA berhasil');
      }

      await loadData();
    } catch (err: any) {
      toast.error('Gagal melakukan sinkronisasi: ' + (err.message || 'Error'));
    } finally {
      setSyncing(false);
    }
  };

  // Test Developer API Handshake
  const handleTestApi = async () => {
    if (!villaId) return;
    try {
      setTestingApi(true);
      const res = await otaSyncApiClient.testApiSandbox(villaId, {
        platform: apiPlatform,
        apiKey,
        clientId: apiClientId,
        secret: apiSecret,
        webhookUrl,
      });
      setApiTestResponse(res.data);
      toast.success(res.message || 'Simulasi API Sandbox sukses!');
    } catch (err: any) {
      toast.error('Gagal simulasi API: ' + (err.message || 'Error'));
    } finally {
      setTestingApi(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout title="Kelola OTA">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-2">
            <RefreshCw className="h-6 w-6 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Memuat data OTA villa...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title={otaData?.property_name ? `OTA - ${otaData.property_name}` : "Kelola OTA"}>
      <div className="space-y-6 pb-12">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/ota-sync')}
              className="gap-1.5 -ml-2 text-muted-foreground hover:text-foreground mb-1"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Daftar Villa
            </Button>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Building2 className="h-6 w-6 text-primary" />
              {otaData?.property_name || 'Detail Villa'}
            </h1>
            <p className="text-sm text-muted-foreground">
              Slug: <span className="font-mono text-foreground font-medium">/{otaData?.slug}</span> • ID: #{otaData?.property_id}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSyncNow}
              disabled={syncing || channels.length === 0}
              className="gap-1.5"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Menyinkronkan...' : 'Tarik & Sync Kalender'}
            </Button>

            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="gap-1.5"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </Button>
          </div>
        </div>

        {/* ── CARD 1: EXPORT FEED ICAL MAMANG ALDI ─────────────────────────────── */}
        <Card className="border-border shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-emerald-500" />
                  Link Feed iCal Mamang Aldi (Export Keluar)
                </CardTitle>
                <CardDescription className="text-xs">
                  Link ini berisi seluruh jadwal reservasi & blokir kalender internal Mamang Aldi dalam format standar RFC 5545 (.ics).
                </CardDescription>
              </div>
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200">
                Feed Publik
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                readOnly
                value={icalExportUrl}
                className="font-mono text-xs bg-muted/50 text-foreground selection:bg-primary/20"
              />
              <div className="flex gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyIcal}
                  className="gap-1.5 text-xs"
                >
                  {copiedIcal ? (
                    <Check className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copiedIcal ? 'Tersalin' : 'Salin Link'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDownloadIcs}
                  className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Download className="h-4 w-4" />
                  Unduh .ics
                </Button>
              </div>
            </div>

            <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground flex items-start gap-2.5">
              <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div className="space-y-1">
                <span className="font-semibold text-foreground">Cara Menggunakan:</span>
                <p className="leading-relaxed">
                  Buka akun Airbnb / Booking.com / Agoda Anda &gt; menu <strong>Sinkronisasi Kalender (Import/Ekspor)</strong> &gt; Tempelkan URL di atas sebagai <em>Import Kalender</em>. Dengan ini, ketika ada tamu booking di Mamang Aldi, kalender di OTA tersebut otomatis terblokir.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── CARD 2: VIA ICAL (CHANNEL OTA IMPORT & LINK LISTING) ─────────── */}
        <Card className="border-border shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Share2 className="h-5 w-5 text-primary" />
                  Saluran OTA via iCal & Link Listing
                </CardTitle>
                <CardDescription className="text-xs">
                  Daftarkan link listing publik dan link iCal dari OTA. Mamang Aldi akan mengamankan ketersediaan kalender dan mendeteksi potensi double-booking.
                </CardDescription>
              </div>

              {/* Quick Add Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground mr-1">+ Tambah:</span>
                {OTA_PRESETS.map((p) => (
                  <Button
                    key={p.channel}
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs px-2"
                    onClick={() => handleAddPresetChannel(p)}
                  >
                    {p.channel_name}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Conflict Alert Banner */}
            {conflicts.length > 0 && (
              <Alert variant="destructive" className="bg-destructive/10 border-destructive/30">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <AlertTitle className="text-sm font-semibold">
                  Peringatan Bentrok Jadwal ({conflicts.length} Tanggal)
                </AlertTitle>
                <AlertDescription className="text-xs mt-1 space-y-2">
                  <p>
                    Ditemukan tanggal yang diklaim oleh lebih dari satu saluran! Mamang Aldi mengamankan status booking pertama yang masuk:
                  </p>
                  <div className="max-h-40 overflow-y-auto rounded-md bg-background/80 p-2 space-y-1">
                    {conflicts.map((c, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-border/50 last:border-0">
                        <span className="font-mono font-medium">{c.date}</span>
                        <span>
                          Terkunci oleh: <Badge variant="secondary" className="text-[10px]">{c.channelA}</Badge>
                        </span>
                        <span className="text-destructive font-medium">
                          Ditolak: {c.channelB} ({c.event})
                        </span>
                      </div>
                    ))}
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Sync Results Summary */}
            {syncResults && (
              <div className="rounded-lg bg-card border border-border p-3 space-y-2">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Ringkasan Sinkronisasi Terakhir
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {syncResults.map((r, i) => (
                    <div key={i} className="text-xs p-2 rounded-md bg-muted/40 flex items-center justify-between">
                      <span className="font-medium">{r.name}</span>
                      {r.status === 'success' ? (
                        <Badge className="bg-emerald-500/15 text-emerald-600 text-[10px]">
                          {r.events_found} event
                        </Badge>
                      ) : r.status === 'skipped' ? (
                        <Badge variant="secondary" className="text-[10px]">{r.reason || 'Dilewati'}</Badge>
                      ) : (
                        <Badge variant="destructive" className="text-[10px] truncate max-w-[120px]">{r.error || 'Gagal'}</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Channels Form List */}
            {channels.length === 0 ? (
              <div className="border border-dashed border-border rounded-lg p-8 text-center space-y-3">
                <Share2 className="h-8 w-8 text-muted-foreground mx-auto opacity-50" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-foreground">Belum ada saluran OTA yang ditambahkan</p>
                  <p className="text-xs text-muted-foreground">
                    Klik salah satu tombol di atas (+ Airbnb, + Booking.com, + Agoda) untuk mulai menghubungkan kalender.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {channels.map((chan, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border bg-card p-4 space-y-3 relative group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="font-medium text-xs">
                          {chan.channel_name}
                        </Badge>
                        {chan.last_synced_at && (
                          <span className="text-[11px] text-muted-foreground">
                            Terakhir sync: {new Date(chan.last_synced_at).toLocaleString('id-ID')}
                          </span>
                        )}
                        {chan.sync_status === 'failed' && (
                          <Badge variant="destructive" className="text-[10px]">
                            Sync Error
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <Switch
                            id={`sync-enabled-${idx}`}
                            checked={chan.sync_enabled}
                            onCheckedChange={(checked) => handleUpdateChannel(idx, 'sync_enabled', checked)}
                          />
                          <Label htmlFor={`sync-enabled-${idx}`} className="text-xs cursor-pointer text-muted-foreground">
                            {chan.sync_enabled ? 'Aktif' : 'Nonaktif'}
                          </Label>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleRemoveChannel(idx)}
                          title="Hapus Channel"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Listing URL */}
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-foreground flex items-center justify-between">
                          <span>Link Listing Publik ({chan.channel_name})</span>
                          {chan.listing_url && (
                            <a
                              href={chan.listing_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-primary hover:underline flex items-center gap-0.5"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Buka
                            </a>
                          )}
                        </Label>
                        <Input
                          placeholder={
                            chan.channel === 'airbnb'
                              ? 'https://airbnb.com/rooms/12345678'
                              : 'https://...'
                          }
                          value={chan.listing_url || ''}
                          onChange={(e) => handleUpdateChannel(idx, 'listing_url', e.target.value)}
                          className="text-xs font-mono"
                        />
                        <p className="text-[11px] text-muted-foreground">
                          Link ini akan ditampilkan di halaman detail publik website Mamang Aldi.
                        </p>
                      </div>

                      {/* iCal Import URL */}
                      <div className="space-y-1">
                        <Label className="text-xs font-medium text-foreground">
                          Link iCal Import dari {chan.channel_name}
                        </Label>
                        <Input
                          placeholder="https://.../calendar.ics"
                          value={chan.ical_url || ''}
                          onChange={(e) => handleUpdateChannel(idx, 'ical_url', e.target.value)}
                          className="text-xs font-mono"
                        />
                        <p className="text-[11px] text-muted-foreground">
                          Feed .ics ketersediaan yang digenerate oleh platform OTA tersebut.
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── CARD 3: VIA API (TAHAP TESTING DEVELOPER SANDBOX) ────────────── */}
        <Card className="border-border shadow-xs bg-gradient-to-b from-card to-muted/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Code2 className="h-5 w-5 text-amber-500" />
                  Integrasi Saluran via API (Tahap Testing Developer)
                </CardTitle>
                <CardDescription className="text-xs">
                  Sandbox pengujian simulasi koneksi 2-Way REST API / Webhook reservasi langsung.
                </CardDescription>
              </div>
              <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 text-xs">
                Developer Sandbox Mode
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <span className="font-semibold">Catatan Developer Sandbox:</span>
                <p className="leading-relaxed">
                  Karena Anda berstatus developer dan belum memiliki akun broker/merchant resmi, form di bawah ini berfungsi sebagai <strong>Sandbox Simulator</strong> untuk memastikan validasi handshake token, pemetaan ID properti, dan kesiapan payload webhook saat akun OTA resmi siap dihubungkan.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs font-medium">Platform API</Label>
                <select
                  value={apiPlatform}
                  onChange={(e) => setApiPlatform(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-input bg-background text-xs"
                >
                  <option value="Airbnb Direct Partner API">Airbnb Direct Partner API (v2)</option>
                  <option value="Booking.com Connectivity API">Booking.com Connectivity API</option>
                  <option value="Agoda Channex Open API">Agoda Channex Open API</option>
                  <option value="Custom Channel Manager REST API">Custom Channel Manager REST API</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">Client ID / App ID</Label>
                <Input
                  value={apiClientId}
                  onChange={(e) => setApiClientId(e.target.value)}
                  className="text-xs font-mono"
                  placeholder="SANDBOX-CLIENT-ID"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">API Key / Token</Label>
                <Input
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="text-xs font-mono"
                  placeholder="dev_api_key_..."
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">Client Secret</Label>
                <Input
                  type="password"
                  value={apiSecret}
                  onChange={(e) => setApiSecret(e.target.value)}
                  className="text-xs font-mono"
                  placeholder="sk_sandbox_..."
                />
              </div>
            </div>

            {/* Webhook Endpoint */}
            <div className="space-y-1">
              <Label className="text-xs font-medium text-foreground">
                Webhook Receiver URL Mamang Aldi (Push Reservation Event)
              </Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={webhookUrl}
                  className="text-xs font-mono bg-muted/40"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyWebhook}
                  className="gap-1.5 text-xs shrink-0"
                >
                  {copiedWebhook ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Salin Webhook
                </Button>
              </div>
            </div>

            {/* Action Simulation Button */}
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleTestApi}
                disabled={testingApi}
                className="gap-1.5 border-amber-500/30 hover:bg-amber-500/10 text-amber-700 dark:text-amber-300"
              >
                <Send className={`h-3.5 w-3.5 ${testingApi ? 'animate-spin' : ''}`} />
                {testingApi ? 'Mengirim Handshake...' : 'Simulasikan Test API Sandbox'}
              </Button>
            </div>

            {/* API Response Viewer */}
            {apiTestResponse && (
              <div className="mt-4 rounded-lg bg-neutral-900 text-neutral-100 p-4 font-mono text-xs overflow-x-auto space-y-2 border border-neutral-800">
                <div className="flex items-center justify-between text-neutral-400 border-b border-neutral-800 pb-2">
                  <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Status: 200 OK (Handshake Berhasil)
                  </span>
                  <span>{apiTestResponse.timestamp}</span>
                </div>
                <pre className="text-[11px] leading-relaxed">
                  {JSON.stringify(apiTestResponse, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── CARD 4: GOOGLE CALENDAR 2-WAY REALTIME SYNC ──────────────────── */}
        <Card className="border-border shadow-xs bg-gradient-to-b from-card to-blue-500/5">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Smartphone className="h-5 w-5 text-blue-500" />
                  Google Calendar (2-Way Realtime Sync)
                </CardTitle>
                <CardDescription className="text-xs">
                  Khusus ketersediaan: kelola status <strong>Maintenance</strong> dan <strong>Block Manual</strong> langsung dua arah via aplikasi Google Calendar di HP Anda.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {gcalStatus?.connected ? (
                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200 gap-1 text-xs">
                    <CheckCircle2 className="h-3 w-3" />
                    Terhubung: {gcalStatus.email}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-muted-foreground text-xs">
                    Belum Terhubung
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Status Info & Connect Action */}
            <div className="rounded-lg border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-blue-500" />
                  {gcalStatus?.connected ? 'Kalender Google Terhubung' : 'Hubungkan Akun Google Admin'}
                </span>
                <p className="text-xs text-muted-foreground">
                  {gcalStatus?.connected
                    ? `Email: ${gcalStatus.email} • ID Kalender: ${gcalStatus.calendar_id} • Terakhir Sync: ${
                        gcalStatus.last_synced_at
                          ? new Date(gcalStatus.last_synced_at).toLocaleString('id-ID')
                          : 'Baru saja'
                      }`
                    : 'Gunakan tombol di samping untuk otorisasi Google Calendar agar terhubung 2 arah.'}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {gcalStatus?.connected ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSyncGcal}
                      disabled={syncingGcal}
                      className="gap-1.5 text-xs"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${syncingGcal ? 'animate-spin' : ''}`} />
                      {syncingGcal ? 'Sinkron...' : 'Sync Sekarang'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleDisconnectGcal}
                      className="gap-1.5 text-xs text-destructive hover:bg-destructive/10"
                    >
                      <Unlink className="h-3.5 w-3.5" />
                      Putus Koneksi
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    onClick={handleConnectGoogle}
                    className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Hubungkan dengan Google Calendar
                  </Button>
                )}
              </div>
            </div>

            {/* Dedicated Calendar Configuration & Instructions */}
            {gcalStatus?.connected && (
              <div className="rounded-lg border border-blue-500/30 bg-blue-500/5 p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-blue-500/15">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        Kalender Terhubung:
                      </span>
                      <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold border-blue-200">
                        {gcalStatus.calendar_name || 'Kalender Villa'}
                      </Badge>
                      {gcalStatus.calendar_id === 'primary' ? (
                        <Badge variant="destructive" className="text-[10px]">
                          Masih Kalender Utama
                        </Badge>
                      ) : (
                        <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] border-emerald-200">
                          Kalender Khusus Villa (Terpisah)
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      ID: <code className="text-xs font-mono">{gcalStatus.calendar_id}</code>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant={gcalStatus.calendar_id === 'primary' ? 'default' : 'outline'}
                      onClick={handleCreateDedicatedCalendar}
                      disabled={creatingDedicated}
                      className={`gap-1.5 text-xs ${
                        gcalStatus.calendar_id === 'primary'
                          ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                          : ''
                      }`}
                    >
                      <Sparkles className={`h-3.5 w-3.5 ${creatingDedicated ? 'animate-spin' : ''}`} />
                      {creatingDedicated ? 'Membuat...' : 'Buat/Perbarui Kalender Khusus'}
                    </Button>

                    {userCalendars.length > 1 && (
                      <select
                        disabled={switchingCalendar}
                        value={gcalStatus.calendar_id}
                        onChange={(e) => {
                          const selected = userCalendars.find((c) => c.id === e.target.value);
                          if (selected) {
                            handleSelectCalendar(selected.id, selected.summary);
                          }
                        }}
                        className="h-8 px-2.5 rounded-md border border-input bg-background text-xs font-medium"
                      >
                        {userCalendars.map((cal) => (
                          <option key={cal.id} value={cal.id}>
                            {cal.summary} {cal.primary ? '(Utama)' : ''}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Warning if still on primary calendar */}
                {gcalStatus.calendar_id === 'primary' && (
                  <Alert className="bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300 py-2.5">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    <AlertTitle className="text-xs font-semibold">Peringatan: Kalender Utama Masih Digunakan</AlertTitle>
                    <AlertDescription className="text-xs">
                      Saat ini koneksi masih terhubung ke <strong>Primary Calendar</strong>. Klik tombol <strong>"Buat/Perbarui Kalender Khusus"</strong> di atas agar otomatis dibuatkan kalender terpisah khusus untuk villa ini, sehingga agenda pribadi Anda di HP tidak ikut memblokir villa.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Step by step guide for mobile phone blocking */}
                <div className="rounded-md border border-border/80 bg-card p-3.5 space-y-2">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Smartphone className="h-4 w-4 text-blue-500" />
                    Cara Melakukan Block / Maintenance Langsung dari HP:
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs text-muted-foreground pt-1">
                    <div className="p-2.5 rounded bg-muted/40 border border-border/50 space-y-1">
                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                        <span className="flex items-center justify-center w-4 h-4 rounded-full bg-blue-500 text-white text-[10px]">1</span>
                        Pilih Kalender Villa
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        Di aplikasi Google Calendar HP, tekan tombol <strong>+</strong> (Acara Baru). Pada pilihan kalender, pastikan memilih: <strong className="text-foreground">{gcalStatus.calendar_name}</strong> (bukan kalender pribadi).
                      </p>
                    </div>

                    <div className="p-2.5 rounded bg-muted/40 border border-border/50 space-y-1">
                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                        <span className="flex items-center justify-center w-4 h-4 rounded-full bg-amber-500 text-white text-[10px]">2</span>
                        Beri Judul Sesuai Status
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        • <strong>Maintenance</strong>: tulis kata <em>Maintenance</em>, <em>Pemeliharaan</em>, atau <em>Perbaikan</em>.<br />
                        • <strong>Block Manual</strong>: tulis judul apa saja selain kata maintenance (misal: <em>Owner</em>, <em>Tutup</em>, dll).
                      </p>
                    </div>

                    <div className="p-2.5 rounded bg-muted/40 border border-border/50 space-y-1">
                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                        <span className="flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500 text-white text-[10px]">3</span>
                        Otomatis Mengunci & Sinkron
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        Pilih rentang tanggal lalu Simpan. Tanggal tersebut otomatis terkunci di Mamang Aldi & seluruh OTA (Airbnb, Booking.com, dll). Hapus acara di HP jika ingin membuka kembali.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Developer Credentials & Redirect URI */}
            <div className="rounded-lg border border-border/80 bg-muted/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Code2 className="h-3.5 w-3.5 text-muted-foreground" />
                  Kredensial Google Cloud Console (OAuth 2.0)
                </span>
                <Badge variant="outline" className="text-[10px]">Developer Config</Badge>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                Jika Anda memiliki akun Google Cloud sendiri, daftarkan <em>Authorized redirect URI</em> berikut pada Google Cloud Console Anda:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium text-foreground">
                    Google OAuth Redirect URI (Mamang Aldi Callback)
                  </Label>
                  <div className="flex gap-1.5">
                    <Input
                      readOnly
                      value={gcalStatus?.redirect_uri || `${window.location.origin}/api/v1/google-calendar/callback`}
                      className="text-xs font-mono bg-muted/50"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          gcalStatus?.redirect_uri || `${window.location.origin}/api/v1/google-calendar/callback`
                        );
                        setCopiedGcalRedirect(true);
                        toast.success('Redirect URI disalin');
                        setTimeout(() => setCopiedGcalRedirect(false), 2000);
                      }}
                    >
                      {copiedGcalRedirect ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                    </Button>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] font-medium text-foreground">
                    Google Push Webhook URL (Notifikasi dari HP)
                  </Label>
                  <div className="flex gap-1.5">
                    <Input
                      readOnly
                      value={gcalStatus?.webhook_url || `${window.location.origin}/api/v1/google-calendar/webhook`}
                      className="text-xs font-mono bg-muted/50"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          gcalStatus?.webhook_url || `${window.location.origin}/api/v1/google-calendar/webhook`
                        );
                        setCopiedGcalWebhook(true);
                        toast.success('Webhook URL disalin');
                        setTimeout(() => setCopiedGcalWebhook(false), 2000);
                      }}
                    >
                      {copiedGcalWebhook ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium">Google Client ID (Opsional)</Label>
                  <Input
                    placeholder="Contoh: 12345-abc.apps.googleusercontent.com"
                    value={gcalClientId}
                    onChange={(e) => setGcalClientId(e.target.value)}
                    className="text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium">Google Client Secret (Opsional)</Label>
                  <Input
                    type="password"
                    placeholder="GOCSPX-..."
                    value={gcalClientSecret}
                    onChange={(e) => setGcalClientSecret(e.target.value)}
                    className="text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSaveGcalConfig}
                  disabled={savingGcalConfig}
                  className="gap-1.5 text-xs"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingGcalConfig ? 'Menyimpan...' : 'Simpan Kredensial'}
                </Button>
              </div>
            </div>

            {/* Developer Sandbox Event Simulator */}
            <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-blue-500" />
                  Simulator Event HP Admin (Developer Sandbox)
                </span>
                <Badge variant="secondary" className="text-[10px] bg-blue-500/10 text-blue-600">
                  Uji Coba 2-Way
                </Badge>
              </div>

              <p className="text-xs text-muted-foreground">
                Uji langsung bagaimana sistem merespon ketika Anda membuat event blokir di aplikasi Google Calendar HP:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium">Status Block</Label>
                  <select
                    value={simBlockType}
                    onChange={(e) => setSimBlockType(e.target.value as any)}
                    className="w-full h-9 px-2.5 rounded-md border border-input bg-background text-xs"
                  >
                    <option value="maintenance">Maintenance</option>
                    <option value="booked">Block Manual</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium">Catatan / Nama Event di HP</Label>
                  <Input
                    value={simEventTitle}
                    onChange={(e) => setSimEventTitle(e.target.value)}
                    className="text-xs"
                    placeholder="Perbaikan Kolam Renang"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium">Tanggal Mulai</Label>
                  <Input
                    type="date"
                    value={simStartDate}
                    onChange={(e) => setSimStartDate(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium">Tanggal Selesai</Label>
                  <Input
                    type="date"
                    value={simEndDate}
                    onChange={(e) => setSimEndDate(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => handleSimulateGcal('create_event')}
                  disabled={simulatingGcal}
                  className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {simulatingGcal ? 'Memproses...' : 'Simulasikan Buat Event di HP'}
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSimulateGcal('delete_event')}
                  disabled={simulatingGcal}
                  className="gap-1.5 text-xs text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Simulasikan Hapus Event di HP
                </Button>
              </div>

              {simMessage && (
                <div className="rounded-md bg-background/90 border border-border p-2.5 text-xs text-foreground flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>{simMessage}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
