import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { CalendarPlus, ArrowLeft, Loader2, Trash2, CalendarX2, ChevronLeft, ChevronRight } from 'lucide-react';
import { propertyApiClient, Property } from '@/api/PropertyApiClient';
import { calendarApiClient, CalendarEvent } from '@/api/CalendarApiClient';
import { toast } from 'sonner';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export default function CalendarBlockPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();

  // Form states
  const [properties, setProperties] = useState<Property[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [propertyId, setPropertyId] = useState('');
  const [reason, setReason] = useState('');
  const [blockType, setBlockType] = useState<'maintenance' | 'booked'>('maintenance');
  const [checkinDate, setCheckinDate] = useState('');
  const [checkoutDate, setCheckoutDate] = useState('');
  const [errors, setErrors] = useState<{
    propertyId?: string;
    checkinDate?: string;
    checkoutDate?: string;
  }>({});

  // Active Blocks list state
  const today = new Date();
  const [blockMonth, setBlockMonth] = useState(today.getMonth());
  const [blockYear, setBlockYear] = useState(today.getFullYear());
  const [activeBlocks, setActiveBlocks] = useState<CalendarEvent[]>([]);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [deletingBlockId, setDeletingBlockId] = useState<string | null>(null);

  // Pagination state (default 6 items per page)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const totalItems = activeBlocks.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedBlocks = activeBlocks.slice(startIndex, startIndex + pageSize);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // Auth Guard
  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [user, authLoading, navigate]);

  // Fetch properties & handle URL params on load
  useEffect(() => {
    const loadProperties = async () => {
      setLoadingProperties(true);
      try {
        const data = await propertyApiClient.getProperties();
        const villas = data.villas || [];
        setProperties(villas);

        const urlPropertyId = searchParams.get('property_id');
        if (urlPropertyId) {
          setPropertyId(urlPropertyId);
        }
      } catch (error) {
        console.error('Error loading properties:', error);
        toast.error('Gagal memuat daftar properti');
      } finally {
        setLoadingProperties(false);
      }
    };
    loadProperties();
  }, [searchParams]);

  // Fetch active blocks for selected month/year
  const loadActiveBlocks = async () => {
    setLoadingBlocks(true);
    try {
      const res = await calendarApiClient.getEvents(blockMonth, blockYear);
      const blocks = (res.events || []).filter((e) => e.is_calendar_block);
      setActiveBlocks(blocks);
    } catch (err) {
      console.error('Error loading blocks:', err);
    } finally {
      setLoadingBlocks(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    loadActiveBlocks();
  }, [blockMonth, blockYear]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors: {
      propertyId?: string;
      checkinDate?: string;
      checkoutDate?: string;
    } = {};

    if (!propertyId) {
      newErrors.propertyId = 'Silakan pilih properti / villa terlebih dahulu';
    }

    if (!checkinDate) {
      newErrors.checkinDate = 'Silakan pilih tanggal check-in';
    }

    if (!checkoutDate) {
      newErrors.checkoutDate = 'Silakan pilih tanggal check-out';
    } else if (checkinDate && checkoutDate && new Date(checkoutDate) <= new Date(checkinDate)) {
      newErrors.checkoutDate = 'Tanggal check-out harus setelah tanggal check-in';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      const firstErrorMessage =
        newErrors.propertyId ||
        newErrors.checkinDate ||
        newErrors.checkoutDate;
      toast.error(firstErrorMessage || 'Mohon lengkapi data yang diperlukan');
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await calendarApiClient.createBlock({
        property_id: propertyId,
        unit_id: 1,
        start_date: checkinDate,
        end_date: checkoutDate,
        type: blockType,
        reason: reason || (blockType === 'maintenance' ? 'Maintenance / Pemeliharaan' : 'Booked Manual / Offline'),
      });
      toast.success(`Calendar block (${blockType === 'maintenance' ? 'Maintenance' : 'Booked'}) berhasil dibuat`);
      setReason('');
      setCheckoutDate('');
      setCheckinDate('');
      loadActiveBlocks();
    } catch (error: any) {
      console.error('Error creating block:', error);
      toast.error(error.response?.data?.message || error.message || 'Gagal membuat block');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBlock = async (block: CalendarEvent) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus block "${block.title}" (${block.start} s/d ${block.end})? Tanggal ini akan dibuka kembali untuk reservasi.`)) {
      return;
    }

    setDeletingBlockId(block.id);
    try {
      await calendarApiClient.unblock(block.property_id, {
        start_date: block.start,
        end_date: block.end,
      });
      toast.success('Block kalender berhasil dihapus dan tanggal dibuka kembali');
      loadActiveBlocks();
    } catch (error: any) {
      console.error('Error deleting block:', error);
      toast.error(error.response?.data?.message || error.message || 'Gagal menghapus block');
    } finally {
      setDeletingBlockId(null);
    }
  };

  if (!user) return null;

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout
        title="Kelola Block Calendar"
        rightContent={
          <Button variant="outline" size="sm" onClick={() => navigate('/calendar')} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Button>
        }
      >
        <div className="flex flex-col gap-8 py-6 px-4 max-w-4xl mx-auto w-full">
          <Card >
            <CardContent>
              {loadingProperties ? (
                <div className="flex flex-col items-center justify-center py-10 gap-2">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground animate-pulse">Memuat data properti...</span>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {/* Property Selector */}
                  <div className="grid gap-2">
                    <Label htmlFor="villa-select" className="font-semibold text-sm">Nama Properti / Villa *</Label>
                    <Select
                      value={propertyId}
                      onValueChange={(v) => {
                        setPropertyId(v);
                        if (errors.propertyId) {
                          setErrors((prev) => ({ ...prev, propertyId: undefined }));
                        }
                      }}
                    >
                      <SelectTrigger className={`w-full bg-background ${errors.propertyId ? 'border-destructive ring-1 ring-destructive' : 'border-border'}`}>
                        <SelectValue placeholder="Pilih properti / villa" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Daftar Properti</SelectLabel>
                          {properties.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.nama_villa}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {errors.propertyId && (
                      <p className="text-xs text-destructive font-medium">{errors.propertyId}</p>
                    )}
                  </div>

                  {/* Block Type Selection */}
                  <div className="grid gap-2">
                    <Label className="font-semibold text-sm">Jenis Block Tanggal *</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div
                        onClick={() => setBlockType('maintenance')}
                        className={`cursor-pointer border rounded-xl p-3.5 transition-all ${blockType === 'maintenance'
                          ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                          : 'border-border hover:border-muted-foreground/30 bg-background'
                          }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="w-3 h-3 rounded-full bg-amber-500"></span>
                          <span className="font-semibold text-sm text-foreground">Maintenance / Pemeliharaan</span>
                        </div>
                      </div>

                      <div
                        onClick={() => setBlockType('booked')}
                        className={`cursor-pointer border rounded-xl p-3.5 transition-all ${blockType === 'booked'
                          ? 'border-red-500 bg-red-500/10 ring-2 ring-red-500/30'
                          : 'border-border hover:border-muted-foreground/30 bg-background'
                          }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="w-3 h-3 rounded-full bg-red-500"></span>
                          <span className="font-semibold text-sm text-foreground">Booked / Terisi Manual</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Reason / Name Block */}
                  <div className="grid gap-2">
                    <Label htmlFor="reason" className="font-semibold text-sm">Alasan / Catatan Block</Label>
                    <Input
                      id="reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder={blockType === 'maintenance' ? 'Contoh: Kuras kolam & renovasi' : 'Contoh: Booking WA Bpk Hendra'}
                      className="border-border bg-background"
                    />
                  </div>

                  {/* Date Range Selection */}
                  <div className="grid gap-3 p-4 border border-border rounded-xl bg-muted/10">
                    <h3 className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Rentang Tanggal</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-1.5">
                        <Label htmlFor="checkin" className="text-xs font-semibold text-muted-foreground">Check-in *</Label>
                        <Input
                          id="checkin"
                          type="date"
                          value={checkinDate}
                          onChange={(e) => {
                            setCheckinDate(e.target.value);
                            if (errors.checkinDate) {
                              setErrors((prev) => ({ ...prev, checkinDate: undefined }));
                            }
                          }}
                          className={`text-sm bg-background ${errors.checkinDate ? 'border-destructive focus-visible:ring-destructive' : 'border-border'}`}
                        />
                        {errors.checkinDate && (
                          <p className="text-xs text-destructive font-medium">{errors.checkinDate}</p>
                        )}
                      </div>
                      <div className="grid gap-1.5">
                        <Label htmlFor="checkout" className="text-xs font-semibold text-muted-foreground">Check-out *</Label>
                        <Input
                          id="checkout"
                          type="date"
                          value={checkoutDate}
                          onChange={(e) => {
                            setCheckoutDate(e.target.value);
                            if (errors.checkoutDate) {
                              setErrors((prev) => ({ ...prev, checkoutDate: undefined }));
                            }
                          }}
                          className={`text-sm bg-background ${errors.checkoutDate ? 'border-destructive focus-visible:ring-destructive' : 'border-border'}`}
                        />
                        {errors.checkoutDate && (
                          <p className="text-xs text-destructive font-medium">{errors.checkoutDate}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-3 pt-2">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={submitting}
                      className="gap-2"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Menyimpan...
                        </>
                      ) : (
                        <>
                          <CalendarPlus className="h-4 w-4" />
                          Simpan Block Tanggal
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          <Card >
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
              {/* Month/Year Filter for Blocks */}
              <div className="flex items-center gap-2">
                <Select value={String(blockMonth)} onValueChange={(v) => setBlockMonth(Number(v))}>
                  <SelectTrigger className="w-32 h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MONTH_NAMES.map((m, idx) => (
                      <SelectItem key={idx} value={String(idx)}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={String(blockYear)} onValueChange={(v) => setBlockYear(Number(v))}>
                  <SelectTrigger className="w-24 h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[blockYear - 1, blockYear, blockYear + 1, blockYear + 2].map((y) => (
                      <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loadingBlocks ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <span className="text-xs">Memuat daftar block...</span>
                </div>
              ) : activeBlocks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                  <CalendarX2 className="h-10 w-10 text-muted-foreground/40 stroke-1" />
                  <p className="text-sm font-medium">Tidak ada block kalender pada bulan {MONTH_NAMES[blockMonth]} {blockYear}</p>
                  <p className="text-xs text-muted-foreground/70">Semua tanggal pada periode ini tersedia atau terisi pesanan tamu biasa.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground border-b border-border">
                      <tr>
                        <th className="py-3 px-4">Properti / Villa</th>
                        <th className="py-3 px-4">Jenis</th>
                        <th className="py-3 px-4">Rentang Tanggal</th>
                        <th className="py-3 px-4">Durasi</th>
                        <th className="py-3 px-4">Keterangan</th>
                        <th className="py-3 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {paginatedBlocks.map((block) => (
                        <tr key={block.id} className="hover:bg-muted/20 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-foreground">
                            {block.villa_name}
                          </td>
                          <td className="py-3.5 px-4">
                            {block.status === 'maintenance' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                Maintenance
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                                Booked
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium text-foreground">
                            {block.start} s/d {block.end}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-muted-foreground">
                            {block.nights} malam
                          </td>
                          <td className="py-3.5 px-4 text-xs text-muted-foreground max-w-xs truncate">
                            {block.title}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={deletingBlockId === block.id}
                              onClick={() => handleDeleteBlock(block)}
                              className="h-8 px-2.5 text-xs font-medium gap-1.5"
                            >
                              {deletingBlockId === block.id ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  Menghapus...
                                </>
                              ) : (
                                <>
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Hapus Block
                                </>
                              )}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Pagination Controls */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-muted/5">
                    <div className="text-xs text-muted-foreground">
                      Menampilkan <span className="font-semibold text-foreground">{totalItems === 0 ? 0 : startIndex + 1}</span> - <span className="font-semibold text-foreground">{Math.min(startIndex + pageSize, totalItems)}</span> dari <span className="font-semibold text-foreground">{totalItems}</span> block
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span>Per halaman:</span>
                        <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(Number(v)); setCurrentPage(1); }}>
                          <SelectTrigger className="h-7 w-16 text-xs bg-background">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="6">6</SelectItem>
                            <SelectItem value="12">12</SelectItem>
                            <SelectItem value="24">24</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex items-center space-x-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="h-8 px-2.5 text-xs gap-1"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          Sebelumnya
                        </Button>

                        <span className="text-xs font-medium px-2">
                          Halaman {currentPage} dari {totalPages}
                        </span>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages}
                          className="h-8 px-2.5 text-xs gap-1"
                        >
                          Selanjutnya
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
