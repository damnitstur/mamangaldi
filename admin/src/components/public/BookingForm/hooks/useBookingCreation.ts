import axios from 'axios';
import { useMemo, useState } from 'react';

interface FormData {
  villa_id: string | number | null;
  villa: any;
  checkin_date: string;
  checkout_date: string;
  capacity: number;
  guest_name: string;
  customer_whatsapp: string;
  customer_email: string;
  payment_type: string;
  dp_amount: string | number;
  total_price: number;
  total_nights: number;
  admin_id: number | null;
  admin_name: string | null;
  admin_whatsapp?: string | null;
  calculation_log: any;
  [key: string]: any;
}

export interface BookingPayload {
  booking_code?: string;
  snap_token?: string;
  whatsapp_url?: string;
  transfer_enabled?: boolean;
  midtrans_enabled?: boolean;
  total_price?: number;
  _pending?: boolean;
  [key: string]: any;
}

/** Payment terms returned by the backend calculate-payment-terms endpoint */
export interface PaymentTerms {
  payment_type: 'down_payment' | 'full_payment';
  total_price: number;
  dp_amount: number | null;
  kurang_bayar: number;
  /** Settlement deadline in Y-m-d format. null for full_payment */
  tanggal_pelunasan: string | null;
  min_dp_percent: number;
  min_dp_amount: number;
  dp_auto_calculate: boolean;
  days_until_checkin: number;
}

export type PaymentStatus = 'paid' | 'pending' | 'failed' | 'confirmed' | 'skipped' | null;

const STORAGE_KEY_PENDING = 'booking_pending';

export function clearPendingStorage(bookingCode: string | null | undefined): void {
  try {
    if (!bookingCode) return;
    localStorage.removeItem(STORAGE_KEY_PENDING);
    localStorage.removeItem(`booking_${bookingCode}`);
  } catch {
    // ignore
  }
}

export function useBookingCreation(
  formData: FormData,
  isMountedRef: React.RefObject<boolean>,
) {
  const [bookingPayload, setBookingPayload] = useState<BookingPayload | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  /** Authoritative payment terms from the backend — never calculated on the frontend */
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerms | null>(null);
  const [paymentTermsLoading, setPaymentTermsLoading] = useState(false);

  /**
   * Remaining payment derived from server-side payment terms.
   * Falls back to a simple local diff only if paymentTerms haven't loaded yet
   * (e.g., while the fetch is in flight).
   */
  const remainingPayment = useMemo(() => {
    if (paymentTerms) return paymentTerms.kurang_bayar;
    const pt = formData.payment_type;
    if ((pt === 'dp' || pt === 'down_payment') && formData.dp_amount) {
      return formData.total_price - Number(formData.dp_amount);
    }
    return 0;
  }, [paymentTerms, formData.payment_type, formData.dp_amount, formData.total_price]);

  /**
   * Fetch authoritative payment terms from the backend.
   * Must be called when the user enters Step4 so that tanggal_pelunasan
   * and DP rules are validated server-side, never guessed by the client.
   */
  const fetchPaymentTerms = async (): Promise<PaymentTerms | null> => {
    if (!formData.checkin_date || !formData.payment_type || !formData.total_price) return null;
    if (!isMountedRef.current) return null;

    setPaymentTermsLoading(true);
    try {
      const response = await axios.post('/api/customer/booking/calculate-payment-terms', {
        checkin_date:  formData.checkin_date,
        payment_type:  formData.payment_type,
        total_price:   formData.total_price,
        dp_amount:     formData.dp_amount || null,
      });

      if (!isMountedRef.current) return null;

      if (response.data.success) {
        const terms: PaymentTerms = response.data.data;
        setPaymentTerms(terms);
        return terms;
      }
    } catch (err) {
      console.error('[useBookingCreation] fetchPaymentTerms failed', err);
    } finally {
      if (isMountedRef.current) setPaymentTermsLoading(false);
    }
    return null;
  };

  /** Build the booking payload — all date logic is handled by the backend */
  const buildBookingData = () => ({
    villa_id:            formData.villa_id,
    guest_name:          formData.guest_name,
    customer_whatsapp:   formData.customer_whatsapp,
    customer_email:      formData.customer_email,
    checkin_date:        formData.checkin_date,
    checkout_date:       formData.checkout_date,
    capacity:            formData.capacity,
    payment_type:        formData.payment_type,
    dp_amount:           formData.dp_amount || 0,
    total_price:         formData.total_price,
    admin_id:            formData.admin_id,
    admin_name:          formData.admin_name,
    admin_whatsapp:      formData.admin_whatsapp,
    calculation_log:     formData.calculation_log,
    ref:                 formData.source_ref,
    fixed_pricing_id:    formData.fixed_pricing_id,
  });

  /** Create booking via API. Returns the payload or null on failure. */
  const createBooking = async (): Promise<BookingPayload | null> => {
    const bookingData = buildBookingData();

    // Deduplication: reuse existing booking if already created
    if (bookingPayload?.booking_code && !bookingPayload?._pending) {
      return bookingPayload;
    }

    const response = await axios.post('/api/customer/booking/create', bookingData);
    if (!isMountedRef.current) return null;

    if (response.data.success) {
      const payload = response.data.data || {};
      setBookingPayload(payload);

      // Sync payment terms from booking creation response (most authoritative)
      if (payload.tanggal_pelunasan !== undefined) {
        setPaymentTerms(prev => prev
          ? {
              ...prev,
              tanggal_pelunasan: payload.tanggal_pelunasan,
              dp_amount:   payload.dp_amount   ?? prev.dp_amount,
              kurang_bayar: payload.kurang_bayar ?? prev.kurang_bayar,
            }
          : null
        );
      }

      try {
        if (payload.booking_code) {
          localStorage.setItem(STORAGE_KEY_PENDING, payload.booking_code);
          localStorage.setItem(
            `booking_${payload.booking_code}`,
            JSON.stringify({
              booking: payload,
              payerName: '',
              payerBank: '',
              transferAmount: '',
              transferDate: '',
              transferReference: '',
              transferSubmitted: false,
            })
          );
        }
      } catch {
        // ignore
      }

      return payload;
    }

    if (isMountedRef.current) {
      setError(response.data.message || 'Gagal membuat booking.');
    }
    return null;
  };

  return {
    bookingPayload,
    setBookingPayload,
    paymentStatus,
    setPaymentStatus,
    loading,
    setLoading,
    error,
    setError,
    remainingPayment,
    paymentTerms,
    paymentTermsLoading,
    fetchPaymentTerms,
    buildBookingData,
    createBooking,
  };
}
