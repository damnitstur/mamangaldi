import { useFormText } from '@/hooks/useFormText';
import transferModalContent from '@/locales/transfer-modal.json';
import { useEffect, useRef, useState } from 'react';
import { TransferModalTemplate } from './templates';

/**
 * TransferModal Component
 *
 * Modal dialog untuk menginput informasi pembayaran transfer bank.
 * Komponen ini menampilkan detail rekening tujuan dan form untuk mengisi
 * informasi transfer dari customer.
 *
 * Features:
 * - Display bank account details (destination)
 * - Input transfer information form
 * - File upload for transfer proof
 * - Form validation and error handling
 * - Submission status tracking
 *
 * @param {boolean} isOpen - Modal visibility state
 * @param {function} onClose - Callback untuk menutup modal
 * @param {object} bookingPayload - Data booking yang dibuat
 * @param {object} bankDetails - Detail rekening tujuan (bank, accountName, accountNumber)
 * @param {object} contents - Dynamic content dari admin panel (optional)
 * @param {string} payerName - Nama pemilik rekening pengirim
 * @param {function} setPayerName - State setter untuk payerName
 * @param {string} payerBank - Nama bank pengirim
 * @param {function} setPayerBank - State setter untuk payerBank
 * @param {string|number} transferAmount - Nominal yang ditransfer
 * @param {function} setTransferAmount - State setter untuk transferAmount
 * @param {string} transferFilePreview - Preview URL untuk file bukti transfer
 * @param {function} onTransferFileChange - Handler untuk perubahan file upload
 * @param {string} transferDate - Tanggal transfer dilakukan
 * @param {function} setTransferDate - State setter untuk transferDate
 * @param {string} transferReference - Nomor referensi atau catatan transfer
 * @param {function} setTransferReference - State setter untuk transferReference
 * @param {boolean} transferSubmitted - Status apakah data transfer sudah dikirim
 * @param {boolean} loading - Loading state saat proses submit
 * @param {string} error - Pesan error untuk validasi atau kesalahan
 * @param {string} pollError - Error dari proses polling status pembayaran
 * @param {function} submitTransferInfo - Handler untuk submit informasi transfer
 * @param {string|number} remainingPayment - Sisa pembayaran yang harus dilunasi
 */
const TransferModal = ({
  isOpen,
  onClose,
  bookingPayload,
  bankDetails,
  contents,
  payerName,
  setPayerName,
  payerBank,
  setPayerBank,
  transferAmount,
  setTransferAmount,
  transferFilePreview,
  onTransferFileChange,
  transferDate,
  setTransferDate,
  transferReference,
  setTransferReference,
  transferSubmitted,
  loading,
  error,
  pollError,
  submitTransferInfo,
  remainingPayment,
  paymentType,
  dpAmount,
  dpDate,
  paymentStatus,
  rejectionReason,
  rejectionNote,
  requiredAmount,
  paidAmount,
  canResubmit,
}) => {
  // IMPORTANT: All hooks must be declared BEFORE any early returns
  // This ensures hooks are always called in the same order on every render

  // Track if component is mounted to prevent state updates after unmount
  const isMountedRef = useRef(true);

  // Store timeout IDs for cleanup
  const timeoutIdsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Field-level validation errors
  const [fieldErrors, setFieldErrors] = useState({
    payerName: '',
    payerBank: '',
    transferAmount: '',
    transferDate: '',
    transferFile: '',
  });

  // Set mounted flag on mount and cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      // Clear all pending timeouts
      timeoutIdsRef.current.forEach(timeoutId => clearTimeout(timeoutId));
      timeoutIdsRef.current = [];
    };
  }, []);

  // Auto-set transfer date when modal opens based on payment type
  useEffect(() => {
    // Check if component is still mounted
    if (!isMountedRef.current) return;

    // Only set date when modal opens AND date is empty
    if (isOpen && !transferDate) {
      const today = new Date().toISOString().split('T')[0];

      // Check mounted before state update
      if (!isMountedRef.current) return;

      if (paymentType === 'dp' && dpDate) {
        // Untuk DP, gunakan tanggal DP
        const dpDateStr =
          typeof dpDate === 'string'
            ? dpDate.split('T')[0]
            : new Date(dpDate).toISOString().split('T')[0];

        // Only set if DP date is today or in the past
        if (dpDateStr <= today) {
          setTransferDate(dpDateStr);
        } else {
          // If DP date is in future, use today instead
          setTransferDate(today);
        }
      } else if (paymentType === 'full') {
        // Untuk Full Payment, gunakan hari ini
        setTransferDate(today);
      } else {
        // Fallback: set to today if no specific payment type
        setTransferDate(today);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, paymentType, dpDate]);

  // Auto-set transfer amount when modal opens based on payment type
  useEffect(() => {
    if (!isMountedRef.current) return;

    // Only set amount when modal opens AND amount is empty
    if (isOpen && !transferAmount) {
      if (!isMountedRef.current) return;

      const pt = paymentType;
      const isDP   = pt === 'dp' || pt === 'down_payment';
      const isFull = pt === 'full' || pt === 'full_payment';

      if (isDP && dpAmount) {
        setTransferAmount(Number(dpAmount).toString());
      } else if (isFull && bookingPayload?.total_price) {
        setTransferAmount(Number(bookingPayload.total_price).toString());
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, paymentType, dpAmount, bookingPayload?.total_price]);

  // Clear field errors when values change
  useEffect(() => {
    // Check if component is still mounted
    if (!isMountedRef.current) return;

    if (payerName) {
      setFieldErrors(prev => {
        // Double-check mounted inside setState callback
        if (!isMountedRef.current) return prev;
        return { ...prev, payerName: '' };
      });
    }
  }, [payerName]);

  useEffect(() => {
    // Check if component is still mounted
    if (!isMountedRef.current) return;

    if (payerBank) {
      setFieldErrors(prev => {
        // Double-check mounted inside setState callback
        if (!isMountedRef.current) return prev;
        return { ...prev, payerBank: '' };
      });
    }
  }, [payerBank]);

  useEffect(() => {
    // Check if component is still mounted
    if (!isMountedRef.current) return;

    if (transferAmount) {
      setFieldErrors(prev => {
        // Double-check mounted inside setState callback
        if (!isMountedRef.current) return prev;
        return { ...prev, transferAmount: '' };
      });
    }
  }, [transferAmount]);

  useEffect(() => {
    // Check if component is still mounted
    if (!isMountedRef.current) return;

    if (transferDate) {
      setFieldErrors(prev => {
        // Double-check mounted inside setState callback
        if (!isMountedRef.current) return prev;
        return { ...prev, transferDate: '' };
      });
    }
  }, [transferDate]);

  // State for copy notification
  const [copyNotification, setCopyNotification] = useState(null);

  // Use form text hook
  const { t } = useFormText();

  // Helper to get content with fallback to JSON then t() function
  const getContent = (key: string, fallback = '', params?: Record<string, any>): string => {
    // First try props contents (from admin panel)
    if (contents) {
      const keys = key.split('.');
      let value: any = contents;
      for (const k of keys) {
        value = value?.[k];
        if (!value) break;
      }
      if (value) return value;
    }

    // Then try JSON file content
    const keys = key.split('.');
    let value: any = transferModalContent;
    for (const k of keys) {
      value = value?.[k];
      if (!value) break;
    }
    if (value) {
      // Replace {{placeholders}} with provided params
      if (params) {
        let result = value;
        for (const [param, val] of Object.entries(params)) {
          result = result.replace(`{{${param}}}`, String(val));
        }
        return result;
      }
      return value;
    }

    // Finally fallback to provided fallback string
    return fallback;
  };

  // Copy to clipboard function with modern notification
  const copyToClipboard = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);

      // Show notification from JSON content
      setCopyNotification(getContent('transfer_modal.copy_success', 'Disalin!', { label }));

      // Auto-hide after 2 seconds
      const timeoutId = setTimeout(() => {
        if (isMountedRef.current) {
          setCopyNotification(null);
        }
      }, 2000);
      timeoutIdsRef.current.push(timeoutId);
    } catch (err) {
      console.error('Failed to copy:', err);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setCopyNotification(getContent('transfer_modal.copy_success', 'Disalin!', { label }));
        const timeoutId = setTimeout(() => {
          if (isMountedRef.current) {
            setCopyNotification(null);
          }
        }, 2000);
        timeoutIdsRef.current.push(timeoutId);
      } catch (err) {
        console.error('Fallback copy failed:', err);
        setCopyNotification(getContent('transfer_modal.copy_failed', 'Gagal menyalin'));
        const timeoutId = setTimeout(() => {
          if (isMountedRef.current) {
            setCopyNotification(null);
          }
        }, 2000);
        timeoutIdsRef.current.push(timeoutId);
      }
      document.body.removeChild(textArea);
    }
  };

  // Handler untuk onChange - wrapper untuk state setters
  const handleChange = (field: string, value: any) => {
    if (!isMountedRef.current) return;

    switch (field) {
      case 'payer_name':
        setPayerName(value);
        if (fieldErrors.payerName) {
          setFieldErrors(prev => {
            if (!isMountedRef.current) return prev;
            return { ...prev, payerName: '' };
          });
        }
        break;
      case 'payer_bank':
        setPayerBank(value);
        if (fieldErrors.payerBank) {
          setFieldErrors(prev => {
            if (!isMountedRef.current) return prev;
            return { ...prev, payerBank: '' };
          });
        }
        break;
      case 'transfer_amount':
        setTransferAmount(value);
        if (fieldErrors.transferAmount) {
          setFieldErrors(prev => {
            if (!isMountedRef.current) return prev;
            return { ...prev, transferAmount: '' };
          });
        }
        break;
      case 'transfer_date':
        setTransferDate(value);
        if (fieldErrors.transferDate) {
          setFieldErrors(prev => {
            if (!isMountedRef.current) return prev;
            return { ...prev, transferDate: '' };
          });
        }
        break;
      case 'transfer_reference':
        setTransferReference(value);
        break;
      default:
        break;
    }
  };

  // Handler untuk file upload - wrapper
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isMountedRef.current) return;

    onTransferFileChange(e);
    // Clear error when file is selected
    if (e.target.files && e.target.files.length > 0) {
      setFieldErrors(prev => {
        if (!isMountedRef.current) return prev;
        return { ...prev, transferFile: '' };
      });
    }
  };

  // Handler untuk menutup modal
  // CRITICAL: Prevent closing if transfer is already submitted and waiting for approval
  // This prevents double submission if user closes modal and reopens it
  const handleClose = () => {
    // Allow closing if payment is already approved (paid) or rejected (failed)
    if (paymentStatus === 'paid' || paymentStatus === 'failed') {
      onClose();
      return;
    }

    // DO NOT allow closing if transfer is submitted and still pending
    // User must wait until admin approves or rejects
    if (transferSubmitted && paymentStatus === 'pending') {
      // Show message to user that they must wait
      alert(
        getContent(
          'transfer_modal.alert_waiting_confirmation',
          'Pembayaran Anda sedang menunggu konfirmasi admin. Mohon tunggu hingga pembayaran dikonfirmasi. Jika Anda menutup halaman, Anda dapat kembali nanti dan status akan otomatis terupdate.'
        )
      );
      return; // Prevent closing
    }

    // Allow closing if transfer not yet submitted or no payment status
    onClose();
  };

  // Format currency untuk display
  const formatCurrency = amount => {
    if (!amount) return '';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Early return if modal is not active or no booking payload
  // This MUST be after all hooks are declared
  if (!isOpen || !bookingPayload) {
    return null;
  }

  // Check if transfer is actually enabled from booking payload
  // If transfer_enabled is false, don't show modal
  const transferEnabled = bookingPayload?.transfer_enabled ?? true; // Default to true for backward compatibility
  if (!transferEnabled) {
    return null;
  }

  return (
    <TransferModalTemplate
      mode='customer'
      contents={contents}
      data={{
        payer_name: payerName || '',
        payer_bank: payerBank || '',
        transfer_amount: transferAmount || '',
        transfer_date: transferDate || '',
        transfer_reference: transferReference || '',
      }}
      bankDetails={bankDetails}
      onChange={handleChange}
      onFileChange={handleFileChange}
      filePreview={transferFilePreview}
      errors={fieldErrors}
      onSubmit={submitTransferInfo}
      onCancel={handleClose}
      isSubmitting={loading}
      isSubmitted={transferSubmitted}
      paymentType={paymentType}
      dpAmount={dpAmount}
      totalPrice={bookingPayload?.total_price}
      remainingPayment={remainingPayment}
      error={error}
      pollError={pollError}
      onCopy={copyToClipboard}
      copyNotification={copyNotification}
      paymentStatus={paymentStatus}
      rejectionReason={rejectionReason}
      rejectionNote={rejectionNote}
      requiredAmount={requiredAmount}
      paidAmount={paidAmount}
      canResubmit={canResubmit}
    />
  );
};

export default TransferModal;
