import { google } from 'googleapis';
import { db } from '../db';
import { bookings, invoices, invoiceItems, properties } from '../db/schema';
import { eq } from 'drizzle-orm';

// ─── Google Sheets Sync (relasional, cermin postgres) ─────────────
// 4 tab: reservations | invoices | invoice_items | payments
// - reservations & invoices : UPSERT per kunci (1 baris per booking/invoice)
// - invoice_items & payments : APPEND log (riwayat, tidak pernah diupdate)
// Semua pemanggil harus fire-and-forget agar tidak memperlambat request/bot:
//   SheetsSync.onInvoiceCreated(id).catch((e) => console.warn(...))

const TABS: Record<string, string[]> = {
  reservations: ['booking_code', 'villa', 'customer', 'whatsapp', 'checkin', 'checkout', 'malam', 'tamu', 'total', 'status', 'dibuat', 'diupdate'],
  invoices: ['invoice_no', 'booking_code', 'villa', 'customer', 'whatsapp', 'pentransfer', 'checkin', 'checkout', 'malam', 'subtotal', 'total', 'dp', 'terbayar', 'sisa', 'status', 'lifecycle', 'metode_bayar', 'bank', 'no_rekening', 'atas_nama', 'diterbitkan', 'diupdate'],
  invoice_items: ['waktu', 'invoice_no', 'label', 'qty', 'harga', 'total', 'kategori'],
  payments: ['waktu', 'invoice_no', 'label', 'tipe', 'nominal', 'metode', 'catatan'],
};

function env(name: string): string {
  return (process.env[name] || '').trim();
}

function spreadsheetId(): string {
  return env('GOOGLE_SHEETS_SPREADSHEET_ID');
}

let warnedDisabled = false;
export function isSheetsEnabled(): boolean {
  const ok = Boolean(spreadsheetId() && env('GOOGLE_SHEETS_CLIENT_EMAIL') && env('GOOGLE_SHEETS_PRIVATE_KEY'));
  if (!ok && !warnedDisabled) {
    warnedDisabled = true;
    console.warn('[SheetsSync] disabled: GOOGLE_SHEETS_SPREADSHEET_ID / CLIENT_EMAIL / PRIVATE_KEY belum lengkap.');
  }
  return ok;
}

function getClient() {
  const auth = new google.auth.JWT({
    email: env('GOOGLE_SHEETS_CLIENT_EMAIL'),
    key: env('GOOGLE_SHEETS_PRIVATE_KEY').replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return google.sheets({ version: 'v4', auth });
}

let headersEnsured = false;
async function ensureTabsAndHeaders(): Promise<ReturnType<typeof getClient> | null> {
  if (!isSheetsEnabled()) return null;
  const sheets = getClient();
  const id = spreadsheetId();
  if (!headersEnsured) {
    const meta = await sheets.spreadsheets.get({ spreadsheetId: id, fields: 'sheets.properties.title' });
    const existing = new Set((meta.data.sheets || []).map((s) => s.properties?.title));
    const missing = Object.keys(TABS).filter((t) => !existing.has(t));
    if (missing.length > 0) {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: id,
        requestBody: { requests: missing.map((title) => ({ addSheet: { properties: { title } } })) },
      });
    }
    for (const [tab, cols] of Object.entries(TABS)) {
      const head = await sheets.spreadsheets.values.get({ spreadsheetId: id, range: `${tab}!1:1` });
      if ((head.data.values?.[0] || []).length === 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: id,
          range: `${tab}!1:1`,
          valueInputOption: 'RAW',
          requestBody: { values: [cols] },
        });
      }
    }
    headersEnsured = true;
  }
  return sheets;
}

function fmtDate(v: unknown): string {
  if (!v) return '';
  const d = v instanceof Date ? v : new Date(String(v));
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toISOString().split('T')[0];
}

function fmtTs(v: unknown): string {
  if (!v) return '';
  const d = v instanceof Date ? v : new Date(String(v));
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toISOString().replace('T', ' ').split('.')[0];
}

function nights(a: unknown, b: unknown): number {
  const d1 = new Date(String(a));
  const d2 = new Date(String(b));
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 0;
  return Math.max(0, Math.round((d2.getTime() - d1.getTime()) / 86400000));
}

async function appendRow(tab: string, values: (string | number)[]): Promise<void> {
  const sheets = await ensureTabsAndHeaders();
  if (!sheets) return;
  await sheets.spreadsheets.values.append({
    spreadsheetId: spreadsheetId(),
    range: `${tab}!A:A`,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [values] },
  });
}

// Upsert berdasar kolom A (kunci). Jika kunci belum ada → append.
async function upsertRow(tab: string, key: string, values: (string | number)[]): Promise<void> {
  const sheets = await ensureTabsAndHeaders();
  if (!sheets) return;
  const id = spreadsheetId();
  const col = await sheets.spreadsheets.values.get({ spreadsheetId: id, range: `${tab}!A2:A` });
  const idx = (col.data.values || []).findIndex((r) => r[0] === key);
  if (idx === -1) {
    await appendRow(tab, values);
    return;
  }
  const rowNo = idx + 2;
  await sheets.spreadsheets.values.update({
    spreadsheetId: id,
    range: `${tab}!A${rowNo}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [values] },
  });
}

async function fetchInvoice(id: number) {
  const inv = await db.select().from(invoices).where(eq(invoices.id, id)).then((r) => r[0]);
  if (!inv) return null;
  const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id)).orderBy(invoiceItems.id);
  // Fallback rekening: snapshot invoice > default villa > global (invoice lama snapshot-nya null)
  if (!(inv as any).bankAccountNumber && inv.propertyId) {
    const { getVillaBankDefault } = await import('./invoice-service');
    const d = await getVillaBankDefault(inv.propertyId);
    (inv as any).bankName = (inv as any).bankName || d.bankName;
    (inv as any).bankAccountNumber = (inv as any).bankAccountNumber || d.bankAccountNumber;
    (inv as any).bankAccountName = (inv as any).bankAccountName || d.bankAccountName;
  }
  return { inv, items };
}

function invoiceRow(inv: any): (string | number)[] {
  return [
    inv.invoiceNo || '',
    inv.bookingCode || '',
    inv.villaName || '',
    inv.customerName || '',
    inv.customerPhone || '',
    (inv as any).transferName || '',
    fmtDate(inv.checkInDate),
    fmtDate(inv.checkOutDate),
    nights(inv.checkInDate, inv.checkOutDate),
    Number(inv.subTotal || 0),
    Number(inv.totalPrice || 0),
    Number(inv.dpAmount || 0),
    Number(inv.paidAmount || 0),
    Number(inv.dueAmount || 0),
    inv.status || '',
    inv.lifecycleStatus || '',
    inv.paymentMethod || '',
    (inv as any).bankName || '',
    (inv as any).bankAccountNumber || '',
    (inv as any).bankAccountName || '',
    fmtTs(inv.issuedAt),
    fmtTs(inv.updatedAt),
  ];
}

export const SheetsSync = {
  isEnabled: isSheetsEnabled,

  // Dipanggil setelah invoice dibuat: upsert invoice + reservasi + append items.
  async onInvoiceCreated(invoiceId: number): Promise<void> {
    const found = await fetchInvoice(invoiceId);
    if (!found) return;
    const { inv, items } = found;
    await upsertRow('invoices', inv.invoiceNo, invoiceRow(inv));
    const now = new Date().toISOString().replace('T', ' ').split('.')[0];
    for (const it of items) {
      await appendRow('invoice_items', [now, inv.invoiceNo, it.label || '', Number(it.qty || 0), Number(it.price || 0), Number(it.total || 0), it.category || '']);
    }
    await SheetsSync.onBookingChanged(inv.bookingCode).catch(() => {});
  },

  // Dipanggil setelah issue / update / void / close: refresh baris invoice.
  async onInvoiceChanged(invoiceId: number): Promise<void> {
    const found = await fetchInvoice(invoiceId);
    if (!found) return;
    await upsertRow('invoices', found.inv.invoiceNo, invoiceRow(found.inv));
  },

  // Dipanggil setelah pembayaran dicatat: append log + refresh baris invoice.
  async onPayment(invoiceId: number, info: { label: string; type: string; amount: number; method?: string; note?: string }): Promise<void> {
    const found = await fetchInvoice(invoiceId);
    if (!found) return;
    const now = new Date().toISOString().replace('T', ' ').split('.')[0];
    await appendRow('payments', [now, found.inv.invoiceNo, info.label, info.type, Number(info.amount || 0), info.method || '', info.note || '']);
    await upsertRow('invoices', found.inv.invoiceNo, invoiceRow(found.inv));
  },

  // Dipanggil setelah booking dibuat / status berubah: upsert reservasi.
  async onBookingChanged(bookingCode: string | null | undefined): Promise<void> {
    if (!bookingCode) return;
    const booking = await db.select().from(bookings).where(eq(bookings.bookingCode, bookingCode)).then((r) => r[0]);
    if (!booking) return;
    const prop = await db.select({ name: properties.name }).from(properties).where(eq(properties.id, booking.propertyId)).then((r) => r[0]);
    await upsertRow('reservations', booking.bookingCode, [
      booking.bookingCode,
      prop?.name || '',
      booking.customerName || '',
      booking.customerPhone || '',
      fmtDate(booking.checkIn),
      fmtDate(booking.checkOut),
      nights(booking.checkIn, booking.checkOut),
      Number(booking.guestCount || 0),
      Number(booking.totalPrice || 0),
      booking.status || '',
      fmtTs(booking.createdAt),
      fmtTs(booking.updatedAt),
    ]);
  },
};
