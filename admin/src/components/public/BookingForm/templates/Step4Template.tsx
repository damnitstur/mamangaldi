import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertCircle, ChevronLeft, CircleX } from 'lucide-react';
import React, { useRef, useState } from 'react';
import TransferModal from '../TransferModal';
import type { Step4TemplateProps } from './types';

/**
 * Step 4 Template - Booking Confirmation
 *
 * Pure UI template — all logic lives in Step4Confirmation.tsx (wrapper).
 * Follows the same wrapper→template pattern as Step1–3.
 *
 * Customer mode: full interactive flow (transfer modal, retry, terms modal).
 * Preview  mode: static summary used by the admin form editor.
 */

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

const Step4Template: React.FC<Step4TemplateProps> = ({
  mode = 'customer',
  contents = {},
  data = {},
  errors = {},
  termsAccepted = false,
  onTermsChange,
  onSubmit,
  onPrevious,
  isLoading = false,
  showNavigation = true,

  // Payment method selector
  paymentMethodMode,
  selectedPaymentMethod,
  onSelectPaymentMethod,
  bankAccount,

  // Runtime props (customer mode)
  tanggalPelunasan,
  remainingPayment = 0,
  bookingPayload,
  paymentStatus,
  onRetryPayment,

  // Transfer modal
  showTransferModal = false,
  onCloseTransferModal,
  transferModalProps,

  // Terms modal
  showTermsModal = false,
  onOpenTermsModal,
  onCloseTermsModal,

  // Formatting helper
  formatDate,
  snapRedirectUrl,
}) => {
  const t = (key: string, fallback = ''): string => {
    if (!contents) return fallback;
    const keys = key.split('.');
    let value: any = contents;
    for (const k of keys) {
      value = value?.[k];
      if (value === undefined || value === null) return fallback;
    }
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    return fallback;
  };

  const isPreview = mode === 'preview';
  const errorMessage =
    errors?.submit?.[0] || (typeof errors.submit === 'string' ? errors.submit : null);

  const fmt = formatDate ?? ((d: string) => d ?? '');

  const isDP = data.payment_type === 'dp' || data.payment_type === 'down_payment';

  // Terms modal scroll tracking
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);

  const handleTermsScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    // Consider "bottom" when within 32px of the end
    const isAtBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 32;
    if (isAtBottom) setHasScrolledToBottom(true);
  };

  // Reset scroll state when modal opens/closes
  React.useEffect(() => {
    if (!showTermsModal) {
      setHasScrolledToBottom(false);
    }
  }, [showTermsModal]);

  return (
    <div className='space-y-6'>
      {/* Back Button */}
      {showNavigation && mode === 'customer' && onPrevious && (
        <div className='flex items-center'>
          <Button
            onClick={onPrevious}
            variant='ghost'
            size='icon'
            disabled={isLoading}
          >
            <ChevronLeft />
          </Button>
        </div>
      )}

      {/* Booking Summary Card */}
      <div className='rounded-lg p-6 space-y-4 bg-card'>
        <div>
          <h4 className='font-medium text-foreground mb-2'>
            {t('step4.detail_title', 'Detail Booking')}
          </h4>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground'>
            <div>
              <p className='text-sm'>{t('step4.villa_label', 'Villa')}</p>
              <p className='font-medium text-foreground'>{data.villa?.nama_villa}</p>
            </div>
            <div>
              <p className='text-sm'>{t('step4.guest_label', 'Tamu')}</p>
              <p className='font-medium text-foreground'>{data.guest_name}</p>
            </div>
            <div>
              <p className='text-sm'>{t('step4.checkin_label', 'Check-in')}</p>
              <p className='font-medium text-foreground'>{fmt(data.checkin_date)}</p>
            </div>
            <div>
              <p className='text-sm'>{t('step4.checkout_label', 'Check-out')}</p>
              <p className='font-medium text-foreground'>{fmt(data.checkout_date)}</p>
            </div>
            <div>
              <p className='text-sm'>{t('step4.capacity_label', 'Kapasitas')}</p>
              <p className='font-medium text-foreground'>
                {data.capacity} {t('step4.capacity_unit', 'orang')}
              </p>
            </div>
            <div>
              <p className='text-sm'>{t('step4.whatsapp_label', 'WhatsApp')}</p>
              <p className='font-medium text-foreground'>{data.customer_whatsapp}</p>
            </div>
          </div>
        </div>

        {/* Payment summary */}
        <div className='border-t pt-4'>
          <h4 className='font-medium text-foreground mb-2'>
            {t('step4.payment_title', 'Pembayaran')}
          </h4>
          <div className='text-sm space-y-1 text-muted-foreground'>
            <div className='flex justify-between'>
              <span>{t('step4.total_price_label', 'Total Harga:')}</span>
              <span className='font-medium text-foreground'>
                {formatCurrency(data.total_price || 0)}
              </span>
            </div>

            {isDP && data.dp_amount ? (
              <>
                <div className='flex justify-between'>
                  <span>{t('step4.dp_label', 'DP:')}</span>
                  <span className='font-medium'>{formatCurrency(Number(data.dp_amount))}</span>
                </div>
                <div className='flex justify-between'>
                  <span>{t('step4.remaining_label', 'Sisa Pembayaran:')}</span>
                  <span className='font-medium'>{formatCurrency(remainingPayment)}</span>
                </div>
                {tanggalPelunasan && (
                  <div className='flex justify-between text-xs text-muted-foreground'>
                    <span>{t('step4.pelunasan_label', 'Batas Pelunasan:')}</span>
                    <span>{fmt(tanggalPelunasan)}</span>
                  </div>
                )}
              </>
            ) : (
              <div className='flex justify-between'>
                <span>{t('step4.payment_type_label', 'Pembayaran:')}</span>
                <span className='font-medium'>
                  {t('step4.full_payment_label', 'Pembayaran Penuh')}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Terms & Conditions */}
      <div className='bg-card border border-border rounded-lg p-4'>
        <div className='flex items-start'>
          <input
            type='checkbox'
            id='terms-checkbox'
            checked={termsAccepted || false}
            onChange={e => onTermsChange?.(e.target.checked)}
            className='mt-1 mr-3 h-4 w-4 accent-primary border-border rounded focus:ring-primary'
            disabled={isLoading || isPreview}
          />
          <div className='flex-1'>
            <label htmlFor='terms-checkbox' className='text-sm text-foreground'>
              {t('step4.terms_prefix', 'Saya telah membaca dan menyetujui')}{' '}
              <button
                type='button'
                onClick={() => !isPreview && onOpenTermsModal?.()}
                className='text-primary hover:text-primary/80 underline font-medium'
              >
                {t('step4.terms_link', 'Syarat & Ketentuan Kuy Village')}
              </button>
            </label>
          </div>
        </div>
      </div>

      {/* Error */}
      {errorMessage && (
        <Alert variant='destructive'>
          <AlertCircle className='h-4 w-4' />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      {/* Submit Button */}
      {showNavigation && mode === 'customer' && (
        <Button
          type='button'
          onClick={onSubmit}
          disabled={isLoading || !termsAccepted}
          className='w-full py-6'
          size='lg'
        >
          {isLoading
            ? t('step4.button_loading', 'Memproses...')
            : t('step4.button_submit', 'Buat Booking')}
        </Button>
      )}

      {/* Post-booking status (failed / pending) */}
      {!isPreview &&
        bookingPayload &&
        (paymentStatus === 'failed' || paymentStatus === 'pending') && (
          <div className='mt-4 rounded-lg border border-border bg-card p-5 space-y-3'>
            <div>
              <h4 className='font-semibold text-foreground'>Informasi Booking</h4>
              <p className='text-sm text-muted-foreground'>
                Kode: <span className='font-medium text-foreground'>{bookingPayload.booking_code}</span>
              </p>
            </div>

            {paymentStatus === 'pending' && (
              <div className='rounded-md bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-3'>
                <p className='text-sm text-yellow-800 dark:text-yellow-300 font-medium'>Menunggu Pembayaran</p>
                <p className='text-xs text-yellow-700 dark:text-yellow-400 mt-1'>
                  Status akan diperbarui otomatis setelah konfirmasi dari Midtrans.
                </p>
              </div>
            )}

            {paymentStatus === 'failed' && (
              <div className='rounded-md bg-destructive/10 border border-destructive/30 p-3'>
                <p className='text-sm text-destructive font-medium'>Pembayaran Gagal / Dibatalkan</p>
                <p className='text-xs text-muted-foreground mt-1'>
                  Pembayaran Anda sebelumnya tidak berhasil. Silakan coba bayar ulang.
                </p>
              </div>
            )}

            {paymentStatus === 'failed' && (
              <div className='space-y-2'>
                {/* Primary: Re-open snap via fresh token */}
                <Button
                  type='button'
                  onClick={onRetryPayment}
                  disabled={isLoading}
                  className='w-full py-5'
                  size='lg'
                >
                  {isLoading ? 'Memproses...' : '🔄 Bayar Ulang'}
                </Button>

                {/* Fallback: redirect mode for mobile / browser without snap.js */}
                {snapRedirectUrl && (
                  <a
                    href={snapRedirectUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='block w-full text-center text-xs text-muted-foreground underline hover:text-foreground'
                  >
                    Atau buka halaman pembayaran di tab baru
                  </a>
                )}
              </div>
            )}

            {bookingPayload.whatsapp_url && (
              <p className='text-xs text-muted-foreground'>
                Butuh bantuan?{' '}
                <a className='text-primary underline' href={bookingPayload.whatsapp_url}>
                  Chat Admin via WhatsApp
                </a>
              </p>
            )}
          </div>
        )}

      {/* Transfer Modal */}
      {!isPreview && transferModalProps && (
        <TransferModal
          isOpen={showTransferModal}
          onClose={onCloseTransferModal ?? (() => {})}
          {...(transferModalProps as any)}
        />
      )}

      {/* Terms Modal */}
      {!isPreview && showTermsModal && (
        <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
          <div className='bg-card rounded-lg max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden flex flex-col'>
            {/* Header */}
            <div className='flex items-center justify-between p-6 border-b border-border shrink-0'>
              <h2 className='text-xl font-semibold text-foreground'>
                {t('terms.title', 'Syarat & Ketentuan')}
              </h2>
              <button onClick={onCloseTermsModal} className='text-muted-foreground hover:text-foreground'>
                <CircleX size={20} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div
              ref={scrollRef}
              onScroll={handleTermsScroll}
              className='overflow-y-auto flex-1 p-6 space-y-6 text-sm text-foreground'
            >

              {/* Intro */}
              {t('terms.content') && (
                <p className='text-muted-foreground leading-relaxed'>{t('terms.content')}</p>
              )}

              {/* Booking Rules */}
              {contents?.terms?.bookingRules && (
                <section>
                  <h3 className='font-semibold text-base mb-3'>{t('terms.bookingRules.title', 'Aturan Booking')}</h3>
                  {t('terms.bookingRules.description') && (
                    <p className='text-muted-foreground mb-3'>{t('terms.bookingRules.description')}</p>
                  )}
                  <div className='grid grid-cols-1 gap-2'>
                    {['dp', 'payment', 'noTransfer', 'noRefund', 'lessThan7Days'].map(key => {
                      const title = contents?.terms?.bookingRules?.[key]?.title;
                      const text  = contents?.terms?.bookingRules?.[key]?.text;
                      if (!title && !text) return null;
                      return (
                        <div key={key} className='rounded-md bg-muted/50 px-4 py-3'>
                          {title && <p className='font-medium'>{title}</p>}
                          {text  && <p className='text-muted-foreground mt-0.5'>{text}</p>}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Reschedule Policy */}
              {contents?.terms?.reschedulePolicy && (
                <section>
                  <h3 className='font-semibold text-base mb-2'>{t('terms.reschedulePolicy.title', 'Kebijakan Reschedule')}</h3>
                  {t('terms.reschedulePolicy.description') && (
                    <p className='text-muted-foreground mb-2'>{t('terms.reschedulePolicy.description')}</p>
                  )}
                  <ol className='list-decimal list-inside space-y-1 text-muted-foreground'>
                    {Object.values(contents?.terms?.reschedulePolicy?.rules ?? {}).map((rule: any, i) => (
                      <li key={i}>{rule}</li>
                    ))}
                  </ol>
                </section>
              )}

              {/* Cancel / Refund */}
              {contents?.terms?.cancelRefund && (
                <section>
                  <h3 className='font-semibold text-base mb-2'>{t('terms.cancelRefund.title', 'Cancel / Refund')}</h3>
                  {t('terms.cancelRefund.description') && (
                    <p className='text-muted-foreground mb-2'>{t('terms.cancelRefund.description')}</p>
                  )}
                  <ol className='list-decimal list-inside space-y-1 text-muted-foreground'>
                    {Object.values(contents?.terms?.cancelRefund?.steps ?? {}).map((step: any, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                  {contents?.terms?.cancelRefund?.note && (
                    <div className='mt-3 rounded-md bg-muted/50 px-4 py-3'>
                      {contents.terms.cancelRefund.note.title && (
                        <p className='font-medium'>{contents.terms.cancelRefund.note.title}</p>
                      )}
                      {contents.terms.cancelRefund.note.text && (
                        <p className='text-muted-foreground mt-0.5'>{contents.terms.cancelRefund.note.text}</p>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* Check-In Rules */}
              {contents?.terms?.checkInRules && (
                <section>
                  <h3 className='font-semibold text-base mb-3'>{t('terms.checkInRules.title', 'Ketentuan Check-in')}</h3>
                  {t('terms.checkInRules.description') && (
                    <p className='text-muted-foreground mb-3'>{t('terms.checkInRules.description')}</p>
                  )}
                  <div className='grid grid-cols-1 gap-2'>
                    {['idDeposit', 'checkInTime', 'checkOutTime', 'earlyCheckIn', 'waitingArea'].map(key => {
                      const item = contents?.terms?.checkInRules?.[key];
                      if (!item) return null;
                      return (
                        <div key={key} className='rounded-md bg-muted/50 px-4 py-3'>
                          {item.title && <p className='font-medium'>{item.title}</p>}
                          {item.text  && <p className='text-muted-foreground mt-0.5'>{item.text}</p>}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Stay Policy */}
              {contents?.terms?.stayPolicy && (
                <section>
                  <h3 className='font-semibold text-base mb-3'>{t('terms.stayPolicy.title', 'Kebijakan Menginap')}</h3>
                  {t('terms.stayPolicy.description') && (
                    <p className='text-muted-foreground mb-3'>{t('terms.stayPolicy.description')}</p>
                  )}
                  {/* Prohibited */}
                  {contents.terms.stayPolicy.prohibited && (
                    <div className='rounded-md bg-muted/50 px-4 py-3 mb-2'>
                      <p className='font-medium mb-1'>{contents.terms.stayPolicy.prohibited.title}</p>
                      {['alcohol', 'nonHalal', 'pets'].map(k => (
                        contents.terms.stayPolicy.prohibited[k] && (
                          <p key={k} className='text-muted-foreground'>• {contents.terms.stayPolicy.prohibited[k]}</p>
                        )
                      ))}
                    </div>
                  )}
                  {/* Other stay rules */}
                  <div className='grid grid-cols-1 gap-2'>
                    {['music', 'pool', 'facilities', 'cleaning', 'security'].map(key => {
                      const item = contents?.terms?.stayPolicy?.[key];
                      if (!item) return null;
                      return (
                        <div key={key} className='rounded-md bg-muted/50 px-4 py-3'>
                          {item.title && <p className='font-medium'>{item.title}</p>}
                          {item.text  && <p className='text-muted-foreground mt-0.5'>{item.text}</p>}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>

            {/* Footer */}
            <div className='px-6 py-4 border-t border-border bg-card shrink-0 space-y-2'>
              {/* Scroll hint */}
              {!hasScrolledToBottom && (
                <p className='text-xs text-center text-muted-foreground'>
                  ↓ Scroll ke bawah untuk melanjutkan
                </p>
              )}
              <button
                onClick={() => {
                  onTermsChange?.(true);
                  onCloseTermsModal?.();
                }}
                disabled={!hasScrolledToBottom}
                className={
                  `w-full py-2 px-4 rounded-lg transition-colors ${
                    hasScrolledToBottom
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer'
                      : 'bg-muted text-muted-foreground cursor-not-allowed'
                  }`
                }
              >
                {t('terms.accept_btn', 'Saya Mengerti & Setuju')}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Step4Template;
