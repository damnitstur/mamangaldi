import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PriceInput } from '@/components/PriceInput';
import React, { useMemo } from 'react';
import type { Step3TemplateProps } from './types';
import { ArrowLeft, ChevronLeft, LogOut, Lock } from 'lucide-react';

/**
 * Step 3 Template - Payment Selection
 * All text comes from `contents` prop (sourced from bookingContent.json)
 */

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const Step3Template: React.FC<Step3TemplateProps> = ({
  mode = 'customer',
  contents = {},
  data = {},
  onChange,
  errors = {},
  onNext,
  onPrevious,
  showNavigation = true,
  dpEnabled = true,
  dpAutoCalculate = true,
  minDp = { percent: 0.5, amount: 0 },
}) => {
  const t = (key: string, fallback = ''): string => {
    if (!contents) return fallback;
    const keys = key.split('.');
    let value: any = contents;
    for (const k of keys) {
      value = value?.[k];
      if (value === undefined || value === null) return fallback;
    }
    // Ensure we always return string, not objects/arrays
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    return fallback;
  };

  const isPreview = mode === 'preview';

  const handleChange = (field: string, value: any) => {
    if (onChange) onChange(field, value);
  };

  const remainingPayment = useMemo(() => {
    if (data.payment_type === 'dp' && data.dp_amount && data.total_price) {
      return data.total_price - Number(data.dp_amount);
    }
    return 0;
  }, [data.payment_type, data.dp_amount, data.total_price]);

  const isBelowMin = useMemo(() => {
    if (data.payment_type !== 'dp') return false;
    if (!dpAutoCalculate) return false;
    if (data.dp_amount === '' || data.dp_amount === null || typeof data.dp_amount === 'undefined')
      return true;
    return Number(data.dp_amount) < Number(minDp.amount);
  }, [data.payment_type, data.dp_amount, minDp.amount, dpAutoCalculate]);

  return (
    <div className='space-y-6'>
      {/* Back Button */}
      {showNavigation && mode === 'customer' && (
        <div className='flex items-center justify-between'>
          <Button variant='ghost' size='icon' onClick={onPrevious}>
                        <ChevronLeft />
          </Button>
        </div>
      )}

      {/* Booking Summary */}
      {data.villa && (
        <div className='rounded-lg p-4 bg-card'>
          <h4 className='font-medium text-foreground mb-2'>
            {t('step3.summary_title', 'Ringkasan Booking')}
          </h4>
          <div className='text-sm text-muted-foreground space-y-1'>
            <p>{t('step3.summary_villa_label', 'Villa:')} {data.villa.nama_villa}</p>
            <p>{t('step3.summary_checkin_label', 'Check-in:')} {formatDate(data.checkin_date || '')}</p>
            <p>{t('step3.summary_checkout_label', 'Check-out:')} {formatDate(data.checkout_date || '')}</p>
            <p>
              {t('step3.summary_duration_label', 'Durasi:')} {data.total_nights}{' '}
              {t('step3.summary_duration_unit', 'malam')}
            </p>
            <p className='font-medium text-foreground'>
              {t('step3.summary_total_label', 'Total:')} {formatCurrency(data.total_price || 0)}
            </p>
          </div>
        </div>
      )}

      {/* Form Fields */}
      <div className='space-y-4'>
        {/* Payment Type */}
        <div className='grid w-full items-center gap-3'>
          <Label className='mb-3'>
            {t('step3.payment_type_label', 'Tipe Pembayaran')}
          </Label>
          <div className='space-y-2'>
            {dpEnabled && (
              <label className='flex items-center'>
                <input
                  type='radio'
                  name='payment_type'
                  value='dp'
                  checked={data.payment_type === 'dp'}
                  onChange={e => handleChange('payment_type', e.target.value)}
                  className='mr-2'
                />
                <span>{t('step3.dp_option', 'Down Payment (DP)')}</span>
              </label>
            )}
            <label className='flex items-center'>
              <input
                type='radio'
                name='payment_type'
                value='full_payment'
                checked={data.payment_type === 'full_payment'}
                onChange={e => handleChange('payment_type', e.target.value)}
                className='mr-2'
              />
              <span>{t('step3.full_payment_option', 'Pembayaran Penuh')}</span>
            </label>
          </div>
          {errors.payment_type && (
            <p className='text-destructive text-sm mt-1'>
              {Array.isArray(errors.payment_type) ? errors.payment_type[0] : errors.payment_type}
            </p>
          )}
        </div>

        {/* DP Amount */}
        {data.payment_type === 'dp' && (
          <>
            <div className='grid w-full items-center gap-3'>
              <Label>{t('step3.dp_amount_label', 'Jumlah DP')}</Label>
              <PriceInput
                value={data.dp_amount || 0}
                onChange={(val) => handleChange('dp_amount', val)}
                placeholder={
                  dpAutoCalculate
                    ? t('step3.dp_amount_placeholder', 'Masukkan jumlah DP')
                    : t('step3.dp_amount_placeholder_required', 'Masukkan jumlah DP (wajib diisi)')
                }
              />
              {dpAutoCalculate &&
                (data.dp_amount === '' || Number(data.dp_amount) < minDp.amount) && (
                  <div className='text-sm text-destructive mt-1'>
                    {t('step3.dp_min_label', 'Minimal DP:')}{' '}
                    <strong>{Math.round(minDp.percent * 100)}%</strong> (
                    {formatCurrency(minDp.amount)})
                  </div>
                )}
              {errors.dp_amount && (
                <Alert variant='destructive' className='mt-2'>
                  <AlertDescription>
                    {Array.isArray(errors.dp_amount) ? errors.dp_amount[0] : errors.dp_amount}
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Payment Calculation */}
            {data.dp_amount && (
              <div className='rounded-lg p-4 bg-card border'>
                <h5 className='font-medium text-foreground mb-1'>
                  {t('step3.payment_calc_title', 'Perhitungan Pembayaran')}
                </h5>
                <div className='text-sm text-muted-foreground space-y-1'>
                  <p>
                    <span className='mr-2'>{t('step3.dp_label', 'DP:')}</span>
                    <strong>{formatCurrency(Number(data.dp_amount))}</strong>
                  </p>
                  <p>
                    <span className='mr-2'>{t('step3.dp_remaining_label', 'Sisa pembayaran:')}</span>
                    <strong>{formatCurrency(remainingPayment)}</strong>
                  </p>
                  <p className='text-sm text-muted-foreground'>
                    {t('step3.dp_next_step_note', 'Tanggal DP dan Pelunasan akan ditampilkan di step berikutnya')}
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {/* Submit Button */}
        {showNavigation && mode === 'customer' && (
          <Button type='button' onClick={onNext} className='w-full py-6' size='lg' disabled={isBelowMin}>
            {t('step3.button_confirm', 'Konfirmasi Pembayaran')}
          </Button>
        )}
      </div>
    </div>
  );
};

export default Step3Template;
