import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Step4Template } from './templates';
import { useBookingCreation, clearPendingStorage } from './hooks/useBookingCreation';
import { useStatusPolling } from './hooks/useStatusPolling';
import { useTransferSubmission } from './hooks/useTransferSubmission';

// Type definitions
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
  date_available: boolean;
  admin_id: number | null;
  admin_name: string | null;
  admin_whatsapp?: string | null;
  booking_rules_accepted: boolean;
  terms_accepted: boolean;
  country_code: string;
  phone_valid: boolean | null;
  pricing_breakdown: any;
  price_summary: any;
  calculation_log: any;
  accessDenied?: boolean;
  tanggal_dp?: string | null;
  tanggal_pelunasan?: string | null;
}

interface FormContents {
  step1?: Record<string, string>;
  step2?: Record<string, string>;
  step3?: Record<string, string>;
  step4?: Record<string, string>;
  buttons?: Record<string, string>;
  terms?: {
    title?: string;
    content?: string;
  };
  [key: string]: any;
}

interface BookingConfig {
  /** True if any online payment gateway is configured for this booking link. */
  online_payment_available?: boolean;
  transfer_enabled?: boolean;
  dp_enabled?: boolean;
  dp_auto_calculate?: boolean;
  bank_account?: {
    bank_name: string;
    account_name: string;
    account_number: string;
  } | null;
  /**
   * Convenience field from backend:
   * 'gateway'  = only online payment available
   * 'manual'   = only bank transfer available
   * 'both'     = customer can choose either
   * 'none'     = no payment method (should not happen in production)
   */
  payment_method_mode?: 'gateway' | 'manual' | 'both' | 'none';
}

interface Step4ConfirmationProps {
  formData: FormData;
  contents: FormContents;
  bookingConfig?: BookingConfig;
  onPrevious: () => void;
  onBookingSuccess: (bookingData: any) => void;
  updateFormData: (updates: Partial<FormData>) => void;
}

const Step4Confirmation: React.FC<Step4ConfirmationProps> = ({
  formData,
  contents,
  bookingConfig,
  onPrevious,
  onBookingSuccess,
  updateFormData,
}) => {
  const navigate = useNavigate();
  const [showTerms, setShowTerms] = useState(false);

  // payment_method_mode is ADMIN-CONFIGURED at link/pricing creation time.
  // Customer does NOT choose — the admin decided when creating the booking link.
  const paymentMethodMode = bookingConfig?.payment_method_mode
    ?? (bookingConfig?.online_payment_available ? 'gateway' : (bookingConfig?.transfer_enabled ? 'manual' : 'none'));

  // Rejection data states
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);
  const [rejectionNote, setRejectionNote] = useState<string | null>(null);
  const [requiredAmount, setRequiredAmount] = useState<number | null>(null);
  const [paidAmount, setPaidAmount] = useState<number | null>(null);
  const [canResubmit, setCanResubmit] = useState(false);

  // Track if component is mounted
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // --- Booking Creation Hook ---
  const booking = useBookingCreation(formData, isMountedRef);

  // Fetch authoritative payment terms from backend when Step4 mounts
  useEffect(() => {
    booking.fetchPaymentTerms();
    // Re-fetch if payment type or dp amount changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.payment_type, formData.dp_amount, formData.checkin_date]);

  // --- Transfer Submission Hook ---
  const transfer = useTransferSubmission({
    formData,
    bookingPayload: booking.bookingPayload,
    setBookingPayload: booking.setBookingPayload,
    isMountedRef,
    createBookingIfPending: async () => {
      const bookingData = booking.buildBookingData();
      const { default: axios } = await import('axios');
      const createResponse = await axios.post('/api/customer/booking/create', bookingData);
      if (!isMountedRef.current) return null;
      if (!createResponse.data.success) {
        if (isMountedRef.current) {
          booking.setError(createResponse.data.message || 'Gagal membuat booking.');
        }
        return null;
      }
      return createResponse.data.data || {};
    },
    remainingPayment: booking.remainingPayment,
    bankAccount: bookingConfig?.bank_account ?? null,
  });

  // --- Status Polling Hook ---
  const onApproved = useCallback(
    (data: any) => {
      if (!isMountedRef.current) return;
      transfer.setTransferSubmitted(false);
      transfer.setShowTransferModal(false);
      booking.setPaymentStatus('confirmed');

      queueMicrotask(() => {
        if (!isMountedRef.current) return;
        onBookingSuccess({
          ...booking.bookingPayload,
          ...data,
          payment_status: 'confirmed',
        });
      });
    },
    [booking.bookingPayload, onBookingSuccess]
  );

  const onRejected = useCallback(
    (data: any) => {
      if (!isMountedRef.current) return;
      setRejectionReason(data.rejection_reason || null);
      setRejectionNote(data.rejection_note || null);
      setRequiredAmount(data.required_amount || null);
      setPaidAmount(data.paid_amount || null);
      setCanResubmit(data.can_resubmit || false);

      booking.setPaymentStatus('failed');

      let errorMessage = 'Booking Anda ditolak.';
      if (data.rejection_reason === 'payment_mismatch') {
        errorMessage = 'Jumlah pembayaran tidak sesuai. Silakan lengkapi pembayaran Anda.';
      } else if (data.rejection_reason === 'data_mismatch') {
        errorMessage = 'Data yang Anda kirimkan tidak sesuai. Silakan hubungi admin.';
      }
      if (data.rejection_note) {
        errorMessage += ` Catatan: ${data.rejection_note}`;
      }
      booking.setError(errorMessage);
    },
    []
  );

  const { pollError } = useStatusPolling({
    transferSubmitted: transfer.transferSubmitted,
    bookingPayload: booking.bookingPayload,
    isMountedRef,
    onApproved,
    onRejected,
  });

  // --- Main Submit Handler ---
  // Routes to transfer flow or gateway flow based on ADMIN-CONFIGURED payment_method_mode.
  // Customer does not choose — the admin already decided when creating the booking link.
  const handleSubmit = async (): Promise<void> => {
    booking.setLoading(true);
    booking.setError('');

    const transferEnabled      = bookingConfig?.transfer_enabled        ?? false;
    const onlineGatewayEnabled = bookingConfig?.online_payment_available ?? false;

    // ── Manual transfer path ──────────────────────────────────────────────────
    // Admin set payment_gateway = 'manual' on the link/pricing.
    if (paymentMethodMode === 'manual' || (transferEnabled && !onlineGatewayEnabled)) {
      if (!isMountedRef.current) return;

      // If we already have a booking code (from a previous attempt), keep it.
      // Otherwise mark as pending — booking is created inside submitTransferInfo.
      booking.setBookingPayload({
        ...(booking.bookingPayload ?? {}),
        _pending: !booking.bookingPayload?.booking_code,
        transfer_enabled: true,
      });

      transfer.setShowTransferModal(true);
      transfer.initTransferAmount();

      if (isMountedRef.current) booking.setLoading(false);
      return;
    }

    // ── Gateway path ──────────────────────────────────────────────────────────
    // Admin set payment_gateway = 'midtrans' or 'xendit'.
    try {
      const payload = await booking.createBooking();
      if (!isMountedRef.current || !payload) return;

      const bookingCode = payload.booking_code;

      // Case: No payment needed
      if (payload.skip_payment || (!onlineGatewayEnabled && !transferEnabled)) {
        clearPendingStorage(bookingCode);
        queueMicrotask(() => {
          if (isMountedRef.current) {
            onBookingSuccess({ ...payload, payment_status: 'skipped' });
          }
        });
        return;
      }

      // Case: Response says transfer only (edge case — gateway config changed after form load)
      const responseTransferOnly = !payload.midtrans_enabled && !payload.xendit_enabled && payload.transfer_enabled;
      if (responseTransferOnly) {
        if (!isMountedRef.current) return;
        transfer.setShowTransferModal(true);
        transfer.initTransferAmount();
        return;
      }

      // Case: Xendit — invoice_url → redirect directly
      if (payload.invoice_url) {
        clearPendingStorage(bookingCode);
        window.location.replace(payload.invoice_url);
        return;
      }

      // Case: Midtrans / unknown → go through /booking/pay (handles Snap popup)
      if (bookingCode) {
        clearPendingStorage(bookingCode);
        // replace: true removes the form from history stack — pressing Back won't return to form
        navigate(`/booking/pay?code=${bookingCode}`, { replace: true });
        return;
      }

      // Fallback — should never happen
      booking.setError('Booking berhasil dibuat. Silakan cek status pembayaran Anda.');

    } catch (error: any) {
      console.error('Booking error:', error);
      if (isMountedRef.current) {
        booking.setError(error.response?.data?.message || 'Terjadi kesalahan saat membuat booking. Silakan coba lagi.');
      }
    } finally {
      if (isMountedRef.current) booking.setLoading(false);
    }
  };

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Bundle all TransferModal props into one object for the template
  const transferModalProps = {
    bookingPayload:       booking.bookingPayload,
    bankDetails:          transfer.bankDetails,
    contents,
    payerName:            transfer.payerName,
    setPayerName:         transfer.setPayerName,
    payerBank:            transfer.payerBank,
    setPayerBank:         transfer.setPayerBank,
    transferAmount:       transfer.transferAmount,
    setTransferAmount:    transfer.setTransferAmount,
    transferFilePreview:  transfer.transferFilePreview,
    onTransferFileChange: transfer.onTransferFileChange,
    transferDate:         transfer.transferDate,
    setTransferDate:      transfer.setTransferDate,
    transferReference:    transfer.transferReference,
    setTransferReference: transfer.setTransferReference,
    transferSubmitted:    transfer.transferSubmitted,
    loading:              booking.loading,
    error:                booking.error,
    pollError,
    submitTransferInfo:   () =>
      transfer.submitTransferInfo(
        booking.setLoading,
        booking.setError,
        booking.setPaymentStatus,
        () => {}
      ),
    paymentType:     formData.payment_type,
    dpAmount:        formData.dp_amount,
    dpDate:          formData.tanggal_dp,
    paymentStatus:   booking.paymentStatus,
    rejectionReason,
    rejectionNote,
    requiredAmount,
    paidAmount,
    canResubmit,
  };

  return (
    <Step4Template
      mode='customer'
      contents={contents}
      data={{
        ...(formData as any),
        villa: formData.villa,
        terms_accepted: formData.terms_accepted,
      }}
      errors={booking.error ? { submit: booking.error } : {}}
      termsAccepted={formData.terms_accepted || false}
      onTermsChange={accepted => updateFormData({ terms_accepted: accepted })}
      onSubmit={handleSubmit}
      onPrevious={onPrevious}
      isLoading={booking.loading}

      // Payment terms from backend
      tanggalPelunasan={booking.paymentTerms?.tanggal_pelunasan ?? null}
      remainingPayment={booking.remainingPayment}
      bookingPayload={booking.bookingPayload}
      paymentStatus={booking.paymentStatus}
      onRetryPayment={undefined}

      // Transfer modal
      showTransferModal={transfer.showTransferModal}
      onCloseTransferModal={() => transfer.setShowTransferModal(false)}
      transferModalProps={transferModalProps}

      // Terms modal
      showTermsModal={showTerms}
      onOpenTermsModal={() => setShowTerms(true)}
      onCloseTermsModal={() => setShowTerms(false)}

      formatDate={formatDate}
      snapRedirectUrl={null}
    />
  );
};

export default Step4Confirmation;
