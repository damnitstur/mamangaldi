/**
 * WhatsApp Admin Availability — fetched from R2/MinIO JSON.
 * Data dikelola di Laravel admin panel dan di-sync ke R2 via WhatsappAdminSyncService.
 * File: {STORAGE_BASE}/json/admins.json
 *
 * Format JSON dari Laravel:
 * [{ id, name, whatsapp_number, is_available, sort_order }]
 */

export interface WhatsappAdmin {
  id: number | string;
  name: string;
  whatsapp_number: string;
  is_available: boolean;
  sort_order: number;
}

// Format yang kompatibel dengan komponen existing (BookingAdmin, AdminContact)
export interface NormalizedAdmin {
  id: string;
  name: string;
  phone: string;
  whatsappUrl: string;
  is_available: boolean;
}

/** Normalisasi nomor HP ke format internasional tanpa tanda + atau spasi */
function normalizePhone(raw: string): string {
  // Hapus semua non-digit
  const digits = raw.replace(/\D/g, '');
  // Jika mulai dengan 0, ganti dengan 62 (Indonesia)
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  return digits;
}

/** Format nomor HP untuk tampilan (dengan tanda +) */
function formatPhoneDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0')) return '+62' + digits.slice(1);
  if (!digits.startsWith('62')) return '+62' + digits;
  return '+' + digits;
}

/**
 * Fetch daftar admin aktif langsung dari R2/MinIO JSON (Server-side helper).
 */
export async function fetchAvailableAdminsFromR2(): Promise<NormalizedAdmin[]> {
  if (process.env.NODE_ENV === 'development') {
    return getFallbackAdmins();
  }

  const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '');
  if (!STORAGE_BASE) return getFallbackAdmins();

  const url = `${STORAGE_BASE}/json/admins.json`;

  try {
    const res = await fetch(url, {
      cache: 'force-cache',
      next: { tags: ['r2-json'] },
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return getFallbackAdmins();

    const admins: WhatsappAdmin[] = await res.json();
    if (!Array.isArray(admins)) return getFallbackAdmins();

    const active = admins
      .filter((a) => a.is_available)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((a) => {
        const phoneDigits = normalizePhone(a.whatsapp_number);
        return {
          id: String(a.id),
          name: a.name,
          phone: formatPhoneDisplay(a.whatsapp_number),
          whatsappUrl: `https://wa.me/${phoneDigits}`,
          is_available: a.is_available,
        };
      });

    return active.length > 0 ? active : getFallbackAdmins();
  } catch {
    return getFallbackAdmins();
  }
}

/**
 * Fetch daftar admin aktif.
 * Mengikuti pola fetchVillas: jika di browser memanggil /api/admins, jika di server memanggil R2 langsung.
 */
export async function fetchAvailableAdmins(): Promise<NormalizedAdmin[]> {
  const isBrowser = typeof window !== 'undefined';

  if (!isBrowser) {
    return fetchAvailableAdminsFromR2();
  }

  try {
    const res = await fetch('/api/admins', {
      cache: process.env.NODE_ENV === 'development' ? 'no-store' : 'force-cache',
      headers: {
        'Accept': 'application/json',
        'X-Requested-By': 'elhafz-frontend',
      },
    });

    if (!res.ok) return getFallbackAdmins();

    const json = await res.json();
    const data = json.data || json;

    return Array.isArray(data) && data.length > 0 ? data : getFallbackAdmins();
  } catch {
    return getFallbackAdmins();
  }
}

/**
 * Fallback statis jika R2 tidak tersedia.
 * Ambil dari messages JSON (existing behaviour).
 */
export function getFallbackAdmins(): NormalizedAdmin[] {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const idMessages = require('@/messages/id.json');
    const raw: any[] = idMessages?.homepage?.aboutUs?.contact?.bookingAdmins || [];
    return raw.map((a: any) => ({
      id: a.id || 'admin',
      name: a.name || 'Admin',
      phone: a.phone || '',
      whatsappUrl: a.whatsappUrl || `https://wa.me/${(a.phone || '').replace(/\D/g, '')}`,
      is_available: true,
    }));
  } catch {
    return [];
  }
}
