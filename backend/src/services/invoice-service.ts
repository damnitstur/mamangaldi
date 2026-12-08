import { db } from '../db';
import { invoices, invoiceItems, invoiceBillings, propertyUnavailableDates, bookings, propertyOperations } from '../db/schema';
import { eq, desc, and, gt, gte, lte, sql, inArray, isNotNull, or, like } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { generateInvoicePdfBuffer } from './invoice-pdf';
import { generateReceiptVoucherPdfBuffer } from './receipt-voucher-pdf';
import { JsonGeneratorService } from './json-generator';
import { GoogleCalendarService } from './google-calendar';
import { SheetsSync } from './google-sheets';
export { generateInvoicePdfBuffer } from './invoice-pdf';
export { generateReceiptVoucherPdfBuffer } from './receipt-voucher-pdf';

// ─── Calendar Sync Helpers ──────────────────────────────
export function getDatesInRange(startDateStr: string, endDateStr: string): string[] {
  if (!startDateStr) return [];
  const startClean = startDateStr.split('T')[0];
  const endClean = endDateStr ? endDateStr.split('T')[0] : startClean;
  if (!endClean || startClean === endClean) return [startClean];

  const dates: string[] = [];
  const [sYear, sMonth, sDay] = startClean.split('-').map(Number);
  const [eYear, eMonth, eDay] = endClean.split('-').map(Number);

  const cur = new Date(Date.UTC(sYear, sMonth - 1, sDay));
  const end = new Date(Date.UTC(eYear, eMonth - 1, eDay));

  while (cur < end) {
    dates.push(cur.toISOString().split('T')[0]);
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates.length > 0 ? dates : [startClean];
}

export async function blockCalendarForInvoice(invoice: {
  propertyId?: number | null;
  invoiceNo?: string | null;
  customerName?: string | null;
  checkInDate?: string | Date | null;
  checkOutDate?: string | Date | null;
  bookingCode?: string | null;
}) {
  try {
    if (!invoice.propertyId || !invoice.checkInDate || !invoice.checkOutDate) {
      return;
    }

    const propertyId = Number(invoice.propertyId);
    const checkInStr = typeof invoice.checkInDate === 'string'
      ? invoice.checkInDate.split('T')[0]
      : (invoice.checkInDate as Date).toISOString().split('T')[0];
    const checkOutStr = typeof invoice.checkOutDate === 'string'
      ? invoice.checkOutDate.split('T')[0]
      : (invoice.checkOutDate as Date).toISOString().split('T')[0];

    const datesToBlock = getDatesInRange(checkInStr, checkOutStr);
    if (datesToBlock.length === 0) return;

    const noteText = `Invoice ${invoice.invoiceNo} - ${invoice.customerName || 'Tamu'}`;

    // Cari bookingId dari tabel bookings jika ada
    let bookingId: number | null = null;
    const lookupCode = invoice.bookingCode || invoice.invoiceNo;
    if (lookupCode) {
      const [b] = await db
        .select({ id: bookings.id })
        .from(bookings)
        .where(eq(bookings.bookingCode, lookupCode))
        .limit(1);
      if (b) bookingId = b.id;
    }

    // Hapus block lama pada tanggal ini untuk villa tersebut agar tidak duplikat
    await db
      .delete(propertyUnavailableDates)
      .where(
        and(
          eq(propertyUnavailableDates.propertyId, propertyId),
          inArray(propertyUnavailableDates.date, datesToBlock)
        )
      );

    // Insert tanggal-tanggal menginap dengan status 'booked' (yang di calendar jadi 'block')
    for (const d of datesToBlock) {
      await db.insert(propertyUnavailableDates).values({
        propertyId,
        date: d,
        reason: 'booked',
        notes: noteText,
        bookingId: bookingId || undefined,
      });
    }

    // Auto-push ke Google Calendar jika terhubung
    try {
      const googleEventId = await GoogleCalendarService.pushBlockEvent(propertyId, {
        type: 'booked',
        reason: noteText,
        startDate: checkInStr,
        endDate: checkOutStr,
      });

      if (googleEventId) {
        await db
          .update(propertyUnavailableDates)
          .set({ googleEventId })
          .where(
            and(
              eq(propertyUnavailableDates.propertyId, propertyId),
              inArray(propertyUnavailableDates.date, datesToBlock)
            )
          );
      }
    } catch (gcalErr: any) {
      console.warn('Gagal push Google Calendar untuk invoice:', gcalErr?.message);
    }

    // Sinkronisasi tanggal & revalidasi website (jalur tanggal P1)
    await JsonGeneratorService.publishAvailabilityChange(propertyId).catch((e) => console.warn('JSON Gen error:', e));
  } catch (err: any) {
    console.error('Error blockCalendarForInvoice:', err);
  }
}

export async function unblockCalendarForInvoice(invoice: {
  propertyId?: number | null;
  invoiceNo?: string | null;
  checkInDate?: string | Date | null;
  checkOutDate?: string | Date | null;
}) {
  try {
    if (!invoice.propertyId || !invoice.checkInDate || !invoice.checkOutDate) {
      return;
    }

    const propertyId = Number(invoice.propertyId);
    const checkInStr = typeof invoice.checkInDate === 'string'
      ? invoice.checkInDate.split('T')[0]
      : (invoice.checkInDate as Date).toISOString().split('T')[0];
    const checkOutStr = typeof invoice.checkOutDate === 'string'
      ? invoice.checkOutDate.split('T')[0]
      : (invoice.checkOutDate as Date).toISOString().split('T')[0];

    const datesToUnblock = getDatesInRange(checkInStr, checkOutStr);
    if (datesToUnblock.length === 0) return;

    // Hapus event di Google Calendar jika ada
    try {
      const targetDates = await db
        .select({ googleEventId: propertyUnavailableDates.googleEventId })
        .from(propertyUnavailableDates)
        .where(
          and(
            eq(propertyUnavailableDates.propertyId, propertyId),
            inArray(propertyUnavailableDates.date, datesToUnblock),
            isNotNull(propertyUnavailableDates.googleEventId)
          )
        );

      const uniqueEventIds = new Set(targetDates.map((t) => t.googleEventId).filter(Boolean) as string[]);
      for (const evId of uniqueEventIds) {
        await GoogleCalendarService.deleteCalendarEvent(propertyId, evId).catch(() => {});
      }
    } catch (delErr: any) {
      console.warn('Gagal auto-delete Google Calendar saat unblock invoice:', delErr?.message);
    }

    // Hapus unavailable dates untuk invoice ini
    await db
      .delete(propertyUnavailableDates)
      .where(
        and(
          eq(propertyUnavailableDates.propertyId, propertyId),
          inArray(propertyUnavailableDates.date, datesToUnblock)
        )
      );

    // Sinkronisasi tanggal & revalidasi website (jalur tanggal P1)
    await JsonGeneratorService.publishAvailabilityChange(propertyId).catch((e) => console.warn('JSON Gen error:', e));
  } catch (err: any) {
    console.error('Error unblockCalendarForInvoice:', err);
  }
}

// ─── Types ──────────────────────────────────────────────
export interface CreateInvoiceInput {
  bookingCode?: string | null;
  propertyId: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  guestName?: string | null;
  villaName: string;
  villaAddress?: string | null;
  subTotal?: number;
  otherFees?: number;
  totalPrice: number;
  dpAmount?: number;
  dailyPricing?: any;
  specialPriceDates?: any;
  lineItems?: any[];
  customWeekdayPrice?: number;
  customFridayPrice?: number;
  customWeekendPrice?: number;
  pax?: number;
  checkInDate?: string;
  checkOutDate?: string;
  isDpPaid?: boolean;
  paymentMethod?: string;
  transferName?: string;
  adminNotes?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankAccountName?: string | null;
}

export interface UpdateInvoiceInput {
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  guestName?: string;
  villaName?: string;
  villaAddress?: string;
  subTotal?: number;
  otherFees?: number;
  totalPrice?: number;
  dpAmount?: number;
  dailyPricing?: any;
  specialPriceDates?: any;
  lineItems?: any[];
  customWeekdayPrice?: number;
  customFridayPrice?: number;
  customWeekendPrice?: number;
  pax?: number;
  checkInDate?: string;
  checkOutDate?: string;
  adminNotes?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
}

export interface IssueInvoiceResult {
  success: boolean;
  data?: any;
  message?: string;
}

export interface InvoiceListResult {
  success: boolean;
  data: { items: any[]; pagination: any };
}

// ─── Helpers ────────────────────────────────────────────
function generateInvoiceNumber(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = String(now.getFullYear()).slice(-2);
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `${year}${month}${day}${randPart}`;
}

async function generateUniqueInvoiceNumber(): Promise<string> {
  while (true) {
    const candidate = generateInvoiceNumber();
    const existing = await db
      .select({ id: invoices.id })
      .from(invoices)
      .where(eq(invoices.invoiceNo, candidate))
      .then((r) => r[0]);
    if (!existing) return candidate;
  }
}

function generateBookingReceiptCode(excludeNo?: string): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = String(now.getFullYear()).slice(-2);
  while (true) {
    const randPart = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${year}${month}${day}${randPart}`;
    if (candidate !== excludeNo) {
      return candidate;
    }
  }
}

async function generateUniqueBookingReceiptCode(excludeNo?: string): Promise<string> {
  while (true) {
    const candidate = generateBookingReceiptCode(excludeNo);
    const existing = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(eq(bookings.bookingCode, candidate))
      .then((r) => r[0]);
    if (!existing) return candidate;
  }
}

function calcTotals(invoice: any) {
  const totalPrice = Number(invoice.totalPrice || 0);
  const dpAmount = Number(invoice.dpAmount || 0);
  const paidFromBillings = Number(invoice.paidAmount || 0);
  const dueAmount = Math.max(0, totalPrice - paidFromBillings);
  const isPaid = paidFromBillings >= totalPrice && totalPrice > 0;
  const status = isPaid ? 'paid' : paidFromBillings > 0 ? 'partial' : 'unpaid';
  return { dueAmount, isPaid, status };
}

// Default rekening global (fallback jika villa + invoice kosong)
export const DEFAULT_BANK_ACCOUNT = {
  bankName: 'BCA',
  bankAccountNumber: process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-',
  bankAccountName: process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI',
};

// Ambil default rekening per villa dari property_operations
export async function getVillaBankDefault(propertyId: number) {
  const [ops] = await db
    .select({
      bankName: propertyOperations.bankName,
      bankAccountNumber: propertyOperations.bankAccountNumber,
      bankAccountName: propertyOperations.bankAccountName,
    })
    .from(propertyOperations)
    .where(eq(propertyOperations.propertyId, propertyId))
    .limit(1);
  return {
    bankName: ops?.bankName || DEFAULT_BANK_ACCOUNT.bankName,
    bankAccountNumber: ops?.bankAccountNumber || DEFAULT_BANK_ACCOUNT.bankAccountNumber,
    bankAccountName: ops?.bankAccountName || DEFAULT_BANK_ACCOUNT.bankAccountName,
  };
}

// Resolve rekening final untuk invoice: custom > villa default > global
export async function resolveInvoiceBank(
  propertyId: number,
  custom?: { bankName?: string | null; bankAccountNumber?: string | null; bankAccountName?: string | null }
) {
  const villaDefault = await getVillaBankDefault(propertyId);
  const hasCustom = Boolean(custom?.bankAccountNumber || custom?.bankName || custom?.bankAccountName);
  if (hasCustom) {
    return {
      bankName: (custom?.bankName || villaDefault.bankName).trim(),
      bankAccountNumber: (custom?.bankAccountNumber || villaDefault.bankAccountNumber).trim(),
      bankAccountName: (custom?.bankAccountName || villaDefault.bankAccountName).trim(),
    };
  }
  return villaDefault;
}



// ─── Format Invoice Response Helper ───────────────────
export function formatInvoiceResponse(inv: any) {
  if (!inv) return inv;
  return {
    ...inv,
    // Provide snake_case fields for admin frontend compatibility
    invoice_no: inv.invoiceNo,
    booking_code: inv.bookingCode,
    property_id: inv.propertyId,
    customer_name: inv.customerName,
    customer_phone: inv.customerPhone,
    customer_email: inv.customerEmail,
    guest_name: inv.guestName,
    villa_name: inv.villaName,
    villa_address: inv.villaAddress,
    sub_total: Number(inv.subTotal || 0),
    other_fees: Number(inv.otherFees || 0),
    total_price: Number(inv.totalPrice || 0),
    dp_amount: Number(inv.dpAmount || 0),
    paid_amount: Number(inv.paidAmount || 0),
    due_amount: Number(inv.dueAmount || 0),
    invoice_total: Number(inv.invoiceTotal || 0),
    deposit_total: Number(inv.depositTotal || 0),
    grand_total_due: Number(inv.grandTotalDue || 0),
    checkin_date: inv.checkInDate,
    checkout_date: inv.checkOutDate,
    check_in_date: inv.checkInDate,
    check_out_date: inv.checkOutDate,
    daily_pricing: inv.dailyPricing,
    special_price_dates: inv.specialPriceDates,
    line_items: inv.lineItems,
    custom_weekday_price: inv.customWeekdayPrice,
    custom_friday_price: inv.customFridayPrice,
    custom_weekend_price: inv.customWeekendPrice,
    payment_method: inv.paymentMethod,
    payment_expires_at: inv.paymentExpiresAt,
    bank_name: inv.bankName || null,
    bank_account_number: inv.bankAccountNumber || null,
    bank_account_name: inv.bankAccountName || null,
    lifecycle_status: inv.lifecycleStatus,
    is_paid: inv.isPaid,
    issued_at: inv.issuedAt,
    issued_by: inv.issuedBy,
    voided_at: inv.voidedAt,
    voided_by: inv.voidedBy,
    void_reason: inv.voidReason,
    closed_at: inv.closedAt,
    closed_by: inv.closedBy,
    admin_notes: inv.adminNotes,
    email_sent_at: inv.emailSentAt,
    email_sent_to: inv.emailSentTo,
    created_at: inv.createdAt,
    updated_at: inv.updatedAt,
  };
}

// ─── Invoice Service ──────────────────────────────────
export const InvoiceService = {
  // ─── LIST ────────────────────────────────────────────
  async list(params: {
    page?: number;
    perPage?: number;
    status?: string;
    search?: string;
    searchType?: string;
    lifecycleStatus?: string;
  }): Promise<InvoiceListResult> {
    const page = params.page || 1;
    const perPage = params.perPage || 20;
    const offset = (page - 1) * perPage;
    const conditions: any[] = [];

    if (params.status) conditions.push(eq(invoices.status, params.status));
    if (params.lifecycleStatus) conditions.push(eq(invoices.lifecycleStatus, params.lifecycleStatus));
    if (params.search && params.searchType) {
      const query = params.search.toLowerCase();
      switch (params.searchType) {
        case 'invoice_no':
          conditions.push(eq(invoices.invoiceNo, params.search));
          break;
        case 'customer_name':
          conditions.push(sql`lower(${invoices.customerName}) LIKE ${`%${query}%`}`);
          break;
        case 'villa_name':
          conditions.push(sql`lower(${invoices.villaName}) LIKE ${`%${query}%`}`);
          break;
        case 'booking_code':
          conditions.push(eq(invoices.bookingCode, params.search));
          break;
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalResult] = await db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(invoices)
      .where(whereClause);
    const total = totalResult?.count || 0;
    const totalPages = Math.ceil(total / perPage);

    const list = await db
      .select()
      .from(invoices)
      .where(whereClause)
      .orderBy(desc(invoices.createdAt))
      .limit(perPage)
      .offset(offset);

    return { success: true, data: { items: list.map(formatInvoiceResponse), pagination: { total, per_page: perPage, current_page: page, last_page: totalPages } } };
  },

  // ─── DETAIL ──────────────────────────────────────────
  async detail(id: number) {
    const invoice = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, id))
      .then((r) => r[0]);

    if (!invoice) return { success: false, message: 'Invoice tidak ditemukan' };

    const items = await db
      .select()
      .from(invoiceItems)
      .where(eq(invoiceItems.invoiceId, id))
      .orderBy(invoiceItems.id);

    const billings = await db
      .select()
      .from(invoiceBillings)
      .where(eq(invoiceBillings.invoiceId, id))
      .orderBy(invoiceBillings.createdAt);

    return { success: true, data: { invoice: formatInvoiceResponse(invoice), items, billings } };
  },

  // ─── CREATE ──────────────────────────────────────────
  async create(input: CreateInvoiceInput) {
    const invoiceNo = await generateUniqueInvoiceNumber();
    const totalPriceNum = Number(input.totalPrice || 0);
    const dpAmountNum = Number(input.dpAmount || 0);
    if (dpAmountNum > totalPriceNum) {
      return { success: false, message: 'DP tidak boleh melebihi Total Harga' };
    }
    // Rekening: custom dari form > default villa > global. Selalu snapshot ke invoice.
    // Dukung snake_case dari admin frontend juga.
    const bankSnapshot = await resolveInvoiceBank(input.propertyId, {
      bankName: input.bankName ?? (input as any).bank_name ?? null,
      bankAccountNumber: input.bankAccountNumber ?? (input as any).bank_account_number ?? null,
      bankAccountName: input.bankAccountName ?? (input as any).bank_account_name ?? null,
    });
    const isDpPaid = input.isDpPaid === undefined ? true : Boolean(input.isDpPaid);
    const invoiceTotalNum = totalPriceNum;
    const depositTotalNum = 0;
    const grandTotalDue = totalPriceNum;

    let paidAmount = 0;
    let dueAmount = totalPriceNum;
    let status = 'unpaid';
    let isFullyPaid = false;

    if (dpAmountNum > 0 && isDpPaid) {
      paidAmount = dpAmountNum;
      dueAmount = Math.max(0, totalPriceNum - dpAmountNum);
      isFullyPaid = dpAmountNum >= totalPriceNum && totalPriceNum > 0;
      status = isFullyPaid ? 'paid' : 'partial';
    } else if (dpAmountNum > 0 && !isDpPaid) {
      paidAmount = 0;
      dueAmount = totalPriceNum;
      status = 'unpaid';
      isFullyPaid = false;
    }

    const newInvoice = await db.transaction(async (tx) => {
      let bookingCode = input.bookingCode || null;
      let bookingId: number | null = null;

      // Jika ada tanggal menginap, buat atau tautkan record reservasi (bookings) otomatis
      if (input.checkInDate && input.checkOutDate) {
        if (!bookingCode) {
          bookingCode = await generateUniqueBookingReceiptCode(invoiceNo);
        }

        const [existingBooking] = await tx
          .select({ id: bookings.id })
          .from(bookings)
          .where(eq(bookings.bookingCode, bookingCode))
          .limit(1);

        if (existingBooking) {
          bookingId = existingBooking.id;
        } else {
          const [newB] = await tx
            .insert(bookings)
            .values({
              bookingCode,
              propertyId: input.propertyId,
              customerName: input.customerName,
              customerPhone: input.customerPhone,
              customerEmail: input.customerEmail || null,
              checkIn: (input.checkInDate as string).split('T')[0],
              checkOut: (input.checkOutDate as string).split('T')[0],
              guestCount: input.pax || 2,
              totalPrice: totalPriceNum.toString(),
              status: 'confirmed',
              notes: `Booking via Invoice ${invoiceNo}`,
            })
            .returning({ id: bookings.id });
          bookingId = newB.id;
        }
      }

      const [invoice] = await tx
        .insert(invoices)
        .values({
          invoiceNo,
          bookingCode,
          propertyId: input.propertyId,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: input.customerEmail || null,
          guestName: input.guestName || null,
          villaName: input.villaName,
          villaAddress: input.villaAddress || null,
          subTotal: input.subTotal || totalPriceNum,
          otherFees: input.otherFees || 0,
          totalPrice: totalPriceNum,
          dpAmount: dpAmountNum,
          paidAmount,
          dueAmount,
          invoiceTotal: invoiceTotalNum,
          depositTotal: depositTotalNum,
          grandTotalDue,
          dailyPricing: input.dailyPricing || null,
          specialPriceDates: input.specialPriceDates || null,
          lineItems: input.lineItems || null,
          customWeekdayPrice: input.customWeekdayPrice || null,
          customFridayPrice: input.customFridayPrice || null,
          customWeekendPrice: input.customWeekendPrice || null,
          paymentMethod: input.paymentMethod || null,
          bankName: bankSnapshot.bankName,
          bankAccountNumber: bankSnapshot.bankAccountNumber,
          bankAccountName: bankSnapshot.bankAccountName,
          pax: input.pax || null,
          checkInDate: input.checkInDate || null,
          checkOutDate: input.checkOutDate || null,
          adminNotes: input.adminNotes || null,
          status,
          isPaid: isFullyPaid,
          lifecycleStatus: 'draft',
        } as any)
        .returning();

      if (Array.isArray(input.lineItems) && input.lineItems.length > 0) {
        for (const item of input.lineItems) {
          await tx.insert(invoiceItems).values({
            invoiceId: invoice.id,
            date: item.date || null,
            label: item.label || item.description || '',
            qty: item.quantity || item.qty || 1,
            price: item.unitPrice || item.price || 0,
            total: item.total || 0,
            note: item.note || null,
            category: item.category || 'accommodation',
            itemType: item.itemType || null,
            paymentType: item.paymentType || null,
            isPayment: item.isPayment || false,
          } as any);
        }
      }

      if (dpAmountNum > 0 && isDpPaid) {
        const uuid = randomUUID();
        await tx.insert(invoiceBillings).values({
          uuid,
          invoiceId: invoice.id,
          label: 'Tagihan DP',
          billingType: 'down_payment',
          amount: dpAmountNum,
          status: 'paid',
          issuedAt: new Date(),
          paidAt: new Date(),
          paymentMethod: input.paymentMethod || 'transfer',
          notes: input.transferName ? `Pentransfer: ${input.transferName}` : null,
        } as any);
      }

      return invoice;
    });

    if (newInvoice.lifecycleStatus === 'issued') {
      await blockCalendarForInvoice(newInvoice);
    }

    // Sync Google Sheets (fire-and-forget, tidak menghambat response)
    SheetsSync.onInvoiceCreated(newInvoice.id).catch((e) => console.warn('[SheetsSync] onInvoiceCreated:', e?.message || e));

    return { success: true, message: 'Invoice berhasil dibuat', data: formatInvoiceResponse(newInvoice) };
  },

  // ─── UPDATE ──────────────────────────────────────────
  async update(id: number, input: UpdateInvoiceInput) {
    const invoice = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, id))
      .then((r) => r[0]);

    if (!invoice) return { success: false, message: 'Invoice tidak ditemukan' };
    if (invoice.lifecycleStatus !== 'draft') {
      return { success: false, message: `Invoice tidak dapat diedit. Status: ${invoice.lifecycleStatus}` };
    }

    const updateData: any = { updatedAt: new Date() };
    const allowedFields = [
      'customerName', 'customerPhone', 'customerEmail', 'guestName',
      'villaName', 'villaAddress', 'subTotal', 'otherFees', 'totalPrice',
      'dpAmount', 'dailyPricing', 'specialPriceDates', 'lineItems',
      'customWeekdayPrice', 'customFridayPrice', 'customWeekendPrice',
      'pax', 'checkInDate', 'checkOutDate', 'adminNotes',
      'bankName', 'bankAccountNumber', 'bankAccountName',
    ];

    for (const field of allowedFields) {
      if (input[field as keyof UpdateInvoiceInput] !== undefined) {
        updateData[field] = input[field as keyof UpdateInvoiceInput];
      }
    }
    // Alias snake_case dari admin frontend
    const snakeMap: Record<string, string> = {
      bank_name: 'bankName',
      bank_account_number: 'bankAccountNumber',
      bank_account_name: 'bankAccountName',
    };
    for (const [snake, camel] of Object.entries(snakeMap)) {
      if ((input as any)[snake] !== undefined && updateData[camel] === undefined) {
        updateData[camel] = (input as any)[snake];
      }
    }

    if (updateData.totalPrice !== undefined || updateData.dpAmount !== undefined) {
      const totalPrice = Number(updateData.totalPrice || invoice.totalPrice);
      const dpAmount = Number(updateData.dpAmount || invoice.dpAmount);
      updateData.dueAmount = Math.max(0, totalPrice - dpAmount);
      updateData.isPaid = false;
      updateData.status = dpAmount > 0 ? 'partial' : 'unpaid';
    }

    if (updateData.lineItems !== undefined) {
      await db.delete(invoiceItems).where(eq(invoiceItems.invoiceId, id));
      if (Array.isArray(updateData.lineItems) && updateData.lineItems.length > 0) {
        for (const item of updateData.lineItems) {
          await db.insert(invoiceItems).values({
            invoiceId: id,
            date: item.date || null,
            label: item.label || item.description || '',
            qty: item.quantity || item.qty || 1,
            price: item.unitPrice || item.price || 0,
            total: item.total || 0,
            note: item.note || null,
            category: item.category || 'accommodation',
            itemType: item.itemType || null,
            paymentType: item.paymentType || null,
            isPayment: item.isPayment || false,
          } as any);
        }
      }
    }

    const [updated] = await db
      .update(invoices)
      .set(updateData)
      .where(eq(invoices.id, id))
      .returning();

    SheetsSync.onInvoiceChanged(id).catch((e) => console.warn('[SheetsSync] onInvoiceChanged:', e?.message || e));

    return { success: true, message: 'Invoice diperbarui', data: updated };
  },

  // ─── ISSUE ──────────────────────────────────────────
  async issue(id: number): Promise<IssueInvoiceResult> {
    const invoice = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, id))
      .then((r) => r[0]);

    if (!invoice) return { success: false, message: 'Invoice tidak ditemukan' };
    if (invoice.lifecycleStatus !== 'draft') {
      return { success: false, message: `Hanya invoice dengan status draft yang bisa di-issue. Current: ${invoice.lifecycleStatus}` };
    }

    const { dueAmount, isPaid, status } = calcTotals(invoice);
    const [updated] = await db
      .update(invoices)
      .set({ lifecycleStatus: 'issued', issuedAt: new Date(), dueAmount: String(dueAmount), isPaid, status, updatedAt: new Date() })
      .where(eq(invoices.id, id))
      .returning();

    // Otomatis blokir kalender villa (status 'block' / 'booked')
    await blockCalendarForInvoice(updated);

    SheetsSync.onInvoiceChanged(id).catch((e) => console.warn('[SheetsSync] onInvoiceChanged:', e?.message || e));

    return { success: true, message: 'Invoice berhasil di-issue', data: updated };
  },

  // ─── VOID ────────────────────────────────────────────
  async void(id: number, reason: string) {
    if (!reason) return { success: false, message: 'Alasan void wajib diisi' };

    const invoice = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, id))
      .then((r) => r[0]);

    if (!invoice) return { success: false, message: 'Invoice tidak ditemukan' };
    if (invoice.lifecycleStatus === 'closed' || invoice.lifecycleStatus === 'void') {
      return { success: false, message: 'Invoice sudah dalam terminal state' };
    }

    const billings = await db
      .select()
      .from(invoiceBillings)
      .where(eq(invoiceBillings.invoiceId, id))
      .then((r) => r.filter((b: any) => b.status === 'paid'));

    if (billings.length > 0) {
      return { success: false, message: 'Tidak bisa void invoice yang sudah memiliki pembayaran. Batalkan pembayaran terlebih dahulu.' };
    }

    const [updated] = await db
      .update(invoices)
      .set({ lifecycleStatus: 'void', voidedAt: new Date(), voidReason: reason, updatedAt: new Date() })
      .where(eq(invoices.id, id))
      .returning();

    // Batalkan status booking di tabel bookings jika ada
    if (invoice.bookingCode) {
      await db
        .update(bookings)
        .set({ status: 'cancelled' })
        .where(eq(bookings.bookingCode, invoice.bookingCode));
    }

    // Otomatis unblock kalender villa jika invoice dibatalkan/void
    await unblockCalendarForInvoice(invoice);

    SheetsSync.onInvoiceChanged(id).catch((e) => console.warn('[SheetsSync] onInvoiceChanged:', e?.message || e));

    return { success: true, message: 'Invoice berhasil di-void', data: updated };
  },

  // ─── CLOSE ───────────────────────────────────────────
  async close(id: number) {
    const invoice = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, id))
      .then((r) => r[0]);

    if (!invoice) return { success: false, message: 'Invoice tidak ditemukan' };
    if (invoice.lifecycleStatus !== 'issued') {
      return { success: false, message: 'Hanya invoice yang sudah di-issue yang bisa ditutup' };
    }

    const [updated] = await db
      .update(invoices)
      .set({ lifecycleStatus: 'closed', closedAt: new Date(), updatedAt: new Date() })
      .where(eq(invoices.id, id))
      .returning();

    SheetsSync.onInvoiceChanged(id).catch((e) => console.warn('[SheetsSync] onInvoiceChanged:', e?.message || e));

    return { success: true, message: 'Invoice berhasil ditutup', data: updated };
  },

  // ─── RECORD PAYMENT ─────────────────────────────────
  async recordPayment(id: number, amount: number, billingType?: string, note?: string, paymentMethod?: string) {
    if (!amount || Number(amount) <= 0) return { success: false, message: 'Jumlah pembayaran harus lebih dari 0' };

    const paymentAmount = Number(amount);
    const uuid = randomUUID();

    const result = await db.transaction(async (tx) => {
      const invoice = await tx
        .select()
        .from(invoices)
        .where(eq(invoices.id, id))
        .then((r) => r[0]);

      if (!invoice) throw new Error('Invoice tidak ditemukan');

      await tx.insert(invoiceBillings).values({
        uuid,
        invoiceId: id,
        label: billingType === 'down_payment' ? 'Tagihan DP' : 'Pelunasan',
        billingType: billingType || 'settlement',
        amount: paymentAmount,
        status: 'paid',
        paymentMethodMode: paymentMethod || 'both',
        issuedAt: new Date(),
        paidAt: new Date(),
        ...(note ? { note } : {}),
      } as any);

      const allPaidBillings = await tx
        .select()
        .from(invoiceBillings)
        .where(and(eq(invoiceBillings.invoiceId, id), eq(invoiceBillings.status, 'paid')))
        .then((r) => r);

      const totalPaid = allPaidBillings.reduce((sum: number, b: any) => sum + Number(b.amount), 0);
      const totalPrice = Number(invoice.totalPrice);
      const newDueAmount = Math.max(0, totalPrice - totalPaid);
      const newIsPaid = totalPaid >= totalPrice && totalPrice > 0;
      const newStatus = newIsPaid ? 'paid' : totalPaid > 0 ? 'partial' : 'unpaid';

      const [updated] = await tx
        .update(invoices)
        .set({ paidAmount: String(totalPaid), dueAmount: String(newDueAmount), isPaid: newIsPaid, status: newStatus, updatedAt: new Date() })
        .where(eq(invoices.id, id))
        .returning();

      // Jika lunas dan ada bookingCode terkait, konfirmasi booking di tabel bookings
      if (newIsPaid && invoice.bookingCode) {
        await tx
          .update(bookings)
          .set({ status: 'confirmed', updatedAt: new Date() })
          .where(eq(bookings.bookingCode, invoice.bookingCode));
      }

      return updated;
    });

    if (result.isPaid) {
      JsonGeneratorService.publishAvailabilityChange(result.propertyId as number).catch(() => {});
    }

    // Sync Google Sheets: append log pembayaran + refresh baris invoice
    SheetsSync.onPayment(id, {
      label: billingType === 'down_payment' ? 'Tagihan DP' : 'Pelunasan',
      type: billingType || 'settlement',
      amount: paymentAmount,
      method: paymentMethod || 'transfer',
      note: note || '',
    }).catch((e) => console.warn('[SheetsSync] onPayment:', e?.message || e));

    return { success: true, message: 'Pembayaran berhasil dicatat', data: result };
  },

  // ─── DELETE ──────────────────────────────────────────
  async delete(id: number) {
    const invoice = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, id))
      .then((r) => r[0]);

    if (!invoice) return { success: false, message: 'Invoice tidak ditemukan' };
    if (invoice.lifecycleStatus !== 'draft') {
      return { success: false, message: `Hanya invoice dengan status draft yang bisa dihapus. Current: ${invoice.lifecycleStatus}` };
    }

    await db.delete(invoices).where(eq(invoices.id, id));
    return { success: true, message: 'Invoice berhasil dihapus' };
  },

  // ─── STATS ───────────────────────────────────────────
  async stats(fromDate?: string, toDate?: string) {
    const conditions: any[] = [];
    if (fromDate) conditions.push(gte(invoices.createdAt, new Date(fromDate)));
    if (toDate) conditions.push(lte(invoices.createdAt, new Date(toDate)));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const result = await db
      .select({
        total: sql<number>`cast(count(*) as integer)`,
        unpaid: sql<number>`cast(sum(case when ${invoices.status} = 'unpaid' then 1 else 0 end) as integer)`,
        partial: sql<number>`cast(sum(case when ${invoices.status} = 'partial' then 1 else 0 end) as integer)`,
        paid: sql<number>`cast(sum(case when ${invoices.status} = 'paid' then 1 else 0 end) as integer)`,
        totalAmount: sql<number>`cast(sum(${invoices.totalPrice}) as numeric)`,
        totalPaid: sql<number>`cast(sum(${invoices.paidAmount}) as numeric)`,
      })
      .from(invoices)
      .where(whereClause)
      .then((r) => r[0]);

    return { success: true, data: result };
  },

  // ─── SEARCH BY INVOICE NO ────────────────────────────
  async searchByNo(invoiceNo: string) {
    const rawNo = (invoiceNo || '').trim();
    const cleanNo = rawNo.replace(/^ELH-?/i, '').replace(/-/g, '');
    const list = await db
      .select()
      .from(invoices)
      .where(
        or(
          eq(invoices.invoiceNo, rawNo),
          eq(invoices.invoiceNo, cleanNo),
          like(invoices.invoiceNo, `%${cleanNo}%`),
          eq(invoices.bookingCode, rawNo),
          like(invoices.bookingCode, `%${cleanNo}%`)
        )
      )
      .orderBy(desc(invoices.createdAt));

    return { success: true, data: { items: list.map(formatInvoiceResponse) } };
  },

  // ─── PDF ─────────────────────────────────────────────
  async getPdfBuffer(id: number): Promise<Buffer> {
    return generateInvoicePdfBuffer(id);
  },

  async getReceiptVoucherPdfBuffer(id: number): Promise<Buffer> {
    return generateReceiptVoucherPdfBuffer(id);
  },
};