import { VillaData, PriceInfo, HargaFormat } from './types';

export const formatYMD = (value: Date) => {
  const date = value instanceof Date ? value : new Date(value);
  const utcDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return utcDate.toISOString().split('T')[0];
};

export const formatHargaSingkat = (value: number, format: HargaFormat = 'jt') => {
  const numericValue = Number(value) || 0;

  if (numericValue >= 1_000_000) {
    const juta = numericValue / 1_000_000;
    const formatted = Math.round(juta * 100) / 100;
    return format === 'jt' ? `${formatted}jt` : `${formatted}M`;
  }

  if (numericValue >= 1_000) {
    const ribuan = numericValue / 1_000;
    const formatted = Math.round(ribuan);
    return `${formatted}K`;
  }

  return numericValue.toString();
};

import { calcNightPrice } from '@/app/lib/pricing-calculator';

export const getPriceInfo = (date: Date, villaData: VillaData): PriceInfo => {
  const dateString = formatYMD(date);
  
  // Use pre-calculated prices from API if available
  if (villaData.datePrices && villaData.datePrices[dateString]) {
    const dp = villaData.datePrices[dateString];
    return {
      base: dp.base,
      final: dp.final,
      discount: dp.hasDiscount ? (dp.promo || dp.rule || true) : undefined,
    };
  }

  // Fallback to local calculation if datePrices is not available
  const pricing = {
    weekday: villaData.pricing?.weekday || 0,
    friday: villaData.pricing?.friday || 0,
    weekend: villaData.pricing?.weekend || 0,
  };
  
  const priced = calcNightPrice(
    pricing, 
    villaData.pricing?.discounts || [], 
    date,
    villaData.pricing?.pricing_rules || []
  );

  return {
    base: priced.base,
    final: priced.final,
    discount: priced.hasDiscount ? (priced.promotion || priced.pricing_rule || true) : undefined,
  };
};

export const isPastDate = (date: Date, referenceDate = new Date()) => {
  const normalizedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const normalizedReference = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  return normalizedDate < normalizedReference;
};

export const DAYS_OF_WEEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];