import { useMemo } from 'react';
// Import JSON file statically - Vite will bundle this at build time
import bookingFormTexts from '@/locales/booking-form.json';

/**
 * Custom hook untuk mengakses teks form booking dari JSON
 *
 * @returns {Object} Object dengan fungsi t() untuk get text dan raw texts object
 *
 * @example
 * const { t, texts } = useFormText();
 *
 * // Simple text
 * t('step1.title') // "Pilih Tanggal & Kapasitas"
 *
 * // Text with interpolation
 * t('step3.error_dp_amount_min', { min: formatCurrency(1000000) })
 * // "Jumlah DP minimal Rp1.000.000"
 */
export const useFormText = () => {
  // Use imported JSON directly
  const texts = useMemo(() => {
    return bookingFormTexts || {};
  }, []);

  /**
   * Get text by key with optional interpolation
   *
   * @param {string} key - Dot notation key (e.g., 'step1.title')
   * @param {Object} params - Optional parameters for interpolation
   * @returns {string} Translated text or key if not found
   */
  const t = (key, params = {}) => {
    // Split key by dots to traverse nested object
    const keys = key.split('.');
    let result = texts;

    // Traverse the object
    for (const k of keys) {
      if (result && typeof result === 'object' && k in result) {
        result = result[k];
      } else {
        console.warn(`Translation key not found: ${key}`);
        return key; // Return key as fallback
      }
    }

    // If result is not string, return key
    if (typeof result !== 'string') {
      console.warn(`Translation key is not a string: ${key}`);
      return key;
    }

    // Replace interpolation patterns like {{variable}}
    let text = result;
    Object.keys(params).forEach(param => {
      const regex = new RegExp(`{{${param}}}`, 'g');
      text = text.replace(regex, params[param]);
    });

    return text;
  };

  return { t, texts };
};
