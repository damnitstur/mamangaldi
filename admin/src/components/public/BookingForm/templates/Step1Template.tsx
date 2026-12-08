import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import React from 'react';
import type { Step1TemplateProps } from './types';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"

const Step1Template: React.FC<Step1TemplateProps> = ({
  mode = 'customer',
  contents = {},
  data = {},
  onChange,
  errors = {},
  onNext,
  onPrev,
  showNavigation = true,
  maxCapacity = 100,
}) => {
  const t = (key: string, fallback = ''): string => {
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

  const handleChange = (field: string, value: string | number) => {
    if (onChange) onChange(field, value);
  };

  return (
    <FieldSet>
      <FieldGroup>
          <FieldSet>
      {/* Title */}
      <div>
        <FieldLegend>
          {t('step1.title', 'Pilih Tanggal & Kapasitas')}
        </FieldLegend>
        {t('step1.description') && (
          <FieldDescription>{t('step1.description')}</FieldDescription>
        )}
      </div>

      {/* Check-in Date */}
      <FieldSet>
        <FieldLabel htmlFor='checkin_date' className='text-sm font-medium'>
          {t('step1.checkin_label', 'Tanggal Check-In')}
          <span className='text-destructive ml-1'>*</span>
        </FieldLabel>
        <Input
          id='checkin_date'
          type='date'
          required
          min={new Date().toISOString().split('T')[0]}
          value={data.checkin_date || ''}
          onChange={e => {
            const newCheckin = e.target.value;
            handleChange('checkin_date', newCheckin);
            // Auto-clear checkout if it's on the same day or earlier
            if (data.checkout_date && data.checkout_date <= newCheckin) {
              handleChange('checkout_date', '');
            }
          }}
          className={errors.checkin_date ? 'border-destructive' : ''}
        />
        {errors.checkin_date && (
          <p className='text-xs text-destructive'>
            {Array.isArray(errors.checkin_date)
              ? errors.checkin_date[0]
              : errors.checkin_date}
          </p>
        )}
      </FieldSet>

      {/* Check-out Date */}
      <FieldSet>
        <FieldLabel
          htmlFor='checkout_date'
          className={`text-sm font-medium ${!data.checkin_date ? 'text-muted-foreground' : ''}`}
        >
          {t('step1.checkout_label', 'Tanggal Check-Out')}
          <span className='text-destructive ml-1'>*</span>
        </FieldLabel>
        <Input
          id='checkout_date'
          type='date'
          required
          disabled={!data.checkin_date}
          min={(() => {
            if (!data.checkin_date) return undefined;
            const d = new Date(data.checkin_date);
            d.setDate(d.getDate() + 1);
            return d.toISOString().split('T')[0];
          })()}
          value={data.checkout_date || ''}
          onChange={e => handleChange('checkout_date', e.target.value)}
          className={[
            errors.checkout_date ? 'border-destructive' : '',
            !data.checkin_date ? 'opacity-50 cursor-not-allowed' : '',
          ].join(' ')}
        />
        {!data.checkin_date && (
          <p className='text-xs text-muted-foreground'>
            {t('step1.checkout_hint', 'Pilih tanggal check-in terlebih dahulu')}
          </p>
        )}
        {errors.checkout_date && (
          <p className='text-xs text-destructive'>
            {Array.isArray(errors.checkout_date)
              ? errors.checkout_date[0]
              : errors.checkout_date}
          </p>
        )}
      </FieldSet>

      {/* Capacity */}
      <FieldSet className='space-y-2'>
        <FieldLabel htmlFor='capacity' className='text-sm font-medium'>
          {t('step1.capacity_label', 'Jumlah Tamu')}
          <span className='text-destructive ml-1'>*</span>
        </FieldLabel>
        <Input
          id='capacity'
          type='number'
          min='1'
          max={maxCapacity}
          required
          value={data.capacity || ''}
          onChange={e => handleChange('capacity', parseInt(e.target.value) || '')}
          placeholder={t('step1.capacity_placeholder', 'Jumlah tamu')}
          className={errors.capacity ? 'border-destructive' : ''}
        />
        {t('step1.capacity_helper') && (
          <p className='text-xs text-muted-foreground'>{t('step1.capacity_helper')}</p>
        )}
        {errors.capacity && (
          <p className='text-xs text-destructive'>
            {Array.isArray(errors.capacity)
              ? errors.capacity[0]
              : errors.capacity}
          </p>
        )}
      </FieldSet>

      {/* Duration Display */}
      {data.checkin_date &&
        data.checkout_date &&
        (() => {
          const checkin = new Date(data.checkin_date);
          const checkout = new Date(data.checkout_date);
          const nights = Math.ceil(
            (checkout.getTime() - checkin.getTime()) / (1000 * 60 * 60 * 24)
          );
          if (nights > 0) {
            return (
              <div className='bg-card border border-border rounded-lg p-3'>
                <p className='text-sm text-foreground'>
                  <span className='font-medium'>{t('step1.duration_label', 'Durasi:')}</span>{' '}
                  {nights} {t('step1.night_count', 'malam')}
                </p>
              </div>
            );
          }
          return null;
        })()}

      {/* Navigation Buttons */}
      {showNavigation && mode === 'customer' && (
        <div className='flex justify-between pt-4'>
          {onPrev ? (
            <Button variant='outline' onClick={onPrev}>
              {t('step1.button_prev', 'Kembali')}
            </Button>
          ) : (
            <div></div>
          )}
          <Button
            onClick={onNext}
            disabled={!data.checkin_date || !data.checkout_date || !data.capacity}
          >
            {t('step1.button_next', 'Lanjut ke Data Tamu')}
          </Button>
        </div>
      )}
          </FieldSet>
      </FieldGroup>
    </FieldSet>
  );
};

export default Step1Template;
