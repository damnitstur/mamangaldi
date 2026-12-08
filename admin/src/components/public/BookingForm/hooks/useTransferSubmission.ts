import axios from 'axios';
import React, { useEffect, useState } from 'react';
import { BookingPayload } from './useBookingCreation';

interface FormData {
  payment_type: string;
  dp_amount: string | number;
  total_price: number;
  [key: string]: any;
}

const STORAGE_KEY_PENDING = 'booking_pending';

interface BankAccount {
  bank_name: string;
  account_name: string;
  account_number: string;
}

interface UseTransferSubmissionOptions {
  formData: FormData;
  bookingPayload: BookingPayload | null;
  setBookingPayload: (payload: BookingPayload | null) => void;
  isMountedRef: React.RefObject<boolean>;
  createBookingIfPending: () => Promise<BookingPayload | null>;
  remainingPayment: number;
  bankAccount?: BankAccount | null; // from getConfig() API
}

export function useTransferSubmission({
  formData,
  bookingPayload,
  setBookingPayload,
  isMountedRef,
  createBookingIfPending,
  remainingPayment,
  bankAccount,
}: UseTransferSubmissionOptions) {
  const [payerName, setPayerName] = useState('');
  const [payerBank, setPayerBank] = useState(bankAccount?.bank_name || '');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDate, setTransferDate] = useState('');
  const [transferReference, setTransferReference] = useState('');
  const [transferFile, setTransferFile] = useState<File | null>(null);
  const [transferFilePreview, setTransferFilePreview] = useState<string | null>(null);
  const [transferSubmitted, setTransferSubmitted] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [restoredFromStorage, setRestoredFromStorage] = useState(false);

  // bankDetails derived from config API — no hardcoded values
  const bankDetails = bankAccount
    ? { bank: bankAccount.bank_name, accountName: bankAccount.account_name, accountNumber: bankAccount.account_number }
    : null;

  const onTransferFileChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const f = e.target.files?.[0] ?? null;
    setTransferFile(f);
    if (f && f.type.startsWith('image/')) {
      setTransferFilePreview(URL.createObjectURL(f));
    } else {
      setTransferFilePreview(null);
    }
  };

  /**
   * Set transfer amount based on payment type.
   * Handles both 'dp'/'down_payment' and 'full'/'full_payment' variants
   * since the form and the API use slightly different strings.
   */
  const initTransferAmount = (): void => {
    const pt = formData.payment_type;
    const isDP   = pt === 'dp' || pt === 'down_payment';
    const isFull = pt === 'full' || pt === 'full_payment';

    if (isDP && formData.dp_amount) {
      setTransferAmount(Number(formData.dp_amount).toString());
    } else if (isFull && formData.total_price) {
      setTransferAmount(Number(formData.total_price).toString());
    } else if (remainingPayment) {
      setTransferAmount(remainingPayment.toString());
    }
  };

  /** Restore pending transfer from localStorage on mount */
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const currentRef = urlParams.get('ref');

      const pendingCode = localStorage.getItem(STORAGE_KEY_PENDING);
      if (pendingCode) {
        const raw = localStorage.getItem(`booking_${pendingCode}`);
        if (raw) {
          const parsed = JSON.parse(raw);

          if (parsed?.ref && currentRef && parsed.ref !== currentRef) {
            localStorage.removeItem(STORAGE_KEY_PENDING);
            localStorage.removeItem(`booking_${pendingCode}`);
            return;
          }

          if (parsed?.booking && isMountedRef.current) {
            setBookingPayload(parsed.booking);
            setPayerName(parsed.payerName || '');
            setPayerBank(parsed.payerBank || payerBank);
            setTransferAmount(parsed.transferAmount || '');
            setTransferDate(parsed.transferDate || '');
            setTransferReference(parsed.transferReference || '');
            setTransferSubmitted(Boolean(parsed.transferSubmitted));

            const transferEnabled = parsed.booking?.transfer_enabled ?? true;
            if (Boolean(parsed.transferSubmitted) && transferEnabled) {
              setShowTransferModal(true);
            }

            setRestoredFromStorage(true);
          }
        }
      }
    } catch {
      // ignore JSON errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Persist transfer draft to localStorage */
  useEffect(() => {
    if (!isMountedRef.current) return;
    const bookingCode = bookingPayload?.booking_code;
    if (!bookingCode) return;

    try {
      const urlParams = new URLSearchParams(window.location.search);
      const currentRef = urlParams.get('ref');

      const stored = {
        booking: bookingPayload,
        ref: currentRef,
        payerName,
        payerBank,
        transferAmount,
        transferDate,
        transferReference,
        transferSubmitted: Boolean(transferSubmitted),
      };
      localStorage.setItem(STORAGE_KEY_PENDING, bookingCode);
      localStorage.setItem(`booking_${bookingCode}`, JSON.stringify(stored));
    } catch {
      // ignore
    }
  }, [
    bookingPayload?.booking_code,
    payerName,
    payerBank,
    transferAmount,
    transferDate,
    transferReference,
    transferSubmitted,
  ]);

  /** Validate and submit transfer info */
  const submitTransferInfo = async (
    setLoading: (v: boolean) => void,
    setError: (v: string) => void,
    setPaymentStatus: (v: any) => void,
    setPollError: (v: string) => void,
  ): Promise<void> => {
    if (!isMountedRef.current) return;
    setLoading(true);
    setError('');

    let createdBooking: BookingPayload | null = null;

    try {
      const trimmedPayerName = payerName?.trim();
      const trimmedPayerBank = payerBank?.trim();
      const trimmedTransferAmount = transferAmount?.toString().trim();
      const trimmedTransferDate = transferDate?.trim();

      // Validate required fields
      const missingFields: string[] = [];
      if (!trimmedPayerName) missingFields.push('Nama pemilik rekening');
      if (!trimmedPayerBank) missingFields.push('Bank pengirim');
      if (!trimmedTransferAmount) missingFields.push('Nominal transfer');
      if (!trimmedTransferDate) missingFields.push('Tanggal transfer');
      if (!transferFile) missingFields.push('Bukti transfer');

      if (missingFields.length > 0) {
        if (isMountedRef.current) {
          setError(`Mohon lengkapi semua informasi transfer yang wajib diisi: ${missingFields.join(', ')}.`);
          setLoading(false);
        }
        return;
      }

      // Validate transfer amount
      let finalTransferAmount = trimmedTransferAmount;
      const pt2 = formData.payment_type;
      const isDP2   = pt2 === 'dp' || pt2 === 'down_payment';
      const isFull2 = pt2 === 'full' || pt2 === 'full_payment';

      if (isDP2 && formData.dp_amount) {
        finalTransferAmount = Number(formData.dp_amount).toString();
      } else if (isFull2 && formData.total_price) {
        finalTransferAmount = Number(formData.total_price).toString();
      }

      const transferAmountNum = parseFloat(finalTransferAmount);
      if (isNaN(transferAmountNum) || transferAmountNum <= 0) {
        setError('Nominal transfer harus berupa angka yang valid dan lebih dari 0.');
        setLoading(false);
        return;
      }

      const currencyFormat = (amount: number) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);

      // Validate against expected amounts
      if (isDP2 && formData.dp_amount) {
        const dpAmountNum = parseFloat(formData.dp_amount.toString());
        if (Math.abs(transferAmountNum - dpAmountNum) > 1) {
          setError(`Nominal transfer harus sesuai dengan jumlah DP: ${currencyFormat(dpAmountNum)}`);
          setLoading(false);
          return;
        }
      } else if (isFull2) {
        const totalPriceNum = parseFloat(formData.total_price.toString());
        if (totalPriceNum > 0 && Math.abs(transferAmountNum - totalPriceNum) > 1) {
          setError(`Nominal transfer harus sesuai dengan total harga: ${currencyFormat(totalPriceNum)}`);
          setLoading(false);
          return;
        }
      }

      // Create booking if it's still pending
      if (bookingPayload?._pending) {
        createdBooking = await createBookingIfPending();
        if (!isMountedRef.current) return;
        if (!createdBooking) {
          setLoading(false);
          return;
        }
        setBookingPayload({ ...createdBooking, _pending: false });
      }

      const bookingCode = createdBooking?.booking_code || bookingPayload?.booking_code;
      if (!bookingCode) {
        if (isMountedRef.current) {
          setError('Tidak ada booking yang ditemukan untuk dikaitkan dengan transfer');
          setLoading(false);
        }
        return;
      }

      const form = new FormData();
      form.append('payer_name', trimmedPayerName);
      form.append('payer_bank', trimmedPayerBank);
      form.append('transfer_amount', finalTransferAmount);
      form.append('transfer_date', trimmedTransferDate);
      form.append('transfer_reference', transferReference?.trim() || '');
      if (transferFile) {
        form.append('transfer_proof', transferFile);
      }

      const resp = await axios.post(`/api/customer/booking/${bookingCode}/transfer`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (!isMountedRef.current) return;

      if (resp.data.success) {
        if (!isMountedRef.current) return;
        setPaymentStatus('pending');

        const newBooking = resp.data.data ?? createdBooking ?? bookingPayload;
        setBookingPayload({ ...(newBooking || {}), _pending: false });
        setTransferSubmitted(true);
        setPollError('');

        // Persist to localStorage
        try {
          if (newBooking?.booking_code) {
            localStorage.setItem(STORAGE_KEY_PENDING, newBooking.booking_code);
            localStorage.setItem(
              `booking_${newBooking.booking_code}`,
              JSON.stringify({
                booking: newBooking,
                payerName,
                payerBank,
                transferAmount,
                transferDate,
                transferReference,
                transferSubmitted: true,
              })
            );
          }
        } catch {
          // ignore
        }
      } else {
        if (isMountedRef.current) {
          setError(resp.data.message || 'Gagal mengirim informasi transfer');
        }
      }
    } catch (err: any) {
      console.error('Transfer submit error', err);
      if (isMountedRef.current) {
        setError(err.response?.data?.message || 'Gagal mengirim informasi transfer');
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  return {
    payerName, setPayerName,
    payerBank, setPayerBank,
    transferAmount, setTransferAmount,
    transferDate, setTransferDate,
    transferReference, setTransferReference,
    transferFile,
    transferFilePreview,
    transferSubmitted, setTransferSubmitted,
    showTransferModal, setShowTransferModal,
    restoredFromStorage,
    bankDetails,
    onTransferFileChange,
    initTransferAmount,
    submitTransferInfo,
  };
}
