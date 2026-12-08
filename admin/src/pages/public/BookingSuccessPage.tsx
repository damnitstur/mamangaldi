import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { CheckCircle2, CalendarDays, MapPin, Users, Loader2, AlertCircle, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BookingSummary {
  booking_code: string;
  payment_gateway: string | null;
  latest_attempt_status: string;
  email_data: {
    guest_name: string;
    guest_email: string;
    guest_count: number;
    checkin_date: string;
    checkout_date: string;
    property_name: string;
    total_amount: number;
    paid_amount: number;
    remaining_amount: number;
    due_date: string | null;
    confirmation_sent: boolean;
  } | null;
}

const formatDate = (dateStr: string) => {
  try {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);

export default function BookingSuccessPage() {
  const [params] = useSearchParams();
  const bookingCode = params.get('code');

  const [summary, setSummary] = useState<BookingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  // bfcache guard: reload if restored from cache so status is always fresh
  useEffect(() => {
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  useEffect(() => {
    if (!bookingCode) {
      setError('Kode booking tidak ditemukan.');
      setLoading(false);
      return;
    }
    axios
      .get(`/api/customer/booking/${bookingCode}/payment-status`)
      .then((res) => {
        if (res.data.success) {
          setSummary(res.data.data);
        } else {
          setError(res.data.message || 'Booking tidak ditemukan.');
        }
      })
      .catch(() => setError('Gagal memuat informasi booking.'))
      .finally(() => setLoading(false));
  }, [bookingCode]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background p-6">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <p className="text-muted-foreground text-sm text-center max-w-xs">{error}</p>
      </div>
    );
  }

  const ed = summary?.email_data;
  const isPaid     = summary?.latest_attempt_status === 'success';
  const isPartial  = ed && ed.paid_amount > 0 && ed.remaining_amount > 0;

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-card rounded-2xl shadow-lg overflow-hidden border border-border">

        {/* Header */}
        <div className="bg-primary/10 px-6 py-8 flex flex-col items-center gap-3 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-primary" strokeWidth={2} />
          </div>
          <h1 className="text-xl font-bold text-foreground">Pembayaran Berhasil!</h1>
          <p className="text-sm text-muted-foreground">
            Email konfirmasi telah dikirim ke{' '}
            <span className="font-medium text-foreground">{ed?.guest_email ?? '—'}</span>
          </p>
        </div>

        {/* Booking Details */}
        <div className="px-6 py-5 space-y-4">

          {/* Booking Code */}
          <div className="bg-muted/50 rounded-lg px-4 py-3 text-center">
            <p className="text-xs text-muted-foreground mb-1">Kode Booking</p>
            <p className="font-mono font-bold text-lg tracking-wider text-foreground">{bookingCode}</p>
          </div>

          {/* Villa */}
          {ed?.property_name && (
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Villa</p>
                <p className="text-sm font-medium text-foreground">{ed.property_name}</p>
              </div>
            </div>
          )}

          {/* Dates */}
          {ed?.checkin_date && ed?.checkout_date && (
            <div className="flex items-start gap-3">
              <CalendarDays className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Tanggal</p>
                <p className="text-sm font-medium text-foreground">{formatDate(ed.checkin_date)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">s/d {formatDate(ed.checkout_date)}</p>
              </div>
            </div>
          )}

          {/* Guest Count */}
          {ed?.guest_count && (
            <div className="flex items-start gap-3">
              <Users className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Jumlah Tamu</p>
                <p className="text-sm font-medium text-foreground">{ed.guest_count} orang</p>
              </div>
            </div>
          )}

          {/* Payment Status */}
          {ed && (
            <div className="border-t border-border pt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total</span>
                <span className="font-medium">{formatCurrency(ed.total_amount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Sudah dibayar</span>
                <span className="font-medium text-primary">{formatCurrency(ed.paid_amount)}</span>
              </div>
              {isPartial && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Sisa pelunasan</span>
                  <span className="font-medium text-destructive">{formatCurrency(ed.remaining_amount)}</span>
                </div>
              )}
              {isPartial && ed.due_date && (
                <p className="text-xs text-muted-foreground">
                  Batas pelunasan: {formatDate(ed.due_date)}
                </p>
              )}
            </div>
          )}
        </div>

        {/* CTA */}
        <div className="px-6 pb-6 space-y-3">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => window.open(`/booking/trace?code=${bookingCode}`, '_blank')}
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Lacak Booking
          </Button>
        </div>
      </div>
    </div>
  );
}
