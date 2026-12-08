import axios from 'axios';
import { useEffect, useRef, useState } from 'react';
import { BookingPayload, PaymentStatus, clearPendingStorage } from './useBookingCreation';

interface UseStatusPollingOptions {
  transferSubmitted: boolean;
  bookingPayload: BookingPayload | null;
  isMountedRef: React.RefObject<boolean>;
  onApproved: (data: any) => void;
  onRejected: (data: any) => void;
}

export function useStatusPolling({
  transferSubmitted,
  bookingPayload,
  isMountedRef,
  onApproved,
  onRejected,
}: UseStatusPollingOptions) {
  const [pollError, setPollError] = useState('');
  const intervalIdRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!isMountedRef.current) return;
    if (!transferSubmitted || !bookingPayload?.booking_code) return;

    // Clear any existing interval first
    if (intervalIdRef.current) {
      clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }

    const pollStatus = async (): Promise<void> => {
      if (!isMountedRef.current) return;

      try {
        const response = await axios.get(
          `/api/customer/booking/${bookingPayload.booking_code}/status`
        );
        if (!isMountedRef.current) return;

        if (response.data.success) {
          const data = response.data.data;
          if (!isMountedRef.current) return;

          if (data.status === 'approved') {
            if (intervalIdRef.current) {
              clearInterval(intervalIdRef.current);
              intervalIdRef.current = null;
            }
            clearPendingStorage(bookingPayload.booking_code);
            onApproved(data);
          } else if (data.status === 'rejected') {
            if (intervalIdRef.current) {
              clearInterval(intervalIdRef.current);
              intervalIdRef.current = null;
            }
            onRejected(data);
          }
        }
      } catch (err: any) {
        console.error('Poll error:', err);
        if (isMountedRef.current) {
          setPollError('Gagal memeriksa status booking. Silakan refresh halaman.');
        }
      }
    };

    // Poll every 5 seconds
    intervalIdRef.current = setInterval(pollStatus, 5000);

    return () => {
      if (intervalIdRef.current) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }
    };
  }, [transferSubmitted, bookingPayload?.booking_code, onApproved, onRejected]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalIdRef.current) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }
    };
  }, []);

  return { pollError, setPollError };
}
