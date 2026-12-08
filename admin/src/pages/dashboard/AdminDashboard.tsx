import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  Building2,
  Calendar,
  Wrench,
  Ban,
  CheckCircle2,
  Smartphone,
  Share2,
  Code2,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { villaApiClient, Villa } from '@/api/VillaApiClient';
import { calendarApiClient, CalendarEvent } from '@/api/CalendarApiClient';
import { googleCalendarApiClient } from '@/api/GoogleCalendarApiClient';
import { toast } from 'sonner';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [villas, setVillas] = useState<Villa[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [gcalSummaries, setGcalSummaries] = useState<any[]>([]);

  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [user, authLoading, navigate]);

  // Load Data
  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      const [villaRes, eventsRes, gcalRes] = await Promise.allSettled([
        villaApiClient.getVillas(1, 100),
        calendarApiClient.getEvents(currentMonth, currentYear),
        googleCalendarApiClient.getSummaryAll(),
      ]);

      if (villaRes.status === 'fulfilled') {
        const list: Villa[] = Array.isArray(villaRes.value.data)
          ? villaRes.value.data
          : (villaRes.value.data as any)?.items || [];
        setVillas(list);
      }

      if (eventsRes.status === 'fulfilled') {
        const val: any = eventsRes.value;
        const evData = val?.events || val?.data || val;
        setEvents(Array.isArray(evData) ? evData : []);
      }

      if (gcalRes.status === 'fulfilled') {
        const rawData = gcalRes.value?.data ?? gcalRes.value;
        setGcalSummaries(Array.isArray(rawData) ? rawData : []);
      }
    } catch (err: any) {
      console.error('Error loading dashboard data:', err);
      toast.error('Gagal memuat data dashboard: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user, loadDashboardData]);

  // Hitung status ketersediaan hari ini untuk masing-masing villa
  const todayStr = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  // 7 Hari ke Depan untuk Matriks Ketersediaan
  const next7Days = useMemo(() => {
    const days = [];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dayNum = String(d.getDate()).padStart(2, '0');
      const dateStr = `${y}-${m}-${dayNum}`;
      days.push({
        dateStr,
        dayName: i === 0 ? 'Hari Ini' : d.toLocaleDateString('id-ID', { weekday: 'short' }),
        dateFormatted: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
        isToday: i === 0,
      });
    }
    return days;
  }, []);

  // Helper cek status villa pada tanggal tertentu: 'available' | 'maintenance' | 'booked'
  const getVillaDateStatus = useCallback(
    (villaId: number, dateStr: string) => {
      const match = events.find((ev) => {
        if (ev.property_id !== villaId) return false;
        // Check date range
        const start = ev.start;
        const end = ev.end;
        return dateStr >= start && dateStr < end;
      });

      if (!match) return { status: 'available' as const, title: 'Tersedia' };
      const isMaint =
        match.status?.toLowerCase() === 'maintenance' ||
        match.title?.toLowerCase().includes('maintenance') ||
        match.title?.toLowerCase().includes('pemeliharaan') ||
        match.title?.toLowerCase().includes('perbaikan') ||
        match.title?.toLowerCase().includes('kuras');

      return {
        status: isMaint ? ('maintenance' as const) : ('booked' as const),
        title: match.title || (isMaint ? 'Maintenance' : 'Block Manual'),
        event: match,
      };
    },
    [events]
  );

  // Stats Hari Ini
  const todayStats = useMemo(() => {
    let available = 0;
    let maintenance = 0;
    let blocked = 0;

    villas.forEach((v) => {
      const res = getVillaDateStatus(v.id, todayStr);
      if (res.status === 'maintenance') maintenance++;
      else if (res.status === 'booked') blocked++;
      else available++;
    });

    return {
      total: villas.length || 6,
      available,
      maintenance,
      blocked,
    };
  }, [villas, todayStr, getVillaDateStatus]);

  // Google Calendar Connection count
  const gcalConnectedCount = useMemo(() => {
    if (!Array.isArray(gcalSummaries)) return 0;
    return gcalSummaries.filter((g) => g && (g.connected || g.isActive)).length;
  }, [gcalSummaries]);

  return (
    <AdminLayout
      title="Dashboard"
      rightContent={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => navigate('/calendar/block')}
            className="gap-1.5 text-xs bg-primary font-medium shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Block
          </Button>
        </div>
      }
    >
      <div className="space-y-6 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card
            className="border shadow-xs hover:border-primary/40 transition-all cursor-pointer"
            onClick={() => navigate('/katalog')}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium">Total Properti</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold tracking-tight">{todayStats.total}</span>
                  <span className="text-xs text-muted-foreground">Villa Aktif</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-primary/10 text-primary">
                <Building2 className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          <Card
            className="border shadow-xs border-emerald-500/30 bg-emerald-500/5 hover:border-emerald-500/50 transition-all cursor-pointer"
            onClick={() => navigate('/calendar')}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Siap Sewa Hari Ini</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                    {todayStats.available}
                  </span>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400">Villa Tersedia</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Dalam Maintenance */}
          <Card
            className="border shadow-xs border-amber-500/30 bg-amber-500/5 hover:border-amber-500/50 transition-all cursor-pointer"
            onClick={() => navigate('/calendar')}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">Dalam Maintenance</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-amber-700 dark:text-amber-400">
                    {todayStats.maintenance}
                  </span>
                  <span className="text-xs text-amber-600 dark:text-amber-400">Villa Perbaikan</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                <Wrench className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>

          {/* Card 4: Block Manual / Tutup */}
          <Card
            className="border shadow-xs border-rose-500/30 bg-rose-500/5 hover:border-rose-500/50 transition-all cursor-pointer"
            onClick={() => navigate('/calendar')}
          >
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-rose-800 dark:text-rose-300">Block Manual</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-rose-700 dark:text-rose-400">
                    {todayStats.blocked}
                  </span>
                  <span className="text-xs text-rose-600 dark:text-rose-400">Sold Out</span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-rose-500/20 text-rose-600 dark:text-rose-400">
                <Ban className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── STATUS SINKRONISASI 3 MODUL SYNC OTA (HORIZONTAL BANNER) ──────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Channel 1: Google Calendar 2-Way */}
          <Card className="border-border shadow-xs hover:border-blue-500/40 transition-all bg-card">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                    <Smartphone className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">Google Calendar (HP)</h4>
                    <p className="text-[11px] text-muted-foreground">Sinkronisasi 2-Arah Realtime</p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={
                    gcalConnectedCount > 0
                      ? 'bg-emerald-500/10 text-emerald-600 border-emerald-200 text-[10px]'
                      : 'bg-muted text-muted-foreground text-[10px]'
                  }
                >
                  {gcalConnectedCount}/{villas.length || 6} Kalender Villa
                </Badge>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/ota/google-calendar')}
                className="w-full text-xs justify-between h-8 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
              >
                Kelola Google Calendar
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>

          {/* Channel 2: OTA via ICS */}
          <Card className="border-border shadow-xs hover:border-emerald-500/40 transition-all bg-card">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500">
                    <Share2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">OTA via ICS Feed</h4>
                    <p className="text-[11px] text-muted-foreground">Airbnb, Booking.com, Agoda</p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-200 text-[10px]">
                  Aktif
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/ota/ics')}
                className="w-full text-xs justify-between h-8 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
              >
                Kelola Feed iCal
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>

          {/* Channel 3: Direct API & Webhook */}
          <Card className="border-border shadow-xs hover:border-indigo-500/40 transition-all bg-card">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-500">
                    <Code2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">OTA via Direct API</h4>
                    <p className="text-[11px] text-muted-foreground">Channex / Partner Webhook</p>
                  </div>
                </div>
                <Badge variant="outline" className="text-[10px]">
                  Sandbox Ready
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/ota/api')}
                className="w-full text-xs justify-between h-8 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10"
              >
                Konfigurasi Direct API
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* ── MATRIKS KETERSEDIAAN 6 VILLA (7 HARI KE DEPAN) ────────────────── */}
        <Card className="border-border shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  Matriks Ketersediaan
                </CardTitle>
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block" />
                  Tersedia
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500 inline-block" />
                  Maintenance
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500 inline-block" />
                  Block Manual
                </span>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 text-xs">
                    <TableHead className="min-w-[180px]">Nama Villa</TableHead>
                    {next7Days.map((d) => (
                      <TableHead
                        key={d.dateStr}
                        className={`text-center min-w-[80px] ${d.isToday ? 'bg-primary/10 font-bold text-primary' : ''}`}
                      >
                        <div className="text-[11px]">{d.dayName}</div>
                        <div className="text-[10px] text-muted-foreground font-normal">{d.dateFormatted}</div>
                      </TableHead>
                    ))}
                    <TableHead className="text-right w-[90px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {villas.map((v) => (
                    <TableRow key={v.id} className="text-xs hover:bg-muted/20">
                      <TableCell className="font-semibold text-foreground">
                        <div>
                          <span>{v.nama_villa}</span>
                          <p className="text-[10px] text-muted-foreground font-normal">
                            Maks. {v.kapasitas_max || v.kapasitas || 10} Tamu • {v.bedroom || 2} KT
                          </p>
                        </div>
                      </TableCell>

                      {next7Days.map((d) => {
                        const statusInfo = getVillaDateStatus(v.id, d.dateStr);
                        return (
                          <TableCell
                            key={d.dateStr}
                            className={`text-center p-2 ${d.isToday ? 'bg-primary/5' : ''}`}
                          >
                            {statusInfo.status === 'available' && (
                              <Badge
                                variant="outline"
                                className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 text-[10px] py-0.5 px-2 font-medium"
                              >
                                Tersedia
                              </Badge>
                            )}

                            {statusInfo.status === 'maintenance' && (
                              <Badge
                                variant="outline"
                                title={statusInfo.title}
                                className="bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-300 text-[10px] py-0.5 px-1.5 font-medium cursor-help"
                              >
                                Maint.
                              </Badge>
                            )}

                            {statusInfo.status === 'booked' && (
                              <Badge
                                variant="outline"
                                title={statusInfo.title}
                                className="bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-300 text-[10px] py-0.5 px-2 font-medium cursor-help"
                              >
                                Block
                              </Badge>
                            )}
                          </TableCell>
                        );
                      })}

                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/calendar?villa=${v.id}`)}
                          className="h-7 text-[11px] px-2 text-primary"
                        >
                          Detail
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
