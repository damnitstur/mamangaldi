/**
 * Format number as Rupiah currency display
 * Shows thousands separator using Indonesian locale
 * 
 * @param value - Number value to format
 * @returns Formatted string like "Rp 500.000"
 * 
 * @example
 * formatRupiah(1000000) → "Rp 1.000.000"
 * formatRupiah("1000000") → "Rp 1.000.000"
 */
export function formatRupiah(value: number | string): string {
  const num = typeof value === 'string' ? parseInt(value, 10) : value

  if (!num || isNaN(num)) return 'Rp 0'

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num)
}

/**
 * Sanitize price input - extract only digits
 * 
 * This is the ONLY parsing function we use now.
 * User input is controlled via PriceInput component.
 * This function handles edge cases where raw string values come from API or other sources.
 * 
 * @param value - Any price input (string with separators, plain number, etc)
 * @returns Clean integer
 * 
 * @example
 * sanitizePrice("1.000.000") → 1000000
 * sanitizePrice("1,000,000") → 1000000
 * sanitizePrice("1000000") → 1000000
 * sanitizePrice("abc") → 0
 */
export function sanitizePrice(value: string | number): number {
  if (!value) return 0

  // Convert to string if number
  const str = typeof value === 'number' ? value.toString() : value

  // Extract only digits
  const digits = str.replace(/\D/g, '')

  return digits === '' ? 0 : parseInt(digits, 10)
}

/**
 * Legacy: Parse rupiah string to number (DEPRECATED)
 * 
 * Use sanitizePrice() instead. This function is kept for backward compatibility.
 * 
 * @deprecated Use sanitizePrice() instead
 * @param value - Rupiah formatted string
 * @returns Number value
 */
export function parseRupiah(value: string): number {
  return sanitizePrice(value)
}
