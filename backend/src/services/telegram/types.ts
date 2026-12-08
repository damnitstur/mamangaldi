import { Telegraf, Context } from 'telegraf';

// ─── Admin Whitelist ──────────────────────────────────
export const ADMIN_IDS: number[] = (process.env.TELEGRAM_ADMIN_IDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
  .map(Number);

export function isAdmin(userId: number): boolean {
  return ADMIN_IDS.includes(userId);
}

// ─── Rate Limiter ──────────────────────────────────────
export interface RateLimitEntry {
  count: number;
  firstRequestAt: number;
  lastActionAt: number;
  actionCount: number;
}

const rateLimits = new Map<number, RateLimitEntry>();
const INVOICE_CREATE_LIMIT = 5;
const INVOICE_CREATE_WINDOW_MS = 5 * 60 * 1000;

export function checkRateLimit(userId: number): boolean {
  const now = Date.now();
  let entry = rateLimits.get(userId);
  if (!entry) {
    entry = { count: 0, firstRequestAt: now, lastActionAt: now, actionCount: 0 };
    rateLimits.set(userId, entry);
  }
  if (now - entry.firstRequestAt > INVOICE_CREATE_WINDOW_MS) {
    entry.count = 0;
    entry.firstRequestAt = now;
    entry.actionCount = 0;
  }
  entry.actionCount++;
  if (entry.actionCount > INVOICE_CREATE_LIMIT) return false;
  entry.lastActionAt = now;
  return true;
}

// ─── Bot State & Data Interfaces ───────────────────────
export interface VillaOption {
  id: number;
  name: string;
  extraBedFee?: number;
  extraBedCapacity?: number;
  floatiesIncluded?: boolean;
  floatiesIsFree?: boolean;
  floatiesFee?: number;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
}

export interface ParsedBookingData {
  customerName: string;
  transferName?: string;
  customerPhone: string;
  checkInDate: string;
  checkOutDate: string;
  rawCheckIn?: string;
  rawCheckOut?: string;
  arrivalTime?: string;
  pax?: number;
  villaPrice: number;
  extraBedQty: number;
  extraBedFee: number;
  extraBedTotal: number;
  tambahan?: string;
  tambahanFee?: number;
  totalPrice: number;
  dpAmount: number;
  isDpPaid: boolean;
  statusDpLabel: string;
  vehicleCount?: string;
  paymentMethod?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  dueAmount: number;
}

export interface BotState {
  step: string;
  data: Partial<ParsedBookingData>;
  villaOptions?: VillaOption[];
  selectedVilla?: VillaOption;
  isProcessing?: boolean;
  checkedDates?: {
    checkIn: string;
    checkOut: string;
  };
  paymentTargetInvoice?: {
    id: number;
    invoiceNo: string;
    dueAmount: number;
    totalPrice: number;
    customerName: string;
  };
  // ─── Riwayat chat untuk wipe sensitif ──────────────────
  // chatId: chat Telegram tempat sesi berjalan.
  // historyIds: message_id bot + user selama sesi (maks 100, FIFO).
  chatId?: number;
  historyIds?: number[];
}

export const states = new Map<number, BotState>();

const MAX_HISTORY_IDS = 100;
const SESSION_STARTER_RE = /^\/(invoice|ketersediaan|cek|kalender|pdf|bayar|hapus|clear|batal|cancel)\b/i;

// Gabung state baru tanpa membuang riwayat yang sudah terlacak.
export function setSessionState(userId: number, next: BotState): void {
  const prev = states.get(userId);
  if (prev) {
    if (!next.chatId && prev.chatId) next.chatId = prev.chatId;
    if (!next.historyIds && prev.historyIds) next.historyIds = prev.historyIds;
  }
  states.set(userId, next);
}

// ─── Riwayat PESAN BOT saja (pesan user tidak pernah dihapus) ───
// Setiap balasan bot dicatat di sini terlepas dari ada/tidaknya sesi,
// agar /batal bisa menghapusnya nanti (misal balasan /start).
// historyIds di BotState tetap mencatat pesan masuk untuk keperluan sesi,
// tapi wipe hanya menghapus ID yang ada di botMessages.
export const botMessages = new Map<number, { chatId: number; ids: number[] }>();

export function trackBotMessage(userId: number, chatId: number | undefined, messageId: number | undefined): void {
  if (!chatId || !messageId) return;
  let entry = botMessages.get(userId);
  if (!entry) {
    entry = { chatId, ids: [] };
    botMessages.set(userId, entry);
  }
  entry.chatId = chatId;
  if (!entry.ids.includes(messageId)) {
    entry.ids.push(messageId);
    if (entry.ids.length > MAX_HISTORY_IDS) {
      entry.ids = entry.ids.slice(-MAX_HISTORY_IDS);
    }
  }
}

// Lacak pesan MASUK user ke sesi (untuk chatId + shell sesi).
// Pesan user tidak pernah dihapus — hanya dipakai menjaga sesi.
export function trackSessionMessage(userId: number, chatId: number | undefined, messageId: number | undefined, opts?: { createShell?: boolean; text?: string }): void {
  if (!chatId || !messageId) return;
  const existing = states.get(userId);
  if (existing) {
    existing.chatId = chatId;
    if (!existing.historyIds) existing.historyIds = [];
    if (!existing.historyIds.includes(messageId)) {
      existing.historyIds.push(messageId);
      if (existing.historyIds.length > MAX_HISTORY_IDS) {
        existing.historyIds = existing.historyIds.slice(-MAX_HISTORY_IDS);
      }
    }
    return;
  }
  if (opts?.createShell && opts?.text && SESSION_STARTER_RE.test(opts.text.trim())) {
    states.set(userId, { step: '', data: {}, chatId, historyIds: [messageId] });
  }
}

// Hapus semua PESAN BOT yang terlacak + tutup sesi. Pesan user tidak
// pernah dihapus. Best-effort: pesan tua / sudah terhapus diabaikan.
export async function clearSessionHistory(userId: number): Promise<{ deleted: number; total: number }> {
  return clearSessionHistoryExcept(userId, []);
}

// Sama, tapi pertahankan message_id tertentu (misal PDF hasil akhir).
// State tetap ditutup; pesan yg dipertahankan tidak dihapus.
export async function clearSessionHistoryExcept(userId: number, keepIds: number[]): Promise<{ deleted: number; total: number }> {
  const state = states.get(userId);
  const entry = botMessages.get(userId);
  const keep = new Set(keepIds.filter(Boolean));
  const ids = [...new Set(entry?.ids || [])].filter((mid) => !keep.has(mid));
  const chatId = entry?.chatId ?? state?.chatId;
  states.delete(userId);
  botMessages.delete(userId);
  // Daftarkan ulang pesan yg dipertahankan agar wipe berikutnya bisa menjangkaunya
  if (chatId && keep.size > 0) {
    botMessages.set(userId, { chatId, ids: [...keep] });
  }
  if (!bot || !chatId || ids.length === 0) return { deleted: 0, total: ids.length };
  let deleted = 0;
  for (const mid of ids) {
    try {
      await bot.telegram.deleteMessage(chatId, mid);
      deleted++;
    } catch {
      // abaikan: terlalu tua, sudah dihapus, atau tidak ada hak
    }
  }
  return { deleted, total: ids.length };
}

export const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
export const bot = TELEGRAM_BOT_TOKEN ? new Telegraf(TELEGRAM_BOT_TOKEN) : null;

export function getUserInfo(c: Context): { id: number; firstName: string } {
  const from = c.from!;
  return { id: from.id, firstName: from.first_name || '' };
}
