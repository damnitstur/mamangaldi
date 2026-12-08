/**
 * Booking admin contacts.
 * Data dinamis diambil dari R2 JSON via whatsapp-admins.ts.
 * BOOKING_ADMINS (static) dipertahankan sebagai fallback.
 */

export type { NormalizedAdmin as BookingAdmin } from './whatsapp-admins';
export { fetchAvailableAdmins, fetchAvailableAdminsFromR2, getFallbackAdmins } from './whatsapp-admins';

// Compat: export BOOKING_ADMINS (statis) dari messages JSON sebagai fallback
import { getFallbackAdmins } from './whatsapp-admins';
export const BOOKING_ADMINS = getFallbackAdmins();
