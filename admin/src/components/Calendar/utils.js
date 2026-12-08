export function ensureDate(value) {
  return value instanceof Date ? value : new Date(value);
}

export function formatYMD(value) {
  const date = ensureDate(value);
  const utcDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return utcDate.toISOString().split('T')[0];
}

export function formatHargaSingkat(value, formatParam = '000.000') {
  const numericValue = Number(value) || 0;
  const format = formatParam || '000.000';

  if (format === '000.000') {
    return numericValue.toLocaleString('id-ID', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  }

  if (format === 'K') {
    if (numericValue >= 1_000) {
      const k = Math.round(numericValue / 1_000);
      return `${k}K`;
    }
    return numericValue.toString();
  }

  if (numericValue >= 1_000_000) {
    const juta = numericValue / 1_000_000;
    return Number.isInteger(juta) ? `${juta}jt` : `${juta.toFixed(1).replace('.', ',')}jt`;
  }

  if (numericValue >= 1_000) {
    return `${Math.round(numericValue / 1_000)}rb`;
  }

  return numericValue.toString();
}

export function buildDiscountLookup(discounts = []) {
  const entries = discounts
    .filter(item => item && item.date !== undefined)
    .map(item => [formatYMD(item.date), item]);

  return new Map(entries);
}

export function getPriceInfo(date, calendarData) {
  const normalizedDate = ensureDate(date);
  const prices = calendarData?.prices ?? {};

  const basePrice =
    Number(
      normalizedDate.getDay() === 5
        ? prices.prices_jumat
        : normalizedDate.getDay() === 6
          ? prices.prices_sabtu
          : prices.prices_minggu_kamis
    ) || 0;

  // Debug logging for zero prices
  if (basePrice === 0 && normalizedDate.toDateString() === new Date().toDateString()) {
    console.warn('[Calendar] Zero price detected:', {
      dayOfWeek: normalizedDate.getDay(),
      prices,
      basePriceValue: normalizedDate.getDay() === 5
        ? prices.prices_jumat
        : normalizedDate.getDay() === 6
          ? prices.prices_sabtu
          : prices.prices_minggu_kamis,
    });
  }

  const dateKey = formatYMD(normalizedDate);

  let discountEntry = null;
  if (calendarData?.discountLookup instanceof Map) {
    discountEntry = calendarData.discountLookup.get(dateKey);
  }

  if (!discountEntry && Array.isArray(calendarData?.discounts)) {
    discountEntry = calendarData.discounts.find(entry => {
      if (!entry || !entry.date) return false;
      const entryDateKey = formatYMD(entry.date);
      return entryDateKey === dateKey;
    });
  }

  const discountValue = discountEntry ? Number(discountEntry.discount) : 0;

  let finalPrice = basePrice;
  if (discountEntry && discountValue > 0 && discountValue <= 100) {
    finalPrice = Math.round(basePrice * (1 - discountValue / 100));
  }

  if (discountEntry && discountValue > 0) {
    console.log('[Calendar] Discount applied:', {
      date: dateKey,
      basePrice,
      discountValue,
      finalPrice,
      discountEntry,
    });
  }

  return {
    final: finalPrice,
    discount: discountEntry,
  };
}

export function isPastDate(date, referenceDate = new Date()) {
  const normalizedDate = ensureDate(date);
  const normalizedReference = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  return normalizedDate < normalizedReference;
}
