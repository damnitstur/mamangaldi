'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Minus, Plus, CheckCircle2, XCircle, Loader2, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { VillaPricing as VillaPricingType } from '../types/villa';
import { calcNightPrice, calcTotalBookingPrice } from '@/app/lib/pricing-calculator';
import { fetchPublicAvailability } from '@/app/lib/public-api';

interface VillaBookingFormProps {
  villaName: string;
  villaSlug: string;
  pricing: VillaPricingType;
  /** Nomor WhatsApp admin (tanpa +, misal 6285924104493) */
  adminWhatsapp?: string;
  /** Fallback booked dates dari server calendarData (YYYY-MM-DD) */
  bookedDates?: string[];
  /** Tanggal maintenance dari server calendarData (YYYY-MM-DD) */
  maintenanceDates?: string[];
}

interface AvailabilityStatus {
  available: boolean;
  message: string;
  conflictedDates?: string[];
}

/** Shift tanggal YYYY-MM-DD secara murni tanpa efek timezone */
function shiftYMD(ymd: string, deltaDays: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().split('T')[0];
}

/** Daftar tanggal malam menginap [checkIn, checkOut) dalam YYYY-MM-DD */
function getNightDates(checkInYmd: string, checkOutYmd: string): string[] {
  const result: string[] = [];
  let cursor = checkInYmd;
  let guard = 0;
  while (cursor < checkOutYmd && guard < 366) {
    result.push(cursor);
    cursor = shiftYMD(cursor, 1);
    guard++;
  }
  return result;
}

/** Format YYYY-MM-DD -> "25 Nov" untuk pesan error ringkas */
function formatShortDate(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** Tanggal hari ini dalam waktu lokal YYYY-MM-DD */
function getLocalTodayYMD(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const VillaBookingForm: React.FC<VillaBookingFormProps> = ({
  villaName,
  villaSlug,
  pricing,
  adminWhatsapp = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '6285924104493',
  bookedDates = [],
  maintenanceDates = [],
}) => {
  const [nama, setNama] = useState('');
  const [jumlahTamu, setJumlahTamu] = useState(2);
  const [checkin, setCheckin] = useState('');
  const [checkout, setCheckout] = useState('');
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus | null>(null);

  const { weekday, weekend, friday, currency = 'IDR' } = pricing;
  const discounts = (pricing as any).discounts || [];
  const pricingRules = (pricing as any).pricing_rules || [];
  const pricingData = useMemo(
    () => ({ weekday: weekday || 0, friday: friday || 0, weekend: weekend || 0 }),
    [weekday, friday, weekend]
  );

  // Hitung harga malam ini (default sebelum tanggal dipilih)
  const todayPriced = useMemo(
    () => calcNightPrice(pricingData, discounts, new Date(), pricingRules),
    [pricingData, discounts, pricingRules]
  );
  const displayPrice = todayPriced.final;
  const hasValidPrice = displayPrice > 0;

  // Hitung total harga untuk rentang check-in s.d. check-out jika valid
  const bookingCalculation = useMemo(() => {
    if (!checkin || !checkout || checkout <= checkin) return null;
    return calcTotalBookingPrice(checkin, checkout, pricingData, discounts, pricingRules);
  }, [checkin, checkout, pricingData, discounts, pricingRules]);

  const minTamu = 1;
  const maxTamu = (pricing as any).max_capacity || 30;

  const handleDecrement = () => setJumlahTamu((v) => Math.max(minTamu, v - 1));
  const handleIncrement = () => setJumlahTamu((v) => Math.min(maxTamu, v + 1));

  const bookedDatesRef = useRef(bookedDates);
  const maintenanceDatesRef = useRef(maintenanceDates);
  bookedDatesRef.current = bookedDates;
  maintenanceDatesRef.current = maintenanceDates;

  // Cek ketersediaan otomatis setiap kali check-in & check-out dipilih
  useEffect(() => {
    if (!checkin || !checkout) {
      setAvailabilityStatus(null);
      setCheckingAvailability(false);
      return;
    }

    if (checkout <= checkin) {
      setAvailabilityStatus({
        available: false,
        message: 'Tanggal check-out harus setelah check-in.',
      });
      setCheckingAvailability(false);
      return;
    }

    let cancelled = false;
    const nights = getNightDates(checkin, checkout);
    const maintenanceSet = new Set(maintenanceDatesRef.current);
    const maintenanceConflicts = nights.filter((d) => maintenanceSet.has(d));

    const runCheck = async () => {
      setCheckingAvailability(true);
      try {
        // API inklusif [start_date, end_date]; malam terakhir = checkout - 1
        const endYmd = shiftYMD(checkout, -1);
        const res = await fetchPublicAvailability({
          ids: villaSlug,
          start_date: checkin,
          end_date: endYmd,
        });

        if (cancelled) return;

        const item: any = (res as any)?.data?.[0];
        if (!item) throw new Error('Empty availability response');

        const apiBooked: string[] = Array.isArray(item.booked_dates) ? item.booked_dates : [];
        const allConflicts = Array.from(new Set([...apiBooked, ...maintenanceConflicts])).sort();
        const isAvailable =
          (item.is_available ?? (item.total_booked ?? apiBooked.length) === 0) &&
          maintenanceConflicts.length === 0;

        if (!isAvailable) {
          setAvailabilityStatus({
            available: false,
            message: 'Tidak tersedia pada tanggal yang dipilih.',
            conflictedDates: allConflicts,
          });
        } else {
          setAvailabilityStatus({
            available: true,
            message: `Tersedia untuk ${nights.length} malam.`,
            conflictedDates: [],
          });
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Gagal cek ketersediaan via API, fallback ke data kalender:', err);

        // Fallback menggunakan bookedDates & maintenanceDates dari server calendarData
        const bookedSet = new Set([...bookedDatesRef.current, ...maintenanceDatesRef.current]);
        const localConflicts = nights.filter((d) => bookedSet.has(d));

        if (localConflicts.length > 0) {
          setAvailabilityStatus({
            available: false,
            message: 'Tidak tersedia pada tanggal yang dipilih.',
            conflictedDates: localConflicts,
          });
        } else {
          setAvailabilityStatus({
            available: true,
            message: `Tersedia untuk ${nights.length} malam.`,
            conflictedDates: [],
          });
        }
      } finally {
        if (!cancelled) setCheckingAvailability(false);
      }
    };

    runCheck();

    return () => {
      cancelled = true;
    };
  }, [villaSlug, checkin, checkout]);

  const hasPartialDates = (Boolean(checkin) && !checkout) || (!checkin && Boolean(checkout));
  const isBlocked =
    checkingAvailability ||
    hasPartialDates ||
    (availabilityStatus !== null && !availabilityStatus.available);

  const handleBooking = () => {
    if (isBlocked) return;

    const lines: string[] = [];
    lines.push(`*Pemesanan Villa - ${villaName}*`);
    lines.push('');
    if (nama) lines.push(`Nama: ${nama}`);
    lines.push(`Jumlah Tamu: ${jumlahTamu} orang`);
    if (checkin) lines.push(`Check-in: ${checkin}`);
    if (checkout) lines.push(`Check-out: ${checkout}`);
    if (bookingCalculation && bookingCalculation.totalPrice > 0) {
      lines.push(`Durasi: ${bookingCalculation.nightCount} malam`);
      lines.push(
        `Estimasi Total: ${formatCurrency(bookingCalculation.totalPrice, currency, false)}`
      );
    } else if (hasValidPrice) {
      lines.push(`Estimasi: ${formatCurrency(displayPrice, currency, false)} / malam`);
    }
    lines.push('');
    lines.push(` ${typeof window !== 'undefined' ? window.location.href : ''}`);

    const message = encodeURIComponent(lines.join('\n'));
    window.open(`https://wa.me/${adminWhatsapp}?text=${message}`, '_blank');
  };

  const today = getLocalTodayYMD();
  const minCheckout = checkin ? shiftYMD(checkin, 1) : today;

  return (
    <div className="p-5 space-y-4">
      {/* Nama */}
      <div className="space-y-1.5">
        <Label htmlFor="booking-nama" className="text-sm font-medium">
          Nama
        </Label>
        <Input
          id="booking-nama"
          type="text"
          placeholder="Nama"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          className="rounded-lg"
        />
      </div>

      {/* Jumlah Tamu */}
      <div className="space-y-1.5">
        <Label htmlFor="booking-tamu" className="text-sm font-medium">Jumlah tamu</Label>
        <div className="flex items-center gap-2">
          <Input
            id="booking-tamu"
            type="number"
            min={minTamu}
            max={maxTamu}
            value={jumlahTamu}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (!isNaN(val)) setJumlahTamu(Math.min(maxTamu, Math.max(minTamu, val)));
            }}
            className="rounded-lg flex-1"
          />
          <button
            type="button"
            onClick={handleDecrement}
            disabled={jumlahTamu <= minTamu}
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-border bg-background hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
            aria-label="Kurangi tamu"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleIncrement}
            disabled={jumlahTamu >= maxTamu}
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-border bg-background hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
            aria-label="Tambah tamu"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Checkin */}
      <div className="space-y-1.5">
        <Label htmlFor="booking-checkin" className="text-sm font-medium">
          Checkin
        </Label>
        <Input
          id="booking-checkin"
          type="date"
          min={today}
          value={checkin}
          onChange={(e) => {
            setCheckin(e.target.value);
            // Reset checkout jika checkin berubah melewati/sama dengan checkout
            if (checkout && e.target.value >= checkout) setCheckout('');
          }}
          className="rounded-lg"
        />
      </div>

      {/* Checkout */}
      <div className="space-y-1.5">
        <Label htmlFor="booking-checkout" className="text-sm font-medium">
          Checkout
        </Label>
        <Input
          id="booking-checkout"
          type="date"
          min={minCheckout}
          value={checkout}
          onChange={(e) => setCheckout(e.target.value)}
          className="rounded-lg"
        />
      </div>

      {/* Status Ketersediaan */}
      {hasPartialDates && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>Lengkapi tanggal check-in dan check-out untuk cek ketersediaan.</span>
        </div>
      )}

      {checkingAvailability && (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 p-2.5 text-xs text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
          <span>Memeriksa ketersediaan...</span>
        </div>
      )}

      {!checkingAvailability && availabilityStatus && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
            availabilityStatus.available
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
              : 'border-destructive/30 bg-destructive/10 text-destructive'
          }`}
          role="status"
          aria-live="polite"
        >
          {availabilityStatus.available ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5 min-w-0">
            <p className="font-medium leading-snug">{availabilityStatus.message}</p>
            {availabilityStatus.conflictedDates && availabilityStatus.conflictedDates.length > 0 && (
              <p className="text-[11px] opacity-90 leading-snug">
                Terisi:{' '}
                {availabilityStatus.conflictedDates
                  .slice(0, 5)
                  .map(formatShortDate)
                  .join(', ')}
                {availabilityStatus.conflictedDates.length > 5
                  ? ` (+${availabilityStatus.conflictedDates.length - 5} lainnya)`
                  : ''}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Harga */}
      <div className="space-y-1 pt-2 border-t border-border">
        {bookingCalculation && bookingCalculation.totalPrice > 0 ? (
          <>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Durasi :</span>
              <span>{bookingCalculation.nightCount} malam</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total estimasi :</span>
              <span className="font-semibold text-sm">
                {formatCurrency(bookingCalculation.totalPrice, currency, false)}
              </span>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Harga permalam :</span>
            <span className="font-semibold text-sm">
              {hasValidPrice ? formatCurrency(displayPrice, currency, false) : 'Hubungi Admin'}
            </span>
          </div>
        )}
      </div>

      {/* Tombol Booking */}
      <Button
        className="w-full font-semibold bg-foreground text-background hover:bg-foreground/90 rounded-lg h-11 disabled:opacity-50"
        onClick={handleBooking}
        disabled={isBlocked}
      >
        {checkingAvailability
          ? 'Memeriksa...'
          : availabilityStatus && !availabilityStatus.available
            ? 'Tanggal Tidak Tersedia'
            : 'Booking'}
      </Button>
    </div>
  );
};

export default React.memo(VillaBookingForm);
