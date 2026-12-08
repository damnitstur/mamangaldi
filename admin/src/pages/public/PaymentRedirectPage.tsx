import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import axios from 'axios';
import { useMidtrans } from '@/hooks/useMidtrans';
import { ReservationConfirmationEmail } from '@/components/Email/ReservationConfirmationEmail';
import { Loader2, CreditCard, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * PaymentRedirectPage — gateway-agnostic payment orchestration.
 *
 * Route: /booking/pay?code=BK-XXXX
 *
 * Responsibilities (and ONLY these):
 *   1. Fetch GET /booking/{code}/payment-status  (backend is source of truth)
 *   2. Decide flow based on payment_gateway:
 *        - midtrans  → auto-attempt Snap popup → fallback CTA if blocked
 *        - xendit    → show "Lanjutkan ke Pembayaran" CTA (no auto-redirect)
 *   3. Handle terminal states: success / failed / expired / already_paid
 *
 * Does NOT:
 *   - Do settlement polling
 *   - Read or write localStorage
 *   - Know about retry logic
 *   - Reconstruct booking data
 */
type PaymentStatus = {
  booking_code: string;
  payment_gateway: 'midtrans' | 'xendit' | null;
  latest_attempt_status: 'pending' | 'success' | 'failed' | 'expired' | 'none';
  invoice_url: string | null;
  snap_token: string | null;
  booking_page_url: string;
  email_data: EmailData | null;
};

type EmailData = {
  guest_email: string;
  guest_name: string;
  guest_count: number;
  checkin_date: string;
  checkout_date: string;
  property_name: string;
  total_amount: number;
  paid_amount: number;
  remaining_amount: number;
  due_date: string | null;
  confirmation_sent: boolean;
};

type UIState =
  | 'loading'
  | 'midtrans_opening'
  | 'midtrans_ready'     // popup blocked — show CTA
  | 'xendit_ready'       // show "Lanjutkan" button
  | 'success'
  | 'pending'
  | 'failed'
  | 'error';

/** Fire-and-forget: render email HTML and POST to send-confirmation endpoint. */
function sendConfirmationEmail(status: PaymentStatus, bookingCode: string): void {
  const ed = status.email_data;
  if (!ed) return;
  try {
    const htmlContent = renderToStaticMarkup(
      createElement(ReservationConfirmationEmail, {
        reservation: {
          booking_code:  bookingCode,
          guest_name:    ed.guest_name,
          guest_count:   ed.guest_count,
          checkin_date:  ed.checkin_date,
          checkout_date: ed.checkout_date,
          property_name: ed.property_name,
        },
        payment: {
          total_amount:     ed.total_amount,
          paid_amount:      ed.paid_amount,
          remaining_amount: ed.remaining_amount,
          due_date:         ed.due_date ?? undefined,
        },
      })
    );
    axios.post(`/api/customer/booking/${bookingCode}/send-confirmation`, {
      html_content: htmlContent,
      subject:      `Konfirmasi Reservasi — ${bookingCode}`,
      email:        ed.guest_email,
    }).catch((err) => {
      console.warn('[PaymentRedirectPage] Auto-email failed:', err?.response?.data?.message ?? err.message);
    });
  } catch (renderErr) {
    console.error('[PaymentRedirectPage] Email render failed:', renderErr);
  }
}

export default function PaymentRedirectPage() {
  const [params] = useSearchParams();
  const { isLoaded: snapLoaded } = useMidtrans();
  const navigate = useNavigate();

  const bookingCode  = params.get('code');
  const statusParam  = params.get('status');

  // If Xendit/Midtrans redirected back with ?status=success — navigate to success page.
  const [ui, setUi]         = useState<UIState>(statusParam === 'success' ? 'loading' : 'loading');
  const [status, setStatus] = useState<PaymentStatus | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const hasFired   = useRef(false);
  const emailFired = useRef(false);

  // ─── Auto-send email + navigate to /booking/success after payment ───
  useEffect(() => {
    if (ui !== 'success') return;
    if (!bookingCode) return;

    // First fetch fresh status to get email_data (needed for confirmation email)
    // then navigate to terminal success page
    const goToSuccess = () => {
      navigate(`/booking/success?code=${bookingCode}`, { replace: true });
    };

    if (!status?.email_data) {
      // No email_data yet — fetch fresh status to try get it before navigating
      import('axios').then(({ default: ax }) => {
        ax.get(`/api/customer/booking/${bookingCode}/payment-status`)
          .then((res) => {
            if (res.data.success) {
              const fresh = res.data.data as PaymentStatus;
              setStatus(fresh);
              // Send email if data available
              if (fresh.email_data && !fresh.email_data.confirmation_sent) {
                sendConfirmationEmail(fresh, bookingCode);
              }
            }
          })
          .catch(() => {})
          .finally(() => goToSuccess());
      });
    } else {
      if (!status.email_data.confirmation_sent) {
        sendConfirmationEmail(status, bookingCode);
      }
      goToSuccess();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ui]);

  // ─── 1. Fetch payment status ───────────────────────────────────
  useEffect(() => {
    // Already in success state (from ?status=success redirect) — nothing to do API-wise.
    // But do clean up any lingering booking localStorage so browser doesn't retain stale data.
    if (statusParam === 'success') {
      try {
        // Clear all booking-related keys
        const keysToDelete: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith('booking_') || k === 'booking_pending')) {
            keysToDelete.push(k);
          }
        }
        keysToDelete.forEach((k) => localStorage.removeItem(k));
      } catch {
        // localStorage may be blocked in some browsers — safe to ignore
      }
      // Then fetch payment-status to get email_data for auto-confirmation email
      if (bookingCode) {
        axios.get(`/api/customer/booking/${bookingCode}/payment-status`)
          .then((res) => {
            if (res.data.success) setStatus(res.data.data);
          })
          .catch(() => { /* email data fetch failure — silently ignore */ });
      }
      return;
    }

    if (!bookingCode) {
      setErrorMsg('Kode booking tidak ditemukan.');
      setUi('error');
      return;
    }

    axios
      .get(`/api/customer/booking/${bookingCode}/payment-status`)
      .then((res) => {
        if (!res.data.success) {
          setErrorMsg(res.data.message || 'Booking tidak ditemukan.');
          setUi('error');
          return;
        }
        const data: PaymentStatus = res.data.data;
        setStatus(data);

        // Terminal success — done
        if (data.latest_attempt_status === 'success') {
          setUi('success');
          return;
        }

        // Pending WITH a live payment URL — user already has an active payment session
        const hasLiveUrl = !!(data.invoice_url || data.snap_token);
        if (data.latest_attempt_status === 'pending' && hasLiveUrl) {
          // Route to the correct gateway UI (user can continue from where they left off)
          if (data.payment_gateway === 'xendit' && data.invoice_url) {
            setUi('xendit_ready');
            return;
          }
          if (data.payment_gateway === 'midtrans' && data.snap_token) {
            setUi('midtrans_opening');
            return;
          }
          // Has URL but unknown gateway — show it as xendit_ready (invoice_url wins)
          if (data.invoice_url) { setUi('xendit_ready'); return; }
          setUi('midtrans_opening');
          return;
        }

        // Pending WITHOUT a live URL — stale/stuck attempt (old booking, failed gateway call, etc.)
        // Silently call retry to generate a fresh payment attempt
        if (data.latest_attempt_status === 'pending' && !hasLiveUrl) {
          axios
            .post(`/api/customer/booking/${bookingCode}/retry-payment`)
            .then((retryRes) => {
              if (!retryRes.data.success) {
                setErrorMsg(retryRes.data.message || 'Gagal membuat pembayaran baru.');
                setUi('error');
                return;
              }
              const retryData = retryRes.data.data;
              // Merge retry result into status
              setStatus((prev) => prev ? {
                ...prev,
                payment_gateway: retryData.payment_gateway ?? prev.payment_gateway,
                invoice_url:     retryData.invoice_url  ?? null,
                snap_token:      retryData.snap_token   ?? null,
              } : null);

              if (retryData.invoice_url) { setUi('xendit_ready'); return; }
              if (retryData.snap_token)  { setUi('midtrans_opening'); return; }
              setErrorMsg('Link pembayaran tidak tersedia.');
              setUi('error');
            })
            .catch(() => {
              setErrorMsg('Gagal membuat sesi pembayaran baru. Silakan coba lagi.');
              setUi('error');
            });
          return;
        }

        // No attempt yet or failed/expired — route by gateway for fresh attempt
        if (data.payment_gateway === 'xendit') {
          setUi(data.invoice_url ? 'xendit_ready' : 'error');
          if (!data.invoice_url) setErrorMsg('Link pembayaran tidak tersedia.');
          return;
        }

        if (data.payment_gateway === 'midtrans') {
          setUi('midtrans_opening');
          return;
        }

        setErrorMsg('Metode pembayaran tidak dikonfigurasi.');
        setUi('error');
      })
      .catch(() => {
        setErrorMsg('Gagal memuat status pembayaran. Coba lagi.');
        setUi('error');
      });

  }, [bookingCode]);

  // ─── 2. Open Midtrans Snap when ready ─────────────────────────
  useEffect(() => {
    if (ui !== 'midtrans_opening' || !snapLoaded || !status?.snap_token || hasFired.current) return;
    hasFired.current = true;

    const snap = (window as any).snap;
    if (!snap) {
      // Snap.js didn't load (popup blocked, script error) → show fallback CTA
      setUi('midtrans_ready');
      return;
    }

    // Re-fetch payment-status to pick up email_data after settlement webhook is processed.
    // Retries up to 4 times with 1.5 s gap (webhook usually arrives within 2 s of Snap success).
    const fetchStatusWithRetry = (retriesLeft: number) => {
      if (!bookingCode) { setUi('success'); return; }
      axios.get(`/api/customer/booking/${bookingCode}/payment-status`)
        .then((res) => {
          if (res.data.success) {
            const fresh = res.data.data as PaymentStatus;
            setStatus(fresh);
            if (fresh.email_data || retriesLeft <= 0) {
              setUi('success');
            } else {
              setTimeout(() => fetchStatusWithRetry(retriesLeft - 1), 1500);
            }
          } else {
            setUi('success'); // non-blocking — still show success even if fetch fails
          }
        })
        .catch(() => setUi('success'));
    };

    try {
      snap.pay(status.snap_token, {
        onSuccess: () => {
          // Don't setUi('success') immediately — fetch fresh status first to get email_data
          fetchStatusWithRetry(4);
        },
        onPending: () => setUi('pending'),
        onError: () => {
          // Don't auto-retry here — send to PaymentErrorPage which handles retry
          window.location.href = `/booking/payment-error?code=${bookingCode}`;
        },
        onClose: () => {
          // User closed popup — show fallback CTA so they can re-open
          hasFired.current = false;
          setUi('midtrans_ready');
        },
      });
    } catch {
      setUi('midtrans_ready');
    }
  }, [ui, snapLoaded, status, bookingCode]);

  // ─── Handlers ─────────────────────────────────────────────────
  const reopenSnap = () => {
    if (!status?.snap_token) return;
    hasFired.current = false;
    setUi('midtrans_opening');
  };

  const goBack = () => {
    if (status?.booking_page_url) {
      window.location.href = status.booking_page_url;
    } else {
      window.history.back();
    }
  };

  // ─── Render ───────────────────────────────────────────────────

  if (ui === 'loading') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground text-sm">Memuat informasi pembayaran...</p>
      </div>
    );
  }

  if (ui === 'midtrans_opening') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground text-sm">Membuka jendela pembayaran...</p>
        <button
          onClick={reopenSnap}
          className="text-xs text-primary underline underline-offset-2 mt-2"
        >
          Tidak muncul? Klik di sini
        </button>
      </div>
    );
  }

  if (ui === 'midtrans_ready') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-background p-6">
        <CreditCard className="h-14 w-14 text-primary" />
        <div className="text-center space-y-2">
          <h1 className="text-xl font-bold text-foreground">Selesaikan Pembayaran</h1>
          <p className="text-sm text-muted-foreground max-w-xs">
            Jendela pembayaran siap dibuka. Klik tombol di bawah untuk melanjutkan.
          </p>
        </div>
        <Button size="lg" onClick={reopenSnap} className="w-full max-w-xs">
          Lanjutkan Pembayaran
        </Button>
        <button onClick={goBack} className="text-xs text-muted-foreground underline">
          Kembali ke halaman booking
        </button>
      </div>
    );
  }

  if (ui === 'xendit_ready') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-background p-6">
        <CreditCard className="h-14 w-14 text-primary" />
        <div className="text-center space-y-2">
          <h1 className="text-xl font-bold text-foreground">Selesaikan Pembayaran</h1>
          <p className="text-sm text-muted-foreground max-w-xs">
            Anda akan diarahkan ke halaman pembayaran aman. Pastikan koneksi internet stabil.
          </p>
        </div>
        <Button
          size="lg"
          onClick={() => { window.location.href = status!.invoice_url!; }}
          className="w-full max-w-xs"
        >
          Lanjutkan ke Pembayaran
        </Button>
        <button onClick={goBack} className="text-xs text-muted-foreground underline">
          Kembali ke halaman booking
        </button>
      </div>
    );
  }

  if (ui === 'success') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background p-6">
        <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center">
          <svg className="w-8 h-8 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-foreground">Pembayaran Berhasil</h1>
        <p className="text-sm text-muted-foreground">
          Booking kode: <span className="font-mono font-medium">{bookingCode}</span>
        </p>
        <p className="text-xs text-muted-foreground max-w-xs text-center">
          Tim kami akan segera memproses booking Anda. Konfirmasi akan dikirim via WhatsApp.
        </p>
      </div>
    );
  }

  if (ui === 'pending') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background p-6">
        <Loader2 className="h-10 w-10 text-warning animate-spin" />
        <h1 className="text-xl font-bold text-foreground">Pembayaran Diproses</h1>
        <p className="text-sm text-muted-foreground max-w-xs text-center">
          Pembayaran sedang diverifikasi. Konfirmasi akan dikirim via WhatsApp setelah selesai.
        </p>
        <p className="text-xs text-muted-foreground font-mono">{bookingCode}</p>
      </div>
    );
  }

  // ui === 'error' or 'failed'
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-background p-6">
      <AlertCircle className="h-12 w-12 text-destructive" />
      <div className="text-center space-y-2">
        <h1 className="text-xl font-bold text-foreground">Terjadi Masalah</h1>
        <p className="text-sm text-muted-foreground max-w-xs">
          {errorMsg || 'Pembayaran tidak dapat diselesaikan saat ini.'}
        </p>
      </div>
      <Button variant="outline" onClick={goBack} className="max-w-xs w-full">
        Kembali ke Halaman Booking
      </Button>
    </div>
  );
}
