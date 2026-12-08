'use client';

import { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { fetchAvailableAdmins, getFallbackAdmins } from '@/app/lib/booking-admins';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import {
  Calendar,
  CalendarDays,
  Users,
  User,
  Phone,
  Search,
  CheckCircle,
  XCircle,
  Loader2,
  X,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  MessageCircle,
  ShieldAlert,
  Heart,
} from 'lucide-react';
import { useWishlist } from '@/app/context/WishlistContext';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupInput,
  InputGroupAddon,
} from '@/components/ui/input-group';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { getVillas } from '@/app/lib/api';
import { fetchPublicAvailability } from '@/app/lib/public-api';
import { calcTotalBookingPrice, calcNightPrice } from '@/app/lib/pricing-calculator';
import type { Villa, Promotion, PricingRule } from '@/app/types/villa';
import { cn } from '@/lib/utils';
import {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldContent,
} from '@/components/ui/field';
import { Logo, LogoSingle } from '@/components/Logo';

const getVillaCapacity = (v?: Villa | null) => (v ? v.capacity || (v as any).maxGuests || 0 : 0);

interface BookingAdmin {
  id: string;
  name: string;
  phone: string;
  whatsappUrl: string;
}


interface BookingClientProps {
  initialAdmins?: BookingAdmin[];
  initialVillas?: Villa[];
}

function BookingFormInner({ initialAdmins = [], initialVillas = [] }: BookingClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname?.split('/')[1] || 'id';

  const t = useTranslations('bookingForm');
  const { wishlist } = useWishlist();
  const [villas, setVillas] = useState<Villa[]>(initialVillas);
  const [admins, setAdmins] = useState<BookingAdmin[]>(initialAdmins);
  const [loading, setLoading] = useState(initialVillas.length === 0 && initialAdmins.length === 0);

  // Get initial params
  const initialVillaSlug = searchParams.get('villa') || (wishlist.length === 1 ? wishlist[0].slug : '');
  const initialCheckIn = searchParams.get('checkIn') || '';
  const initialCheckOut = searchParams.get('checkOut') || '';

  const mode = searchParams.get('villa') ? 'villa-specific' : 'general';

  // 2-Step flow state
  const [step, setStep] = useState(1);

  // Form data
  const [formData, setFormData] = useState({
    customerName: '',
    villaSlug: initialVillaSlug,
    villaName: '',
    villaSearchQuery: '',
    checkIn: initialCheckIn,
    checkOut: initialCheckOut,
    capacity: '',
    selectedAdmin: '',
    notes: '',
    websiteUrl: '',
    formLoadedAt: Date.now(),
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState<{
    available: boolean;
    message: string;
  } | null>(null);

  // Load villas and admins if not pre-rendered from server
  useEffect(() => {
    if (initialVillas.length > 0 && initialAdmins.length > 0) return;
    const init = async () => {
      setLoading(true);
      await Promise.all([
        initialVillas.length === 0 ? loadVillas() : Promise.resolve(),
        initialAdmins.length === 0 ? loadAdmins() : Promise.resolve(),
      ]);
      setLoading(false);
    };
    init();
  }, [initialVillas.length, initialAdmins.length]);

  const loadVillas = async () => {
    try {
      const villasData = await getVillas();
      setVillas(villasData as unknown as Villa[]);

      if (initialVillaSlug) {
        const villa = villasData.find((v) => v.slug === initialVillaSlug);
        if (villa) {
          setFormData((prev) => ({
            ...prev,
            villaSlug: villa.slug,
            villaName: villa.name,
            villaSearchQuery: villa.name,
          }));
        }
      }
    } catch (error) {
      console.error('Error loading villas:', error);
    }
  };

  const loadAdmins = async () => {
    try {
      const dynamic = await fetchAvailableAdmins();
      if (dynamic.length > 0) {
        setAdmins(dynamic);
      } else {
        setAdmins(getFallbackAdmins());
      }
    } catch {
      setAdmins(getFallbackAdmins());
    }
  };

  const selectedVilla = villas.find((v) => v.slug === formData.villaSlug);

  // Autocomplete filter
  const filteredVillas = useMemo(() => {
    if (!formData.villaSearchQuery) {
      return villas.slice(0, 10);
    }
    const query = formData.villaSearchQuery.toLowerCase();
    return villas.filter((villa) => villa.name.toLowerCase().includes(query)).slice(0, 10);
  }, [formData.villaSearchQuery, villas]);

  const handleVillaSelect = (villa: Villa) => {
    setFormData((prev) => ({
      ...prev,
      villaSlug: villa.slug,
      villaName: villa.name,
      villaSearchQuery: villa.name,
    }));
    if (errors.villaSlug) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.villaSlug;
        return next;
      });
    }
  };

  // YYYY-MM-DD shift tanpa jebakan timezone (operasi string tanggal murni).
  const shiftYMD = (ymd: string, delta: number): string => {
    const [y, m, d] = ymd.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + delta));
    return dt.toISOString().split('T')[0];
  };

  // Check availability — sumber kebenaran: /api/availability (fresh dari R2).
  // Backend POST /bookings tetap validator final (otoritas anti-bypass).
  const checkAvailability = async () => {
    if (!formData.villaSlug || !formData.checkIn || !formData.checkOut) return;

    const checkInYmd = String(formData.checkIn).split('T')[0];
    const checkOutYmd = String(formData.checkOut).split('T')[0];

    const checkInDate = new Date(checkInYmd);
    const checkOutDate = new Date(checkOutYmd);

    if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime())) {
      setAvailabilityStatus({
        available: false,
        message: t('step3.errorInvalidDates') || 'Tanggal tidak valid.',
      });
      return;
    }

    if (checkInDate >= checkOutDate) {
      setAvailabilityStatus({
        available: false,
        message: t('step3.errorCheckoutAfterCheckin') || 'Tanggal check-out harus setelah tanggal check-in',
      });
      return;
    }

    const targetVilla = villas.find((v) => v.slug === formData.villaSlug);
    if (!targetVilla || !targetVilla.id) {
      setAvailabilityStatus({
        available: false,
        message: t('step3.errorVillaNotFound') || 'Villa tidak ditemukan.',
      });
      return;
    }

    try {
      // API inklusif [start,end]; malam terakhir = checkout - 1.
      const endYmd = shiftYMD(checkOutYmd, -1);
      const res = await fetchPublicAvailability({
        ids: formData.villaSlug,
        start_date: checkInYmd,
        end_date: endYmd,
      });
      const item: any = (res as any)?.data?.[0];
      if (!item) throw new Error('empty availability response');
      const hasConflict = !(item.is_available ?? (item.total_booked ?? 1) === 0);

      if (hasConflict) {
        setAvailabilityStatus({
          available: false,
          message: t('step3.notAvailable', { count: item.total_booked ?? '?' }) || 'Tidak tersedia pada tanggal yang Anda pilih.',
        });
      } else {
        setAvailabilityStatus({
          available: true,
          message: t('step3.available') || 'Kamar tersedia.',
        });
      }
    } catch (error) {
      // Fallback: data lokal bila API gagal — tanpa window kosong.
      // NOTE: ini hanya aproksimasi UI; booked_dates lokal TIDAK dijamin fresh
      // pasca-P1-full. Konfirmasi final selalu di backend (409 conflict check).
      console.error('API availability gagal, pakai data lokal:', error);
      fallbackApproximateAvailability(targetVilla, checkInDate, checkOutDate);
    }
  };

  // Logika lama (index.json lokal) — fallback aproksimasi + pembanding verifikasi.
  // JANGAN dianggap sumber kebenaran: konfirmasi final selalu di backend.
  const fallbackApproximateAvailability = (targetVilla: any, checkInDate: Date, checkOutDate: Date) => {
    try {
      const bookedList: string[] = targetVilla.bookedDates || targetVilla.booked_dates || [];
      const bookedDates = new Set(bookedList);
      const datesInRange: string[] = [];
      const current = new Date(checkInDate);
      while (current < checkOutDate) {
        datesInRange.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
      }

      const hasConflict = datesInRange.some((date) => bookedDates.has(date));

      if (hasConflict) {
        setAvailabilityStatus({
          available: false,
          message: t('step3.notAvailable', { count: bookedList.length }) || 'Tidak tersedia pada tanggal yang Anda pilih.',
        });
      } else {
        setAvailabilityStatus({
          available: true,
          message: t('step3.available') || 'Kamar tersedia.',
        });
      }
    } catch (error) {
      console.error('Error checking availability:', error);
      setAvailabilityStatus({
        available: false,
        message: t('step3.errorCheckingFailed') || 'Gagal memeriksa ketersediaan.',
      });
    }
  };

  useEffect(() => {
    if (step === 2 && formData.villaSlug && formData.checkIn && formData.checkOut) {
      checkAvailability();
    } else {
      setAvailabilityStatus(null);
    }
  }, [step, formData.villaSlug, formData.checkIn, formData.checkOut]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleStep1Next = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.customerName.trim()) {
      newErrors.customerName = t('step1.errorRequired') || 'Nama wajib diisi';
    } else if (formData.customerName.trim().length < 2) {
      newErrors.customerName = t('step1.errorMinLength') || 'Minimal 2 karakter';
    }

    // villaSlug wajib HANYA jika wishlist kosong
    if (!formData.villaSlug && wishlist.length === 0) {
      newErrors.villaSlug = t('step2.errorRequired') || 'Silakan pilih villa terlebih dahulu';
    }

    if (!formData.checkIn) {
      newErrors.checkIn = t('step3.errorCheckinRequired') || 'Tanggal check-in wajib diisi';
    }

    if (!formData.checkOut) {
      newErrors.checkOut = t('step3.errorCheckoutRequired') || 'Tanggal check-out wajib diisi';
    } else if (formData.checkIn && new Date(formData.checkIn) >= new Date(formData.checkOut)) {
      newErrors.checkOut = t('step3.errorCheckoutAfterCheckin') || 'Tanggal check-out harus setelah tanggal check-in';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setStep(2);
  };

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {};

    const isMultiVilla = !formData.villaSlug && wishlist.length > 0;

    if (!formData.capacity || !formData.capacity.trim()) {
      newErrors.capacity = t('step3.capacityRequired') || 'Jumlah tamu wajib diisi';
    } else if (!isMultiVilla && selectedVilla && parseInt(formData.capacity) > getVillaCapacity(selectedVilla)) {
      // Cek max kapasitas hanya kalau satu villa dipilih
      newErrors.capacity = t('step3.capacityError', { max: getVillaCapacity(selectedVilla) }) || `Maksimal ${getVillaCapacity(selectedVilla)} orang`;
    } else if (parseInt(formData.capacity) < 1) {
      newErrors.capacity = t('step3.capacityMinError') || 'Minimal 1 orang';
    }

    if (!formData.selectedAdmin) {
      newErrors.selectedAdmin = t('step4.errorRequired') || 'Silakan pilih admin WhatsApp tujuan';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    const selectedAdminData = admins.find((a) => a.id === formData.selectedAdmin);
    if (!selectedAdminData) return;

    const checkInFormatted = format(new Date(formData.checkIn), 'dd MMMM yyyy', { locale: id });
    const checkOutFormatted = format(new Date(formData.checkOut), 'dd MMMM yyyy', { locale: id });
    const capacity = formData.capacity;
    const notes = formData.notes ? t('whatsapp.notesPrefix') + formData.notes : '';

    let villaText: string;

    if (isMultiVilla) {
      // Multi-villa: daftarkan semua villa wishlist
      villaText = wishlist
        .map((w, i) => `${i + 1}. ${w.name}${w.capacity ? ` (maks. ${w.capacity} org)` : ''}${w.price ? ` - Rp ${w.price.toLocaleString('id-ID')}/malam` : ''}`)
        .join('\n');
    } else {
      // Coba cari dari villas, fallback ke nama dari wishlist atau villaName state
      const selectedVillaObj = villas.find((v) => v.slug === formData.villaSlug);
      const wishlistMatch = wishlist.find((w) => w.slug === formData.villaSlug);
      villaText = selectedVillaObj?.name || wishlistMatch?.name || (formData as any).villaName || formData.villaSlug;
      if (!villaText) return;
    }

    const message = t('whatsapp.message', {
      name: formData.customerName,
      villa: villaText,
      checkIn: checkInFormatted,
      checkOut: checkOutFormatted,
      capacity: capacity,
      notes: notes,
    });

    const whatsappUrl = `${selectedAdminData.whatsappUrl}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const getDisplayPrice = (v: Villa) => {
    if (!v.pricing) return 'Ask Admin';
    const pricing = {
      weekday: v.pricing.weekday || 0,
      friday: v.pricing.friday || 0,
      weekend: v.pricing.weekend || 0,
    };
    const targetDate = formData.checkIn ? new Date(formData.checkIn) : new Date();
    const priced = calcNightPrice(
      pricing,
      v.pricing.discounts || [],
      targetDate,
      v.pricing.pricing_rules || []
    );
    return priced.final.toLocaleString('id-ID');
  };

  const VillaInfoCard = ({ villa }: { villa: Villa }) => (
    <div className="flex items-start gap-3 text-left">
      <CheckCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <span className="font-semibold text-base block mb-0.5">{villa.name}</span>
        <div className="flex flex-col gap-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {t('step2.maxGuestsLabel')} {getVillaCapacity(villa)} {t('step2.people')}
          </span>
          <span className="font-medium text-foreground">
            {t('step2.priceLabel')} Rp {getDisplayPrice(villa)}{t('step2.perNight')}
          </span>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 min-h-[50vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground animate-pulse">{t('loading')}</p>
      </div>
    );
  }

  return (
    <div className="light grid h-dvh overflow-hidden lg:grid-cols-2">
      {/* Left Column (Desktop) - Brand/Overview */}
      <div className="relative hidden h-full bg-primary text-primary-foreground flex-col justify-between p-12 lg:flex">
        <div className="flex flex-col items-start justify-center h-full max-w-md space-y-6">
          <div className="pb-8">
            <Logo variant="white" height={28} className="mb-2" />
            <span className="text-base font-medium opacity-90 block">{t('brandTitle')}</span>
          </div>
          <p className="text-lg font-light leading-relaxed opacity-80">
            {t('brandDescription')}
          </p>
        </div>
        <div className="absolute bottom-6 right-12 opacity-10">
          <LogoSingle variant="white" height={80} />
        </div>
      </div>

      {/* Right Column / Main Form Area */}
      <div className="flex bg-background overflow-y-auto h-full text-foreground flex-col px-6 pt-12 pb-20 md:px-12 justify-center mx-auto w-full">
        {/* Header Area */}
        <div className="flex items-center gap-2 mb-8">
          <h1 className="text-xl font-bold tracking-tight">{t('title')}</h1>
        </div>

        {/* Security Honeypot */}
        <input
          type="text"
          name="websiteUrl"
          value={formData.websiteUrl}
          onChange={(e) => handleInputChange('websiteUrl', e.target.value)}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />

        {step === 1 ? (
          /* =========================================================================
             STEP 1: Nama, Villa, Tanggal
             ========================================================================= */
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            {/* Nama Tamu */}
            <Field data-invalid={!!errors.customerName}>
              <FieldLabel htmlFor="customerName" className="text-sm font-semibold">
                {t('step1.label')} <span className="text-destructive">*</span>
              </FieldLabel>
              <FieldContent>
                <Input
                  id="customerName"
                  placeholder={t('step1.placeholder')}
                  value={formData.customerName}
                  onChange={(e) => handleInputChange('customerName', e.target.value)}
                  aria-invalid={!!errors.customerName}
                  autoFocus
                />
              </FieldContent>
              {errors.customerName && <FieldError>{errors.customerName}</FieldError>}
            </Field>

            {/* Nama Villa */}
            {mode !== 'villa-specific' && (
              <Field data-invalid={!!errors.villaSlug}>
                <FieldLabel className="text-sm font-semibold">
                  {t('step2.label')} <span className="text-destructive">*</span>
                </FieldLabel>
                <FieldContent className="space-y-3">
                  {formData.villaSlug && selectedVilla ? (
                    <div className="flex items-center justify-between p-4 border border-primary/20 bg-primary/5 rounded-xl">
                      <VillaInfoCard villa={selectedVilla} />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          handleInputChange('villaSlug', '');
                          handleInputChange('villaSearchQuery', '');
                        }}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      {wishlist.length > 0 ? (
                        /* === Wishlist mode: hanya tampilkan villa favorit === */
                        <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl space-y-2 animate-in fade-in duration-200">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                              <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" />
                              Dari Wishlist Anda ({wishlist.length})
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {wishlist.map((wItem) => {
                              const matched = villas.find((v) => v.slug === wItem.slug);
                              return (
                                <button
                                  key={wItem.slug}
                                  type="button"
                                  onClick={() => {
                                    if (matched) {
                                      handleVillaSelect(matched);
                                    } else {
                                      handleInputChange('villaSlug', wItem.slug);
                                      handleInputChange('villaName', wItem.name);
                                      handleInputChange('villaSearchQuery', wItem.name);
                                    }
                                  }}
                                  className="flex items-center gap-2.5 p-2.5 rounded-lg border border-border bg-background hover:border-primary hover:bg-accent/50 text-left transition-all group"
                                >
                                  <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                                    <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-xs truncate group-hover:text-primary transition-colors">
                                      {wItem.name}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground">
                                      {wItem.capacity ? `${wItem.capacity} org` : ''}
                                      {wItem.price ? ` • Rp ${wItem.price.toLocaleString('id-ID')}` : ''}
                                    </p>
                                  </div>
                                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                                </button>
                              );
                            })}
                          </div>
                          {/* Opsi cari villa lain */}
                          <button
                            type="button"
                            onClick={() => {
                              handleInputChange('villaSlug', '');
                              handleInputChange('villaSearchQuery', '');
                            }}
                            className="w-full text-center text-xs text-muted-foreground hover:text-primary transition-colors pt-1"
                          >
                            Cari villa lain →
                          </button>
                        </div>
                      ) : (
                        /* === Mode normal: search + daftar villa === */
                        <>
                          <InputGroup className={`h-12 bg-background shadow-sm rounded-xl ${errors.villaSlug ? 'border-destructive ring-3 ring-destructive/20' : 'border-input'}`}>
                            <InputGroupAddon align="inline-start">
                              <Search className="w-4 h-4 text-muted-foreground" />
                            </InputGroupAddon>
                            <InputGroupInput
                              placeholder={t('step2.placeholder')}
                              value={formData.villaSearchQuery}
                              onChange={(e) => handleInputChange('villaSearchQuery', e.target.value)}
                              aria-invalid={!!errors.villaSlug}
                            />
                          </InputGroup>
                          <ScrollArea className="h-48 rounded-xl border border-border p-1.5 bg-background/50">
                            <div className="space-y-2 pr-3">
                              {filteredVillas.length > 0 ? (
                                filteredVillas.map((villa) => (
                                  <button
                                    key={villa.slug}
                                    type="button"
                                    onClick={() => handleVillaSelect(villa)}
                                    className="w-full text-left p-3.5 rounded-xl border border-border hover:border-primary/50 hover:bg-accent transition-all shadow-sm flex items-start justify-between"
                                  >
                                    <div className="flex-1">
                                      <div className="font-semibold text-sm mb-1">{villa.name}</div>
                                      <div className="flex flex-col gap-0.5 text-xs text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                          <Users className="w-3.5 h-3.5" />
                                          {t('step2.maxGuestsLabel')} {getVillaCapacity(villa)} {t('step2.people')}
                                        </span>
                                        <span className="font-medium text-foreground">
                                          {t('step2.priceLabel')} {getDisplayPrice(villa)}{t('step2.perNight')}
                                        </span>
                                      </div>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-1" />
                                  </button>
                                ))
                              ) : (
                                <div className="text-center py-4 text-muted-foreground text-sm">
                                  {formData.villaSearchQuery ? t('step2.noResults') : t('step2.loadingVillas')}
                                </div>
                              )}
                            </div>
                          </ScrollArea>
                        </>
                      )}
                    </>
                  )}
                </FieldContent>
                {errors.villaSlug && <FieldError>{errors.villaSlug}</FieldError>}
              </Field>
            )}

            {mode === 'villa-specific' && selectedVilla && (
              <div className="p-4 border border-primary/20 bg-primary/5 rounded-xl">
                <VillaInfoCard villa={selectedVilla} />
              </div>
            )}

            {/* Tanggal Menginap */}
            <Field data-invalid={!!errors.checkIn || !!errors.checkOut}>
              <FieldLabel className="text-sm font-semibold">
                {t('stayDates')} <span className="text-destructive">*</span>
              </FieldLabel>
              <FieldContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="checkIn" className="text-xs font-semibold flex items-center gap-1.5 text-muted-foreground">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {t('step3.checkIn')}
                    </label>
                    <Input
                      id="checkIn"
                      type="date"
                      value={formData.checkIn}
                      onChange={(e) => handleInputChange('checkIn', e.target.value)}
                      min={format(new Date(), 'yyyy-MM-dd')}
                      aria-invalid={!!errors.checkIn}
                      className="w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
                    />
                    {errors.checkIn && <FieldError>{errors.checkIn}</FieldError>}
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="checkOut" className="text-xs font-semibold flex items-center gap-1.5 text-muted-foreground">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {t('step3.checkOut')}
                    </label>
                    <Input
                      id="checkOut"
                      type="date"
                      value={formData.checkOut}
                      onChange={(e) => handleInputChange('checkOut', e.target.value)}
                      min={formData.checkIn || format(new Date(), 'yyyy-MM-dd')}
                      aria-invalid={!!errors.checkOut}
                      className="w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
                    />
                    {errors.checkOut && <FieldError>{errors.checkOut}</FieldError>}
                  </div>
                </div>
              </FieldContent>
            </Field>

            <Button
              type="button"
              className="w-full h-12 rounded-xl text-base font-bold shadow-md mt-4"
              onClick={handleStep1Next}
            >
              {t('continueButton')}
              <ChevronRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        ) : (
          /* =========================================================================
             STEP 2: Ketersediaan & Pilihan Admin
             ========================================================================= */
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
            {/* Status Ketersediaan */}
            <Field>
              <FieldLabel className="text-sm font-semibold">{t('availabilityStatusLabel')}</FieldLabel>
              <FieldContent>
                {checkingAvailability ? (
                  <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-xl border border-border">
                    <Loader2 className="w-5 h-5 animate-spin text-primary flex-shrink-0" />
                    <span className="text-sm font-semibold">{t('step3.checkingAvailability')}</span>
                  </div>
                ) : availabilityStatus ? (
                  <div
                    className={`p-4 rounded-xl border flex items-start gap-3 ${availabilityStatus.available
                      ? 'bg-primary/10 border-primary/20 text-primary'
                      : 'bg-red-50 border-red-200 text-red-800'
                      }`}
                  >
                    {availabilityStatus.available ? (
                      <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    )}
                    <p className="text-sm font-semibold leading-relaxed flex-1">
                      {availabilityStatus.message}
                    </p>
                  </div>
                ) : null}
              </FieldContent>
            </Field>

            {/* Kapasitas Tamu */}
            {selectedVilla && (
              <Field data-invalid={!!errors.capacity}>
                <FieldLabel htmlFor="capacity" className="text-sm font-semibold flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  {t('step3.capacityLabel')} <span className="text-destructive">*</span>
                </FieldLabel>
                <FieldContent>
                  <Input
                    id="capacity"
                    type="number"
                    min="1"
                    max={getVillaCapacity(selectedVilla)}
                    placeholder={t('step3.capacityPlaceholder', { max: getVillaCapacity(selectedVilla) })}
                    value={formData.capacity}
                    onChange={(e) => handleInputChange('capacity', e.target.value)}
                    aria-invalid={!!errors.capacity}
                  />
                </FieldContent>
                {errors.capacity && <FieldError>{errors.capacity}</FieldError>}
              </Field>
            )}

            {/* Pilihan Admin */}
            <Field data-invalid={!!errors.selectedAdmin}>
              <FieldLabel className="text-sm font-semibold flex items-center gap-1.5">
                <Phone className="w-4 h-4" />
                {t('step4.label')} <span className="text-destructive">*</span>
              </FieldLabel>
              <FieldContent className="space-y-3">
                {admins.length === 0 && (
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
                    <p className="text-sm text-yellow-800 font-medium">
                      {t('step4.noAdmins')}
                    </p>
                  </div>
                )}

                {formData.selectedAdmin ? (
                  (() => {
                    const selectedAdminObj = admins.find((a) => a.id === formData.selectedAdmin);
                    return selectedAdminObj ? (
                      <div className="flex items-center justify-between p-4 border border-primary/20 bg-primary/5 rounded-xl">
                        <div className="flex items-center space-x-3 flex-1 text-left">
                          <div className="h-5 w-5 rounded-full border-2 border-primary bg-primary flex items-center justify-center flex-shrink-0">
                            <CheckCircle className="h-3 w-3 text-primary-foreground" />
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold text-sm">{selectedAdminObj.name}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Phone className="w-3.5 h-3.5" />
                              {selectedAdminObj.phone}
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleInputChange('selectedAdmin', '')}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : null;
                  })()
                ) : (
                  <RadioGroup
                    value={formData.selectedAdmin}
                    onValueChange={(value) => handleInputChange('selectedAdmin', value)}
                    className="space-y-2.5"
                    aria-invalid={!!errors.selectedAdmin}
                  >
                    {admins.map((admin) => (
                      <div
                        key={admin.id}
                        onClick={() => handleInputChange('selectedAdmin', admin.id)}
                        className={`flex items-center space-x-3 p-3.5 border rounded-xl hover:bg-accent transition-all cursor-pointer shadow-sm ${errors.selectedAdmin ? 'border-destructive ring-1 ring-destructive/30' : 'hover:border-primary/50'
                          }`}
                      >
                        <RadioGroupItem
                          value={admin.id}
                          id={admin.id}
                          className="flex-shrink-0"
                        />
                        <label htmlFor={admin.id} className="flex-1 cursor-pointer text-left">
                          <div>
                            <p className="font-semibold text-sm">{admin.name}</p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                              <Phone className="w-3.5 h-3.5" />
                              {admin.phone}
                            </p>
                          </div>
                        </label>
                      </div>
                    ))}
                  </RadioGroup>
                )}
              </FieldContent>
              {errors.selectedAdmin && <FieldError>{errors.selectedAdmin}</FieldError>}
            </Field>

            {/* Catatan */}
            <Field>
              <div className="flex items-center justify-between mb-1">
                <FieldLabel htmlFor="notes" className="text-sm font-semibold">
                  {t('step4.notesLabel')}
                </FieldLabel>
                {wishlist.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const otherVillas = wishlist
                        .filter((w) => w.slug !== formData.villaSlug)
                        .map((w) => w.name)
                        .join(', ');
                      if (!otherVillas) return;
                      const appendText = `Villa lain di wishlist: ${otherVillas}`;
                      if (!formData.notes.includes(appendText)) {
                        handleInputChange(
                          'notes',
                          formData.notes ? `${formData.notes}\n${appendText}` : appendText
                        );
                      }
                    }}
                    className="text-xs text-primary font-medium hover:underline flex items-center gap-1"
                  >
                    <Heart className="w-3 h-3 fill-red-500 text-red-500" />
                    Sertakan wishlist lain
                  </button>
                )}
              </div>
              <FieldContent>
                <Textarea
                  id="notes"
                  placeholder={t('step4.notesPlaceholder')}
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  rows={3}
                  className="rounded-xl shadow-sm resize-none border-border"
                />
              </FieldContent>
            </Field>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 mt-4">
              <Button
                variant="secondary"
                onClick={() => setStep(1)}
                className="h-12 px-5 rounded-xl font-semibold border-border"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>

              <Button
                className="flex-1 h-12 rounded-xl text-base font-bold shadow-md bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={handleSubmit}
              >
                <MessageCircle className="w-5 h-5 mr-2" />
                {t('submit.button')}
              </Button>
            </div>

            {/* Anti-Scam Notice */}
            <div className="mt-6 p-4 rounded-xl border border-destructive/20 bg-destructive/5 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <div className="flex-1 text-xs leading-relaxed text-muted-foreground">
                <span className="font-semibold text-destructive block mb-1">
                  {t('scamWarningTitle')}
                </span>
                {t('scamWarningText')}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BookingClient(props: BookingClientProps) {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center py-20 min-h-[50vh]">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
      </div>
    }>
      <BookingFormInner {...props} />
    </Suspense>
  );
}
