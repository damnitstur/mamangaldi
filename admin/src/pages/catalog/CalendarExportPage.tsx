import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ProtectedPage } from '@/components/ProtectedPage';
import titles from '@/config/titles.json';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  AlertCircle,
  Calendar,
  Loader2,
  CalendarPlus,
  Trash2,
  CalendarX2,
} from 'lucide-react';
import NewCalendar from '@/components/Calendar/NewCalendar';
import { useCalendarGrid } from '@/hooks/queries/useCalendarGrid';
import { calendarApiClient, CalendarEvent } from '@/api/CalendarApiClient';
import { ifBook as IfBookIcon, ifMaintenance as IfMaintenanceIcon } from '@/components/Logo';
import { toast } from 'sonner';

export default function CalendarExportPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const today = new Date();
  const calendarTitles = titles.pages.calendar;
  const monthNames = calendarTitles.months;

  // ─── State ───────────────────────────────────────────────
  const [downloading, setDownloading] = useState(false);
  const [selectedVillaId, setSelectedVillaId] = useState<number | null>(null);
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  // ─── Sidebar Block Form State ─────────────────────────────
  const [blockType, setBlockType] = useState<'maintenance' | 'booked'>('maintenance');
  const [checkinDate, setCheckinDate] = useState('');
  const [checkoutDate, setCheckoutDate] = useState('');
  const [reason, setReason] = useState('');
  const [submittingBlock, setSubmittingBlock] = useState(false);
  const [deletingBlockId, setDeletingBlockId] = useState<string | null>(null);

  // ─── Server State (TanStack Query) ────────────────────────
  const { properties, events, isLoading, isError, error, refetch } = useCalendarGrid(month, year);

  // ─── Derived ─────────────────────────────────────────────
  const selectedVilla = properties.find((v) => v.id === selectedVillaId);
  const selectedVillaEvents = selectedVilla
    ? events.filter((e) => String(e.property_id) === String(selectedVilla.id))
    : [];

  // Filter active blocks for the currently selected villa
  const activeVillaBlocks = selectedVillaEvents.filter((e) => e.is_calendar_block);

  // ─── Effects ─────────────────────────────────────────────
  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [user, authLoading, navigate]);

  // Sync default selection when properties are loaded
  useEffect(() => {
    if (properties.length > 0 && !selectedVillaId) {
      setSelectedVillaId(properties[0].id);
    }
  }, [properties, selectedVillaId]);

  // Default checkin date to current year-month-01 or today
  useEffect(() => {
    if (!checkinDate) {
      const y = year;
      const m = String(month + 1).padStart(2, '0');
      const d = String(today.getDate()).padStart(2, '0');
      setCheckinDate(`${y}-${m}-${d}`);
    }
  }, [year, month, checkinDate]);

  // ─── Navigation ──────────────────────────────────────────
  const handlePrevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  };

  // ─── Block Submission ────────────────────────────────────
  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVillaId || !checkinDate || !checkoutDate) {
      toast.error('Mohon tentukan tanggal check-in dan check-out');
      return;
    }

    setSubmittingBlock(true);
    try {
      await calendarApiClient.createBlock({
        property_id: selectedVillaId,
        unit_id: 1,
        start_date: checkinDate,
        end_date: checkoutDate,
        type: blockType,
        reason: reason || (blockType === 'maintenance' ? 'Maintenance' : 'Booked Manual'),
      });
      toast.success(
        `Icon block (${blockType === 'maintenance' ? 'Maintenance' : 'Booked'}) berhasil dipasang`
      );
      setReason('');
      setCheckoutDate('');
      await refetch();
    } catch (err: any) {
      console.error('Error creating block:', err);
      toast.error(err.response?.data?.message || err.message || 'Gagal membuat block');
    } finally {
      setSubmittingBlock(false);
    }
  };

  // ─── Unblock / Delete Block ──────────────────────────────
  const handleDeleteBlock = async (block: CalendarEvent) => {
    if (
      !window.confirm(
        `Hapus block "${block.title}" (${block.start} s/d ${block.end}) dan buka kembali tanggal ini?`
      )
    ) {
      return;
    }

    setDeletingBlockId(block.id);
    try {
      await calendarApiClient.unblock(block.property_id, {
        start_date: block.start,
        end_date: block.end,
      });
      toast.success('Block kalender berhasil dihapus dan tanggal dibuka');
      await refetch();
    } catch (err: any) {
      console.error('Error deleting block:', err);
      toast.error(err.response?.data?.message || err.message || 'Gagal menghapus block');
    } finally {
      setDeletingBlockId(null);
    }
  };

  // ─── Download (Server-Side Python Playwright) ─────────────
  const handleDownload = async () => {
    if (!selectedVilla || downloading) return;
    setDownloading(true);
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(
        `/api/v1/admin/calendar/export?property_id=${selectedVilla.id}&month=${month + 1}&year=${year}`,
        {
          headers: {
            Authorization: token ? `Bearer ${token}` : '',
          },
        }
      );

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.message || 'Gagal merender kalender dari server');
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      const villaSlug = (selectedVilla.nama_villa || `villa-${selectedVilla.id}`)
        .replace(/[^a-z0-9]/gi, '-')
        .toLowerCase();
      link.download = `kalender-${villaSlug}-${monthNames[month].toLowerCase()}-${year}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      toast.success('Gambar kalender berhasil didownload');
    } catch (err: any) {
      console.error('Download error:', err);
      toast.error(err.message || 'Gagal mendownload gambar kalender');
    } finally {
      setDownloading(false);
    }
  };

  if (!user) return null;

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout
        title={calendarTitles.exportPageTitle || 'Export Kalender'}
        contentClassName="flex flex-col gap-6 p-4 pb-20"
      >
        {/* Toolbar & Selectors */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Month Navigation */}
            <div className="flex items-center gap-2">
              <Button size="icon" variant="outline" onClick={handlePrevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-semibold min-w-max">
                {monthNames[month]} {year}
              </span>
              <Button size="icon" variant="outline" onClick={handleNextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {/* Select Dropdowns */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Year Select */}
              <Select value={String(year)} onValueChange={(val) => setYear(Number(val))}>
                <SelectTrigger className="w-full lg:w-fit">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Tahun</SelectLabel>
                    {[year - 1, year, year + 1, year + 2].map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              {/* Month Select */}
              <Select value={String(month)} onValueChange={(val) => setMonth(Number(val))}>
                <SelectTrigger className="w-full lg:w-fit">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Bulan</SelectLabel>
                    {monthNames.map((m, idx) => (
                      <SelectItem key={idx} value={String(idx)}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Separator orientation="vertical" className="hidden md:block h-6 mx-1" />

              {/* Villa Select */}
              <Select
                value={selectedVillaId ? String(selectedVillaId) : ''}
                onValueChange={(val) => setSelectedVillaId(Number(val))}
              >
                <SelectTrigger className="w-full lg:w-fit">
                  <SelectValue placeholder="Pilih Villa..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Pilihan Villa</SelectLabel>
                    {properties.map((v) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {v.nama_villa}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            {/* Download Button */}
            <div className="flex items-center lg:ml-auto">
              <Button
                onClick={handleDownload}
                disabled={downloading || isLoading || !selectedVillaId}
                className='w-full'
              >
                {downloading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Memproses Gambar...
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Download Calendar
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* ═══ Main 2-Column Layout: Left Preview, Right Sidebar Form ═══ */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Column: Calendar Canvas Preview */}
          <div className="xl:col-span-8 flex flex-col items-center justify-center">
            {error && (
              <Alert variant="destructive" className="max-w-md w-full mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{calendarTitles.errorLoadingData}</AlertTitle>
                <AlertDescription>
                  <p className="mt-1 text-sm">{(error as any)?.message || String(error)}</p>
                  <Button size="sm" variant="outline" onClick={() => refetch()} className="mt-3">
                    {titles.general.refresh}
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {isLoading ? (
              <div className="flex flex-col items-center justify-center gap-4 py-20 w-full">
                <Skeleton className="h-12 w-12 rounded-full" />
                <Skeleton className="h-4 w-48" />
              </div>
            ) : selectedVilla ? (
              <div className="w-full flex flex-col items-center">
                <NewCalendar
                  key={`${selectedVilla.id}-${year}-${month}`}
                  villa={selectedVilla as any}
                  year={year}
                  month={month}
                  events={selectedVillaEvents}
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground w-full">
                <Calendar className="h-12 w-12 text-slate-400 stroke-1" />
                <p className="text-sm">Pilih villa dari dropdown untuk melihat preview template</p>
              </div>
            )}
          </div>

          {/* Right Column: Sidebar Form for Block & Maintenance Icons */}
          <div className="xl:col-span-4 flex flex-col gap-4">
            <Card variant='clean'>
              <CardContent className="pt-4 space-y-4">
                <form onSubmit={handleCreateBlock} className="space-y-4">
                  {/* Properti / Villa Target */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Properti Villa</Label>
                    <Select
                      value={selectedVillaId ? String(selectedVillaId) : ''}
                      onValueChange={(val) => setSelectedVillaId(Number(val))}
                    >
                      <SelectTrigger className="h-9 text-xs w-full">
                        <SelectValue placeholder="Pilih villa..." />
                      </SelectTrigger>
                      <SelectContent>
                        {properties.map((v) => (
                          <SelectItem key={v.id} value={String(v.id)} className="text-xs">
                            {v.nama_villa}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Block Type Selection with Icon Preview */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Tipe Icon / Status</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setBlockType('maintenance')}
                        className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-md border text-xs transition-all ${blockType === 'maintenance'
                          ? 'border-primary bg-primary/5 text-primary font-semibold ring-1 ring-primary'
                          : 'border-border hover:bg-accent/40 text-muted-foreground'
                          }`}
                      >
                        <div className="w-6 h-6 flex items-center justify-center">
                          <IfMaintenanceIcon style={{ width: '100%', height: '100%' }} />
                        </div>
                        <span>Maintenance (X)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBlockType('booked')}
                        className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-md border text-xs transition-all ${blockType === 'booked'
                          ? 'border-primary bg-primary/5 text-primary font-semibold ring-1 ring-primary'
                          : 'border-border hover:bg-accent/40 text-muted-foreground'
                          }`}
                      >
                        <div className="w-6 h-6 flex items-center justify-center">
                          <IfBookIcon style={{ width: '100%', height: '100%' }} />
                        </div>
                        <span>Booked / Offline</span>
                      </button>
                    </div>
                  </div>

                  {/* Tanggal Mulai & Tanggal Selesai */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="checkin" className="text-xs font-semibold">
                        Check-in (Mulai)
                      </Label>
                      <Input
                        id="checkin"
                        type="date"
                        value={checkinDate}
                        onChange={(e) => setCheckinDate(e.target.value)}
                        className="h-9 text-xs"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="checkout" className="text-xs font-semibold">
                        Check-out (Selesai)
                      </Label>
                      <Input
                        id="checkout"
                        type="date"
                        value={checkoutDate}
                        onChange={(e) => setCheckoutDate(e.target.value)}
                        className="h-9 text-xs"
                        required
                      />
                    </div>
                  </div>

                  {/* Keterangan / Alasan */}
                  <div className="space-y-1.5">
                    <Label htmlFor="reason" className="text-xs font-semibold">
                      Alasan / Keterangan (Opsional)
                    </Label>
                    <Input
                      id="reason"
                      placeholder={
                        blockType === 'maintenance'
                          ? 'cth: Perbaikan atap / renovasi'
                          : 'cth: Booking offline tamu'
                      }
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={submittingBlock || !selectedVillaId}
                    className="w-full h-9 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5"
                  >
                    {submittingBlock ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Menerapkan Block...
                      </>
                    ) : (
                      <>
                        Simpan
                      </>
                    )}
                  </Button>
                </form>

                <Separator />

                {/* Active Blocks List for this Villa */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold flex items-center gap-1.5">
                      <CalendarX2 className="h-3.5 w-3.5 text-muted-foreground" />
                      Block Aktif ({selectedVilla?.nama_villa || 'Villa Ini'})
                    </Label>
                    <span className="text-[11px] text-muted-foreground">
                      {activeVillaBlocks.length} entri
                    </span>
                  </div>

                  {activeVillaBlocks.length === 0 ? (
                    <div className="p-3 text-center border border-dashed rounded-md text-xs text-muted-foreground">
                      Tidak ada tanggal yang di-block pada bulan ini
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {activeVillaBlocks.map((block) => (
                        <div
                          key={block.id}
                          className="flex items-center justify-between p-2 rounded-md border border-border bg-card/60 text-xs hover:bg-accent/30 transition-colors"
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center">
                              {block.status === 'maintenance' ? (
                                <IfMaintenanceIcon style={{ width: '100%', height: '100%' }} />
                              ) : (
                                <IfBookIcon style={{ width: '100%', height: '100%' }} />
                              )}
                            </div>
                            <div className="flex flex-col truncate">
                              <span className="font-semibold truncate">
                                {block.start} s/d {block.end}
                              </span>
                              <span className="text-[10px] text-muted-foreground truncate">
                                {block.title || block.status} ({block.nights} malam)
                              </span>
                            </div>
                          </div>

                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleDeleteBlock(block)}
                            disabled={deletingBlockId === block.id}
                            className="h-7 w-7 text-destructive hover:bg-destructive/10 flex-shrink-0"
                            title="Hapus Block / Buka Tanggal"
                          >
                            {deletingBlockId === block.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
