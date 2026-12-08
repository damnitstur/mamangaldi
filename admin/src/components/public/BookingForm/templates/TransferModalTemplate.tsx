import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PriceInput } from '@/components/PriceInput';
import React from 'react';
import type { TransferModalTemplateProps } from './types';

/**
 * Transfer Modal Template
 * Reusable component for both customer booking and editor preview
 */

const TransferModalTemplate: React.FC<TransferModalTemplateProps> = ({
  mode = 'customer',
  contents = {},
  data = {},
  bankDetails = {},
  onChange,
  errors = {},
  onSubmit,
  onCancel,
  isSubmitting = false,
  isSubmitted = false,
  paymentType,
  dpAmount,
  totalPrice,
  remainingPayment,
  onFileChange,
  filePreview,
  onCopy,
  error,
  pollError,
  copyNotification,
  paymentStatus,
  rejectionReason,
  rejectionNote,
  requiredAmount,
  paidAmount,
  canResubmit,
}) => {
  // Local state for resubmit mode
  const [isResubmitting, setIsResubmitting] = React.useState(false);
  const prevSubmittingRef = React.useRef(isSubmitting);

  // Reset resubmit mode after successful resubmission
  // When user submits resubmit form, isSubmitting becomes true, then false when complete
  React.useEffect(() => {
    // If we were submitting (isSubmitting was true) and now it's false, submission completed
    if (isResubmitting && prevSubmittingRef.current && !isSubmitting) {
      // Check if submission was successful (no error means it went through)
      // We wait a tiny bit to allow parent states to update
      const timer = setTimeout(() => {
        setIsResubmitting(false);
      }, 100);
      return () => clearTimeout(timer);
    }
    prevSubmittingRef.current = isSubmitting;
  }, [isSubmitting, isResubmitting]);

  // Helper to get content with fallback
  const getContent = (key: string, fallback = ''): string => {
    if (!contents) return fallback;
    const keys = key.split('.');
    let value: any = contents;
    for (const k of keys) {
      value = value?.[k];
      if (!value) return fallback;
    }
    return value || fallback;
  };

  const isPreview = mode === 'preview';

  // Handle field change
  const handleChange = (field: string, value: any) => {
    if (onChange) {
      onChange(field, value);
    }
  };

  // Format currency
  const formatCurrency = (amount: number): string => {
    if (!amount) return '';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Copy to clipboard handler
  const handleCopy = async (text: string, label: string) => {
    if (onCopy) {
      onCopy(text, label);
    }
  };

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm'
      onClick={isSubmitted ? undefined : onCancel}
      role='dialog'
      aria-modal='true'
      aria-labelledby='transfer-modal-title'
    >
      <div
        className='bg-card rounded-lg shadow-xl max-w-lg w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col'
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className='sticky top-0 bg-card border-b border-border px-6 py-4 rounded-t-lg z-10'>
          <h3 id='transfer-modal-title' className='text-lg font-semibold text-foreground'>
            {isSubmitted
              ? paymentStatus === 'failed'
                ? 'Pembayaran Ditolak'
                : paymentStatus === 'paid'
                  ? 'Pembayaran Dikonfirmasi'
                  : 'Status Pembayaran'
              : getContent('transfer.title', 'Informasi Transfer Bank')}
          </h3>

          {/* Copy Notification Toast */}
          {copyNotification && (
            <div className='absolute top-full left-1/2 transform -translate-x-1/2 mt-2 animate-fade-in'>
              <div className='bg-foreground text-background text-sm px-4 py-2 rounded-lg shadow-lg flex items-center gap-2'>
                <svg className='h-4 w-4 text-green-600' fill='currentColor' viewBox='0 0 20 20'>
                  <path
                    fillRule='evenodd'
                    d='M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z'
                    clipRule='evenodd'
                  />
                </svg>
                <span>{copyNotification}</span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Content */}
        <div className='p-6 space-y-6 overflow-y-auto flex-1'>
          {/* Show form only if not submitted yet */}
          {!isSubmitted && (
            <>
              {/* Bank Account Details Section */}
              <section className='space-y-3'>
                <h4 className='text-sm font-semibold text-foreground'>
                  {getContent('transfer.destination_label', 'Rekening Tujuan Pembayaran')}
                </h4>
                <div className='bg-card rounded-lg p-4 space-y-2 border border-border'>
                  <div className='flex justify-between items-center'>
                    <span className='text-sm text-muted-foreground'>
                      {getContent('transfer.bank_label', 'Nama Bank')}:
                    </span>
                    <span className='text-sm font-semibold text-foreground'>
                      {bankDetails?.bank || '-'}
                    </span>
                  </div>
                  <div className='flex justify-between items-center'>
                    <span className='text-sm text-muted-foreground'>
                      {getContent('transfer.account_name_label', 'Atas Nama')}:
                    </span>
                    <span className='text-sm font-semibold text-foreground'>
                      {bankDetails?.accountName || '-'}
                    </span>
                  </div>
                  <div className='flex justify-between items-center gap-2'>
                    <span className='text-sm text-muted-foreground'>
                      {getContent('transfer.account_number_label', 'Nomor Rekening')}:
                    </span>
                    <div className='flex items-center gap-2'>
                      <span className='text-sm font-semibold text-foreground font-mono'>
                        {bankDetails?.accountNumber || '-'}
                      </span>
                      <button
                        type='button'
                        onClick={() =>
                          handleCopy(bankDetails?.accountNumber || '', 'Nomor rekening')
                        }
                        className='p-1 hover:bg-accent rounded transition-colors'
                        title='Salin nomor rekening'
                        disabled={isSubmitted}
                      >
                        <svg
                          className='w-4 h-4 text-muted-foreground'
                          fill='none'
                          stroke='currentColor'
                          viewBox='0 0 24 24'
                        >
                          <path
                            strokeLinecap='round'
                            strokeLinejoin='round'
                            strokeWidth={2}
                            d='M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z'
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Transfer Information Form Section */}
              <section className='space-y-4'>
                <h4 className='text-sm font-semibold text-foreground'>
                  {getContent('transfer.form_title', 'Informasi Transfer Anda')}
                </h4>

                <div className='space-y-4'>
                  {/* Payer Name Field */}
                  <div className='space-y-2'>
                    <Label htmlFor='payer_name' className='text-sm font-medium'>
                      {getContent('transfer.payer_name_label', 'Nama Pemilik Rekening Pengirim')}
                      <span className='text-destructive ml-1'>*</span>
                    </Label>
                    <Input
                      id='payer_name'
                      type='text'
                      value={data.payer_name || ''}
                      onChange={e => handleChange('payer_name', e.target.value)}
                      placeholder='Nama sesuai rekening bank Anda'
                      disabled={isSubmitted}
                      className={errors.payer_name ? 'border-destructive' : ''}
                    />
                    {errors.payer_name && (
                      <p className='text-xs text-destructive'>
                        {Array.isArray(errors.payer_name)
                          ? errors.payer_name[0]
                          : errors.payer_name}
                      </p>
                    )}
                  </div>

                  {/* Payer Bank Field */}
                  <div className='space-y-2'>
                    <Label htmlFor='payer_bank' className='text-sm font-medium'>
                      {getContent('transfer.payer_bank_label', 'Bank Pengirim')}
                      <span className='text-destructive ml-1'>*</span>
                    </Label>
                    <Input
                      id='payer_bank'
                      type='text'
                      value={data.payer_bank || ''}
                      onChange={e => handleChange('payer_bank', e.target.value)}
                      placeholder='Contoh: Bank Mandiri, BCA, BRI'
                      disabled={isSubmitted}
                      className={errors.payer_bank ? 'border-destructive' : ''}
                    />
                    {errors.payer_bank && (
                      <p className='text-xs text-destructive'>
                        {Array.isArray(errors.payer_bank)
                          ? errors.payer_bank[0]
                          : errors.payer_bank}
                      </p>
                    )}
                  </div>

                  {/* Transfer Amount Field */}
                  <div className='space-y-2'>
                    <Label htmlFor='transfer_amount' className='text-sm font-medium'>
                      {getContent('transfer.amount_label', 'Nominal Transfer')}
                      <span className='text-destructive ml-1'>*</span>
                    </Label>
                    <PriceInput
                      value={
                        paymentType === 'dp' && dpAmount
                          ? dpAmount
                          : paymentType === 'full_payment' && totalPrice
                            ? totalPrice
                            : data.transfer_amount || 0
                      }
                      onChange={(val) => handleChange('transfer_amount', val)}
                      placeholder={
                        paymentType === 'dp' && dpAmount
                          ? formatCurrency(dpAmount)
                          : paymentType === 'full_payment' && totalPrice
                            ? formatCurrency(totalPrice)
                            : 'Masukkan nominal transfer'
                      }
                      disabled={
                        isSubmitted ||
                        (paymentType === 'dp' && dpAmount !== undefined) ||
                        (paymentType === 'full_payment' && totalPrice !== undefined)
                      }
                    />
                    {errors.transfer_amount && (
                      <p className='text-xs text-destructive'>
                        {Array.isArray(errors.transfer_amount)
                          ? errors.transfer_amount[0]
                          : errors.transfer_amount}
                      </p>
                    )}
                    {paymentType === 'dp' && dpAmount && (
                      <p className='text-xs text-primary font-medium'>
                        Pembayaran DP: Transfer harus sesuai dengan jumlah DP (
                        <strong>{formatCurrency(dpAmount)}</strong>)
                      </p>
                    )}
                    {paymentType === 'full_payment' && totalPrice && (
                      <p className='text-xs text-primary font-medium'>
                        Pembayaran Penuh: Transfer harus sesuai dengan total harga (
                        <strong>{formatCurrency(totalPrice)}</strong>)
                      </p>
                    )}
                  </div>

                  {/* Transfer Date Field */}
                  <div className='space-y-2'>
                    <Label htmlFor='transfer_date' className='text-sm font-medium'>
                      {getContent('transfer.date_label', 'Tanggal Transfer')}
                      <span className='text-destructive ml-1'>*</span>
                    </Label>
                    <Input
                      id='transfer_date'
                      type='date'
                      value={data.transfer_date || ''}
                      onChange={e => handleChange('transfer_date', e.target.value)}
                      max={new Date().toISOString().split('T')[0]}
                      disabled={isSubmitted}
                      className={errors.transfer_date ? 'border-destructive' : ''}
                    />
                    {errors.transfer_date && (
                      <p className='text-xs text-destructive'>
                        {Array.isArray(errors.transfer_date)
                          ? errors.transfer_date[0]
                          : errors.transfer_date}
                      </p>
                    )}
                  </div>

                  {/* Transfer Proof File Upload */}
                  <div className='space-y-2'>
                    <Label htmlFor='proof_file' className='text-sm font-medium'>
                      {getContent('transfer.proof_label', 'Bukti Transfer')}
                      <span className='text-destructive ml-1'>*</span>
                    </Label>
                    <Input
                      id='transfer_proof'
                      type='file'
                      accept='.jpg,.jpeg,.png,.pdf'
                      onChange={onFileChange}
                      disabled={isSubmitted}
                      className={errors.proof_file ? 'border-destructive' : ''}
                    />
                    {errors.proof_file && (
                      <p className='text-xs text-destructive'>
                        {Array.isArray(errors.proof_file)
                          ? errors.proof_file[0]
                          : errors.proof_file}
                      </p>
                    )}
                    <p className='text-xs text-muted-foreground'>
                      Format: JPG, PNG, atau PDF (maks. 5MB)
                    </p>
                    {filePreview && (
                      <div className='mt-2 overflow-hidden'>
                        <img
                          src={filePreview}
                          alt='Preview bukti transfer'
                          className='max-h-64 w-full object-contain rounded border border-border'
                        />
                      </div>
                    )}
                  </div>

                  {/* Transfer Reference Field */}
                  <div className='space-y-2'>
                    <Label htmlFor='transfer_reference' className='text-sm font-medium'>
                      {getContent('transfer.reference_label', 'Nomor Referensi / Catatan')}
                    </Label>
                    <Input
                      id='transfer_reference'
                      type='text'
                      value={data.transfer_reference || ''}
                      onChange={e => handleChange('transfer_reference', e.target.value)}
                      placeholder='Nomor referensi transfer atau catatan tambahan (opsional)'
                      disabled={isSubmitted}
                    />
                  </div>
                </div>
              </section>

              {/* Error Messages Section */}
              {error && (
                <div className='rounded-lg bg-destructive/10 border border-destructive/30 p-4'>
                  <div className='flex gap-3'>
                    <svg
                      className='h-5 w-5 text-destructive shrink-0 mt-0.5'
                      fill='currentColor'
                      viewBox='0 0 20 20'
                    >
                      <path
                        fillRule='evenodd'
                        d='M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z'
                        clipRule='evenodd'
                      />
                    </svg>
                    <div className='flex-1'>
                      <p className='text-sm font-medium text-destructive'>{error}</p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Submission Status Section - Always show when submitted */}
          {isSubmitted && !isResubmitting && (
            <>
              {/* Payment Failed/Rejected */}
              {paymentStatus === 'failed' && (
                <div className='rounded-lg bg-red-50 border border-red-200 p-4'>
                  <div className='flex gap-3'>
                    <svg
                      className='h-5 w-5 text-red-600 shrink-0 mt-0.5'
                      fill='currentColor'
                      viewBox='0 0 20 20'
                    >
                      <path
                        fillRule='evenodd'
                        d='M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z'
                        clipRule='evenodd'
                      />
                    </svg>
                    <div className='flex-1'>
                      <p className='text-sm font-semibold text-destructive mb-1'>Pembayaran Ditolak</p>

                      {/* Rejection reason */}
                      {rejectionReason === 'payment_mismatch' && (
                        <p className='text-sm text-red-700 mb-2'>
                          Jumlah pembayaran tidak sesuai dengan yang seharusnya.
                        </p>
                      )}
                      {rejectionReason === 'data_mismatch' && (
                        <p className='text-sm text-red-700 mb-2'>
                          Data yang Anda kirimkan tidak sesuai.
                        </p>
                      )}
                      {!rejectionReason && (
                        <p className='text-sm text-red-700 mb-2'>
                          Pembayaran Anda ditolak oleh admin.
                        </p>
                      )}

                      {/* Payment amount details if payment_mismatch */}
                      {rejectionReason === 'payment_mismatch' && requiredAmount && paidAmount && (
                        <div className='bg-red-100 rounded p-3 mb-3 text-sm'>
                          <div className='flex justify-between mb-1'>
                            <span className='text-red-800'>Jumlah yang harus dibayar:</span>
                            <span className='font-semibold text-red-900'>
                              {formatCurrency(requiredAmount)}
                            </span>
                          </div>
                          <div className='flex justify-between mb-1'>
                            <span className='text-red-800'>Jumlah yang Anda bayar:</span>
                            <span className='font-semibold text-red-900'>
                              {formatCurrency(paidAmount)}
                            </span>
                          </div>
                          <div className='flex justify-between pt-2 border-t border-red-300'>
                            <span className='text-red-800 font-medium'>Kurang bayar:</span>
                            <span className='font-bold text-red-900'>
                              {formatCurrency(requiredAmount - paidAmount)}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Admin note */}
                      {rejectionNote && (
                        <div className='bg-card rounded p-3 mb-3 border border-border'>
                          <p className='text-xs font-medium text-foreground mb-1'>Catatan Admin:</p>
                          <p className='text-sm text-muted-foreground'>{rejectionNote}</p>
                        </div>
                      )}

                      {/* Action message based on can_resubmit */}
                      {canResubmit ? (
                        <p className='text-sm text-red-700'>
                          Silakan lengkapi pembayaran Anda dengan menekan tombol "Lengkapi
                          Pembayaran" di bawah.
                        </p>
                      ) : (
                        <p className='text-sm text-red-700'>
                          Silakan hubungi admin untuk informasi lebih lanjut.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Payment Approved */}
              {paymentStatus === 'paid' && (
                <div className='rounded-lg bg-green-50/50 border border-green-200/50 p-4'>
                  <div className='flex gap-3'>
                    <svg
                      className='h-5 w-5 text-green-700 shrink-0 mt-0.5'
                      fill='currentColor'
                      viewBox='0 0 20 20'
                    >
                      <path
                        fillRule='evenodd'
                        d='M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z'
                        clipRule='evenodd'
                      />
                    </svg>
                    <div className='flex-1'>
                      <p className='text-sm font-semibold text-green-800 mb-1'>
                        Pembayaran Dikonfirmasi
                      </p>
                      <p className='text-sm text-green-700'>
                        Pembayaran Anda telah dikonfirmasi oleh admin. Terima kasih!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Payment Pending - Default when just submitted or status is pending */}
              {(!paymentStatus || paymentStatus === 'pending') && (
                <div className='rounded-lg bg-card border border-border p-4'>
                  <div className='flex gap-3'>
                    <svg
                      className='h-5 w-5 text-primary shrink-0 mt-0.5'
                      fill='currentColor'
                      viewBox='0 0 20 20'
                    >
                      <path
                        fillRule='evenodd'
                        d='M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z'
                        clipRule='evenodd'
                      />
                    </svg>
                    <div className='flex-1'>
                      <p className='text-sm font-semibold text-foreground mb-1'>
                        Menunggu Konfirmasi Pembayaran
                      </p>
                      <p className='text-sm text-muted-foreground'>
                        Data pembayaran Anda sedang diverifikasi oleh tim admin. Status pembayaran
                        akan otomatis diperbarui setelah dikonfirmasi.
                      </p>
                      {pollError && (
                        <div className='mt-3 p-3 rounded bg-destructive/10 border border-destructive/30'>
                          <div className='flex gap-2'>
                            <svg
                              className='h-4 w-4 text-destructive shrink-0 mt-0.5'
                              fill='currentColor'
                              viewBox='0 0 20 20'
                            >
                              <path
                                fillRule='evenodd'
                                d='M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z'
                                clipRule='evenodd'
                              />
                            </svg>
                            <p className='text-xs text-destructive font-medium'>{pollError}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Resubmit Payment Form - Show when user clicks "Lengkapi Pembayaran" */}
          {isSubmitted && isResubmitting && canResubmit && (
            <>
              <section className='space-y-4'>
                <div className='bg-card border border-border rounded-lg p-4 mb-4'>
                  <div className='flex gap-3'>
                    <svg
                      className='h-5 w-5 text-primary shrink-0 mt-0.5'
                      fill='currentColor'
                      viewBox='0 0 20 20'
                    >
                      <path
                        fillRule='evenodd'
                        d='M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z'
                        clipRule='evenodd'
                      />
                    </svg>
                    <div className='flex-1'>
                      <p className='text-sm font-semibold text-foreground mb-1'>
                        Lengkapi Pembayaran Anda
                      </p>
                      <p className='text-sm text-muted-foreground'>
                        Silakan transfer sesuai jumlah yang tertera dan upload bukti transfer yang
                        baru.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Show required payment info if available */}
                {requiredAmount && (
                  <div className='bg-card border border-border rounded-lg p-4'>
                    <div className='flex justify-between items-center'>
                      <span className='text-sm font-medium text-foreground'>
                        Jumlah yang harus dibayar:
                      </span>
                      <span className='text-lg font-bold text-foreground'>
                        {formatCurrency(requiredAmount)}
                      </span>
                    </div>
                  </div>
                )}

                <div className='space-y-4'>
                  {/* New Transfer Amount Field */}
                  <div className='space-y-2'>
                    <Label htmlFor='resubmit_amount' className='text-sm font-medium'>
                      Jumlah Transfer Baru
                      <span className='text-destructive ml-1'>*</span>
                    </Label>
                    <PriceInput
                      value={data.transfer_amount || 0}
                      onChange={(val) => handleChange('transfer_amount', val)}
                      placeholder={
                        requiredAmount
                          ? `Masukkan ${formatCurrency(requiredAmount)}`
                          : 'Masukkan nominal transfer'
                      }
                      error={Array.isArray(errors.transfer_amount) ? errors.transfer_amount[0] : errors.transfer_amount}
                    />
                    {errors.transfer_amount && (
                      <p className='text-xs text-destructive'>
                        {Array.isArray(errors.transfer_amount)
                          ? errors.transfer_amount[0]
                          : errors.transfer_amount}
                      </p>
                    )}
                    {requiredAmount && (
                      <p className='text-xs text-primary'>
                        Transfer harus sesuai:{' '}
                        <strong className='font-semibold'>{formatCurrency(requiredAmount)}</strong>
                      </p>
                    )}
                  </div>

                  {/* New Transfer Proof File Upload */}
                  <div className='space-y-2'>
                    <Label htmlFor='resubmit_proof' className='text-sm font-medium'>
                      Bukti Transfer Baru
                      <span className='text-destructive ml-1'>*</span>
                    </Label>
                    <Input
                      id='resubmit_proof'
                      type='file'
                      accept='.jpg,.jpeg,.png,.pdf'
                      onChange={onFileChange}
                      className={errors.proof_file ? 'border-destructive' : ''}
                    />
                    {errors.proof_file && (
                      <p className='text-xs text-destructive'>
                        {Array.isArray(errors.proof_file)
                          ? errors.proof_file[0]
                          : errors.proof_file}
                      </p>
                    )}
                    <p className='text-xs text-muted-foreground'>
                      Format: JPG, PNG, atau PDF (maks. 5MB)
                    </p>
                    {filePreview && (
                      <div className='mt-2 overflow-hidden'>
                        <img
                          src={filePreview}
                          alt='Preview bukti transfer baru'
                          className='max-h-64 w-full object-contain rounded border border-gray-200'
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Error Messages for Resubmit */}
                {error && (
                  <div className='rounded-lg bg-destructive/10 border border-destructive/30 p-4'>
                    <div className='flex gap-3'>
                      <svg
                        className='h-5 w-5 text-destructive shrink-0 mt-0.5'
                        fill='currentColor'
                        viewBox='0 0 20 20'
                      >
                        <path
                          fillRule='evenodd'
                          d='M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z'
                          clipRule='evenodd'
                        />
                      </svg>
                      <div className='flex-1'>
                        <p className='text-sm font-medium text-destructive'>{error}</p>
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        {/* Modal Footer - Action Buttons */}
        <div className='sticky bottom-0 bg-card border-t border-border px-6 py-4 rounded-b-lg flex justify-end gap-3'>
          {!isSubmitted && (
            <>
              <Button
                type='button'
                variant='outline'
                onClick={onCancel}
                disabled={isSubmitting}
                className='min-w-25'
              >
                {getContent('transfer.cancel_button', 'Batal')}
              </Button>
              <Button
                type='button'
                onClick={onSubmit}
                disabled={isSubmitting}
                className='min-w-25'
              >
                {isSubmitting
                  ? getContent('transfer.sending_text', 'Mengirim...')
                  : getContent('transfer.submit_button', 'Kirim Informasi Transfer')}
              </Button>
            </>
          )}
          {isSubmitted && !isResubmitting && (
            <>
              {/* Payment Failed - Show close or resubmit button */}
              {paymentStatus === 'failed' && (
                <>
                  {canResubmit ? (
                    <>
                      <Button
                        type='button'
                        variant='outline'
                        onClick={onCancel}
                        className='min-w-30'
                      >
                        Batal
                      </Button>
                      <Button
                        type='button'
                        onClick={() => setIsResubmitting(true)}
                        className='min-w-45'
                      >
                        Lengkapi Pembayaran
                      </Button>
                    </>
                  ) : (
                    <Button
                      type='button'
                      variant='outline'
                      onClick={onCancel}
                      className='min-w-25'
                    >
                      Tutup
                    </Button>
                  )}
                </>
              )}

              {/* Payment Approved - Show close button */}
              {paymentStatus === 'paid' && (
                <Button type='button' onClick={onCancel} className='min-w-25'>
                  OK
                </Button>
              )}

              {/* Payment Pending - Show waiting message */}
              {(!paymentStatus || paymentStatus === 'pending') && (
                <div className='flex-1 flex items-center justify-center gap-3 py-2'>
                  <div className='flex items-center gap-2'>
                    <svg
                      className='animate-spin h-5 w-5 text-primary'
                      xmlns='http://www.w3.org/2000/svg'
                      fill='none'
                      viewBox='0 0 24 24'
                    >
                      <circle
                        className='opacity-25'
                        cx='12'
                        cy='12'
                        r='10'
                        stroke='currentColor'
                        strokeWidth='4'
                      ></circle>
                      <path
                        className='opacity-75'
                        fill='currentColor'
                        d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
                      ></path>
                    </svg>
                    <div className='text-left'>
                      <p className='text-sm font-medium text-foreground'>
                        Menunggu Konfirmasi Pembayaran
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        Admin sedang memverifikasi data transfer Anda
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Resubmit Mode Buttons */}
          {isSubmitted && isResubmitting && (
            <>
              <Button
                type='button'
                variant='outline'
                onClick={() => setIsResubmitting(false)}
                disabled={isSubmitting}
                className='min-w-25'
              >
                Batal
              </Button>
              <Button
                type='button'
                onClick={onSubmit}
                disabled={isSubmitting}
                className='min-w-45 bg-orange-600 hover:bg-orange-700'
              >
                {isSubmitting ? 'Mengirim...' : 'Kirim Ulang Pembayaran'}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TransferModalTemplate;
