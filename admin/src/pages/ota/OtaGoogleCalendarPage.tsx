import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Smartphone,
  Calendar,
  RefreshCw,
  Sparkles,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Unlink,
  Check,
  Copy,
  Info,
  CalendarDays,
  Send,
  Building2,
  ExternalLink,
  HelpCircle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  googleCalendarApiClient,
} from '@/api/GoogleCalendarApiClient';
import { toast } from 'sonner';

interface VillaSummary {
  property_id: number;
  property_name: string;
  property_slug: string;
  connected: boolean;
  email: string | null;
  calendar_id: string;
  calendar_name: string;
  is_active: boolean;
  last_synced_at: string | null;
  last_sync_error: string | null;
  blocked_dates_count: number;
}

export default function OtaGoogleCalendarPage() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [villas, setVillas] = useState<VillaSummary[]>([]);
  const [authUrlAll, setAuthUrlAll] = useState<string>('');
  const [redirectUri, setRedirectUri] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [pushingAll, setPushingAll] = useState(false);
  const [actionLoading, setActionLoading] = useState<Record<number, string | null>>({});

  // Simulator state
  const [simVillaId, setSimVillaId] = useState<number>(0);
  const [simBlockType, setSimBlockType] = useState<'maintenance' | 'booked'>('maintenance');
  const [simEventTitle, setSimEventTitle] = useState('Perbaikan Kolam Renang');
  const [simStartDate, setSimStartDate] = useState('2026-10-15');
  const [simEndDate, setSimEndDate] = useState('2026-10-18');
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await googleCalendarApiClient.getSummaryAll();
      setVillas(res.data || []);
      setAuthUrlAll(res.auth_url_all || '');
      setRedirectUri(res.redirect_uri || '');
      if (res.data && res.data.length > 0 && simVillaId === 0) {
        setSimVillaId(res.data[0].property_id);
      }
    } catch (err: any) {
      toast.error('Gagal memuat data kalender villa: ' + (err.message || 'Error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      loadData();
    }
  }, [authLoading, user]);

  useEffect(() => {
    if (searchParams.get('gcal_success')) {
      const connectedCount = searchParams.get('connected');
      toast.success(
        connectedCount
          ? `Akun Google berhasil terhubung! ${connectedCount} kalender khusus villa siap digunakan.`
          : 'Akun Google Calendar berhasil terhubung!'
      );
      loadData();
    } else if (searchParams.get('gcal_error')) {
      toast.error('Gagal menghubungkan Google: ' + searchParams.get('gcal_error'));
    }
  }, [searchParams]);

  const handleConnectMaster = () => {
    if (!authUrlAll) {
      toast.error('URL otorisasi Google belum siap.');
      return;
    }
    window.location.href = authUrlAll;
  };

  const handleSyncAll = async () => {
    try {
      setSyncingAll(true);
      const res = await googleCalendarApiClient.syncAll();
      toast.success(res.message);
      await loadData();
    } catch (err: any) {
      toast.error('Gagal sinkronisasi semua villa: ' + err.message);
    } finally {
      setSyncingAll(false);
    }
  };

  const handlePushAll = async () => {
    try {
      setPushingAll(true);
      const res = await googleCalendarApiClient.pushAllBlocks();
      toast.success(res.message);
      await loadData();
    } catch (err: any) {
      toast.error('Gagal push data block: ' + err.message);
    } finally {
      setPushingAll(false);
    }
  };

  const handlePushSingle = async (propertyId: number) => {
    try {
      setActionLoading((prev) => ({ ...prev, [propertyId]: 'push' }));
      const res = await googleCalendarApiClient.pushBlocks(propertyId);
      toast.success(res.message);
      await loadData();
    } catch (err: any) {
      toast.error('Gagal push block ke Google: ' + err.message);
    } finally {
      setActionLoading((prev) => ({ ...prev, [propertyId]: null }));
    }
  };

  const handleSyncSingle = async (propertyId: number) => {
    try {
      setActionLoading((prev) => ({ ...prev, [propertyId]: 'sync' }));
      const res = await googleCalendarApiClient.syncNow(propertyId);
      toast.success(res.message);
      await loadData();
    } catch (err: any) {
      toast.error('Gagal sinkronisasi: ' + err.message);
    } finally {
      setActionLoading((prev) => ({ ...prev, [propertyId]: null }));
    }
  };

  const handleDisconnectSingle = async (propertyId: number, name: string) => {
    if (!confirm(`Putuskan koneksi Google Calendar untuk ${name}?`)) return;
    try {
      setActionLoading((prev) => ({ ...prev, [propertyId]: 'disconnect' }));
      await googleCalendarApiClient.disconnect(propertyId);
      toast.success(`Koneksi ${name} berhasil diputus`);
      await loadData();
    } catch (err: any) {
      toast.error('Gagal memutuskan koneksi: ' + err.message);
    } finally {
      setActionLoading((prev) => ({ ...prev, [propertyId]: null }));
    }
  };

  const handleSimulate = async (action: 'create_event' | 'delete_event') => {
    if (!simVillaId) return;
    try {
      setSimulating(true);
      setSimResult(null);
      const res = await googleCalendarApiClient.simulateEvent(simVillaId, {
        action,
        summary: simEventTitle,
        startDate: simStartDate,
        endDate: simEndDate,
        blockType: simBlockType,
      });
      setSimResult(res.message);
      toast.success(res.message);
      await loadData();
    } catch (err: any) {
      toast.error('Gagal simulasi: ' + err.message);
    } finally {
      setSimulating(false);
    }
  };

  const totalConnected = villas.filter((v) => v.connected).length;
  const masterEmail = villas.find((v) => v.connected)?.email || null;

  return (
    <AdminLayout
      title="Google Calendar"
      rightContent={
        <Dialog>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              size="icon-sm"
              className="rounded-full text-muted-foreground hover:text-foreground"
              title="Panduan Penggunaan Google Calendar di HP"
            >
              <HelpCircle className="h-4 w-4" />
              <span className="sr-only">Panduan</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-2xl">
            <div className="grid grid-cols-1 gap-3 text-xs pt-1">
              <div className="p-3.5 rounded-lg border border-blue-500/20 bg-blue-500/5 space-y-1.5">
                <div className="font-semibold text-foreground flex items-center gap-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-bold">1</span>
                  Pilih Kalender Khusus Villa
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  Buka aplikasi <strong>Google Calendar</strong> di HP, lalu tekan tanda <strong>+</strong> (Acara Baru). Pada kolom kalender, ganti dari kalender pribadi ke:
                  <br />
                  <code className="text-blue-600 dark:text-blue-400 font-semibold">[Nama Villa] - Mamang Aldi</code>.
                </p>
              </div>

              <div className="p-3.5 rounded-lg border border-amber-500/20 bg-amber-500/5 space-y-1.5">
                <div className="font-semibold text-foreground flex items-center gap-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-amber-600 text-white text-xs font-bold">2</span>
                  Beri Judul Sesuai Status
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  • <strong>Maintenance</strong>: tulis kata <em>Maintenance</em>, <em>Pemeliharaan</em>, atau <em>Perbaikan</em> (misal: <em>Maintenance Kolam</em>).
                  <br />
                  • <strong>Block Manual</strong>: tulis judul apa saja selain pemeliharaan (misal: <em>Owner Pakai</em>, <em>Tutup Villa</em>, dll).
                </p>
              </div>

              <div className="p-3.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 space-y-1.5">
                <div className="font-semibold text-foreground flex items-center gap-2">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-600 text-white text-xs font-bold">3</span>
                  Otomatis Terkunci Realtime
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  Tentukan tanggal mulai & selesai, lalu Simpan. Tanggal tersebut otomatis terkunci di Mamang Aldi dan seluruh OTA (Airbnb, Booking.com, Agoda). Hapus acara di HP jika ingin membuka kembali.
                </p>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="space-y-6 max-w-7xl mx-auto w-full">
        <div className="flex  items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={handleConnectMaster}
            className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white shadow-xs"
          >
            <Smartphone className="h-3.5 w-3.5" />
            {totalConnected > 0 ? 'Hubungkan Ulang / Ganti Akun' : 'Hubungkan Akun Google (Semua Villa Sekaligus)'}
          </Button>
        </div>
        {/* ── BANNER STATUS KONEKSI MASTER ────────────────────────────────────── */}
        <Card className="border-blue-500/20 bg-gradient-to-r from-card via-blue-500/5 to-indigo-500/5 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-5 w-5 text-blue-500" />
                  <CardTitle className="text-base font-semibold">
                    Google Calendar
                  </CardTitle>
                  <Badge
                    variant={totalConnected === villas.length && villas.length > 0 ? 'default' : 'secondary'}
                    className={
                      totalConnected === villas.length && villas.length > 0
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }
                  >
                    {totalConnected}/{villas.length} Terhubung
                  </Badge>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePushAll}
                  disabled={pushingAll || totalConnected === 0}
                  className="gap-1.5 text-xs border-blue-500/30 text-blue-700 dark:text-blue-300 hover:bg-blue-500/10 w-full lg:w-fit"
                >
                  <UploadCloud className={`h-3.5 w-3.5 ${pushingAll ? 'animate-spin' : ''}`} />
                  {pushingAll ? 'Mengekspor...' : 'Push'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSyncAll}
                  disabled={syncingAll || totalConnected === 0}
                  className="gap-1.5 text-xs w-full lg:w-fit"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
                  {syncingAll ? 'Sinkron...' : 'Sync'}
                </Button>
              </div>
            </div>
          </CardHeader>

          {masterEmail && (
            <CardContent className="pt-0 pb-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-background/50 p-2.5 rounded border border-border/50">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>
                  Akun Google Admin Terhubung: <strong className="text-foreground">{masterEmail}</strong>
                </span>
                <span className="text-muted-foreground/60">•</span>
              </div>
            </CardContent>
          )}
        </Card>

        {/* ── DAFTAR VILLA & KALENDER KHUSUS (GRID 6 VILLA) ───────────────────── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              Status Kalender Khusus Per Villa
            </h3>
            <span className="text-xs text-muted-foreground">
              Total {villas.length} Villa Aktif
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {villas.map((v) => {
              const isBusy = Boolean(actionLoading[v.property_id]);
              return (
                <Card
                  key={v.property_id}
                  className={`border shadow-xs transition-all ${v.connected
                    ? 'border-blue-500/25 bg-card hover:border-blue-500/40'
                    : 'border-border bg-muted/20 opacity-80'
                    }`}
                >
                  <CardHeader className="p-4 pb-2 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-sm text-foreground">{v.property_name}</h4>
                        <p className="text-[11px] text-muted-foreground">Slug: {v.property_slug}</p>
                      </div>
                      {v.connected ? (
                        <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-200 text-[10px] gap-1">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          Aktif
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-muted-foreground">
                          Belum Terhubung
                        </Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="p-4 pt-1 space-y-3">
                    <div className="rounded bg-muted/40 p-2.5 space-y-1 text-xs border border-border/50">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[11px]">Nama Kalender:</span>
                        <span className="font-semibold text-foreground text-xs text-right truncate max-w-[170px]" title={v.calendar_name}>
                          {v.calendar_name || `${v.property_name} - Mamang Aldi`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[11px]">Terblokir:</span>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                          {v.blocked_dates_count} hari
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-[11px]">Terakhir Sinkron:</span>
                        <span className="text-[10px] text-muted-foreground">
                          {v.last_synced_at
                            ? new Date(v.last_synced_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
                            : 'Belum pernah'}
                        </span>
                      </div>
                    </div>

                    {/* Tombol Aksi Per Villa */}
                    <div className="flex items-center justify-between gap-1.5 pt-1">
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!v.connected || isBusy}
                          onClick={() => handlePushSingle(v.property_id)}
                          className="h-7 text-[11px] px-2 gap-1 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900 hover:bg-blue-500/10"
                          title="Ekspor seluruh data block/maintenance di database ke Google Calendar villa ini"
                        >
                          <UploadCloud className={`h-3 w-3 ${actionLoading[v.property_id] === 'push' ? 'animate-spin' : ''}`} />
                          Push DB
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!v.connected || isBusy}
                          onClick={() => handleSyncSingle(v.property_id)}
                          className="h-7 text-[11px] px-2 gap-1"
                          title="Sinkronisasi 2 arah sekarang"
                        >
                          <RefreshCw className={`h-3 w-3 ${actionLoading[v.property_id] === 'sync' ? 'animate-spin' : ''}`} />
                          Sync
                        </Button>
                      </div>

                      {v.connected && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleDisconnectSingle(v.property_id, v.property_name)}
                          className="h-7 text-[11px] px-2 text-destructive hover:bg-destructive/10"
                          title="Putus koneksi villa ini"
                        >
                          <Unlink className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* ── DEVELOPER SANDBOX EVENT SIMULATOR ──────────────────────────────── */}
        <Card className="border-blue-500/20 bg-blue-500/5 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-500" />
                  Simulator Event HP Admin (Developer Sandbox)
                </CardTitle>
              </div>
              <Badge variant="secondary" className="text-[10px] bg-blue-500/10 text-blue-600">
                Uji Coba Realtime
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px] font-medium">Pilih Villa</Label>
                <select
                  value={simVillaId}
                  onChange={(e) => setSimVillaId(Number(e.target.value))}
                  className="w-full h-9 px-2.5 rounded-md border border-input bg-background text-xs"
                >
                  {villas.map((v) => (
                    <option key={v.property_id} value={v.property_id}>
                      {v.property_name}
                    </option>
                  ))}
                </select>
              </div>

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
                <Label className="text-[11px] font-medium">Nama Event di HP</Label>
                <Input
                  value={simEventTitle}
                  onChange={(e) => setSimEventTitle(e.target.value)}
                  className="text-xs"
                  placeholder="Contoh: Perbaikan Kolam Renang"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] font-medium">Mulai (Check-in)</Label>
                <Input
                  type="date"
                  value={simStartDate}
                  onChange={(e) => setSimStartDate(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] font-medium">Selesai (Check-out)</Label>
                <Input
                  type="date"
                  value={simEndDate}
                  onChange={(e) => setSimEndDate(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="text-xs text-muted-foreground">
                {simResult && (
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    ✓ {simResult}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSimulate('delete_event')}
                  disabled={simulating}
                  className="gap-1.5 text-xs text-destructive hover:bg-destructive/10"
                >
                  Simulasi Buka / Hapus Event
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleSimulate('create_event')}
                  disabled={simulating}
                  className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Send className={`h-3.5 w-3.5 ${simulating ? 'animate-spin' : ''}`} />
                  {simulating ? 'Memproses...' : 'Simulasikan'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
