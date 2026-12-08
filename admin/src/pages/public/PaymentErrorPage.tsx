import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useMidtrans } from '@/hooks/useMidtrans';

/**
 * PaymentErrorPage — Silent bridge. NO visible UI.
 *
 * Midtrans redirects here via "Error Payment URL" in dashboard config.
 * Xendit failure_redirect_url juga bisa diarahkan ke sini.
 *
 * Strategy:
 *   1. Extract booking_code dari ?code= atau ?order_id=
 *   2. Fetch GET /booking/{code}/payment-status (stateless — no localStorage)
 *   3. If gateway = midtrans: call retry-payment → open fresh Snap popup
 *   4. If gateway = xendit:   call retry-payment → redirect to fresh invoice_url
 *   5. On any failure: redirect ke booking_page_url dari API response
 *
 * Tidak ada localStorage. Backend adalah source of truth.
 */
export default function PaymentErrorPage() {
  const [params] = useSearchParams();
  const { isLoaded: snapLoaded } = useMidtrans();
  const hasTriedRef = useRef(false);

  // Support both ?code=BK-XXXX (new) and ?order_id=BOOK-... (Midtrans legacy)
  const bookingCode =
    params.get('code') ||
    params.get('order_id')?.replace(/^BOOK-/, '').split('-R')[0] ||
    null;

  const handleError = async () => {
    if (hasTriedRef.current) return;
    hasTriedRef.current = true;

    if (!bookingCode) {
      window.location.href = '/';
      return;
    }

    let bookingPageUrl = '/';

    try {
      // 1. Get authoritative status from backend (no localStorage needed)
      const statusRes = await axios.get(
        `/api/customer/booking/${bookingCode}/payment-status`
      );

      if (!statusRes.data.success) {
        window.location.href = '/';
        return;
      }

      const { payment_gateway, booking_page_url } = statusRes.data.data;
      bookingPageUrl = booking_page_url || '/';

      // 2. Create fresh payment attempt
      const retryRes = await axios.post(
        `/api/customer/booking/${bookingCode}/retry-payment`
      );

      if (!retryRes.data.success) {
        window.location.href = bookingPageUrl;
        return;
      }

      const retryData = retryRes.data.data;

      // 3. Route by gateway
      if (payment_gateway === 'xendit' && retryData.invoice_url) {
        // Xendit: just redirect to the fresh invoice URL
        window.location.href = retryData.invoice_url;
        return;
      }

      if (payment_gateway === 'midtrans' && retryData.snap_token) {
        // Midtrans: open fresh Snap popup
        if (!(window as any).snap) {
          // snap.js not loaded — use redirect URL as fallback
          if (retryData.snap_redirect_url) {
            window.location.href = retryData.snap_redirect_url;
          } else {
            window.location.href = bookingPageUrl;
          }
          return;
        }

        (window as any).snap.pay(retryData.snap_token, {
          onSuccess: () => {
            window.location.href = `/booking/payment-finish?code=${bookingCode}`;
          },
          onPending: () => {
            window.location.href = `/booking/payment-finish?code=${bookingCode}`;
          },
          onError: () => {
            // Don't loop — go back to PaymentRedirectPage for clean retry UX
            hasTriedRef.current = false;
            window.location.href = `/booking/pay?code=${bookingCode}`;
          },
          onClose: () => {
            // User closed — redirect to PaymentRedirectPage where they can retry
            window.location.href = `/booking/pay?code=${bookingCode}`;
          },
        });
        return;
      }

      // Unknown gateway or missing token — go to PaymentRedirectPage
      window.location.href = `/booking/pay?code=${bookingCode}`;

    } catch {
      window.location.href = bookingPageUrl;
    }
  };

  useEffect(() => {
    // For Midtrans: wait for snap.js before proceeding
    // For Xendit: can proceed immediately (no snap needed)
    // We wait a brief moment for snapLoaded regardless — it resolves fast
    if (!bookingCode) {
      window.location.href = '/';
      return;
    }

    // Small delay to let snap.js finish loading
    const timer = setTimeout(() => {
      handleError();
    }, snapLoaded ? 0 : 1500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapLoaded]);

  // Invisible — no visible UI while processing
  return null;
}
