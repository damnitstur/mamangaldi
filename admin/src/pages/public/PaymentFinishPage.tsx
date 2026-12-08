import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * PaymentFinishPage
 *
 * Midtrans redirects here after a successful or pending payment
 * (Finish URL in Midtrans dashboard).
 *
 * Query params from Midtrans:
 *   ?order_id=BOOK-XXXX&status_code=200&transaction_status=settlement
 *
 * We also append ?code=BOOKING_CODE from our own retryPayment callback.
 */
export default function PaymentFinishPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const bookingCode =
    params.get('code') ||
    params.get('order_id')?.replace(/^BOOK-/, '').split('-R')[0] ||
    null;

  const transactionStatus = params.get('transaction_status') ?? '';
  const isPending = transactionStatus === 'pending' || transactionStatus === 'settlement' === false;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center space-y-4 shadow-sm">
        <div className="flex justify-center">
          <CheckCircle2 className="w-16 h-16 text-success" />
        </div>

        <h1 className="text-2xl font-bold text-foreground">
          {isPending ? 'Pembayaran Diproses' : 'Pembayaran Berhasil'}
        </h1>

        <p className="text-muted-foreground text-sm">
          {isPending
            ? 'Pembayaran Anda sedang diverifikasi. Kami akan menghubungi Anda setelah konfirmasi.'
            : 'Terima kasih! Pembayaran Anda telah diterima.'}
        </p>

        {bookingCode && (
          <div className="bg-muted rounded-lg px-4 py-3">
            <p className="text-xs text-muted-foreground">Kode Booking</p>
            <p className="text-lg font-bold tracking-wider text-foreground">{bookingCode}</p>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Simpan kode booking ini untuk melacak status pemesanan Anda.
        </p>

        {bookingCode && (
          <Button
            className="w-full"
            onClick={() => navigate(`/booking/trace?code=${bookingCode}`)}
          >
            Cek Status Booking
          </Button>
        )}

        <Button variant="ghost" className="w-full" onClick={() => navigate('/')}>
          Kembali ke Beranda
        </Button>
      </div>
    </div>
  );
}
