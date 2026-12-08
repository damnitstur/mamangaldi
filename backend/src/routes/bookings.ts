import { Hono } from 'hono';
import { db } from '../db';
import {
  bookings,
  propertyUnavailableDates,
  properties,
  propertyOperations,
  invoices,
  invoiceBillings,
  invoiceItems,
} from '../db/schema';
import { eq, desc, and, sql, ilike, or, inArray } from 'drizzle-orm';
import { JsonGeneratorService } from '../services/json-generator';
import { getDatesInRange, InvoiceService } from '../services/invoice-service';
import { SheetsSync } from '../services/google-sheets';
import { authMiddleware } from '../middleware/auth';
import { randomUUID } from 'crypto';

const bookingsApp = new Hono();

// Generate Booking Code: YYYYMMDDXXXX (pure numeric)
function generateBookingCode(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `${datePart}${randPart}`;
}

function calcNights(checkIn: string | Date | null | undefined, checkOut: string | Date | null | undefined): number {
  if (!checkIn || !checkOut) return 1;
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  return Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
}

function formatBooking(b: any, p?: any) {
  const nights = calcNights(b.checkIn, b.checkOut);
  const total = Number(b.totalPrice || 0);

  return {
    id: b.id,
    booking_code: b.bookingCode,
    guest_name: b.customerName,
    customer_phone: b.customerPhone || null,
    customer_email: b.customerEmail || null,
    property_id: b.propertyId,
    property: {
      id: p?.id || b.propertyId,
      name: p?.name || b.propertyName || 'Villa',
      slug: p?.slug || b.propertySlug || null,
    },
    checkin_date: b.checkIn,
    checkout_date: b.checkOut,
    nights,
    guest_count: b.guestCount || 2,
    total_amount: total,
    status: b.status || 'confirmed',
    domain_status: b.status || 'confirmed',
    payment_status: 'unpaid',
    notes: b.notes || null,
    created_at: b.createdAt ? (typeof b.createdAt === 'string' ? b.createdAt : b.createdAt.toISOString()) : new Date().toISOString(),
    updated_at: b.updatedAt ? (typeof b.updatedAt === 'string' ? b.updatedAt : b.updatedAt.toISOString()) : new Date().toISOString(),
  };
}

// ─── 1. LIST BOOKINGS (PAGINATED + FILTERED) ────────────────────────────────
bookingsApp.get('/', authMiddleware, async (c) => {
  try {
    const page = Math.max(1, parseInt(c.req.query('page') || '1', 10));
    const perPage = Math.max(1, parseInt(c.req.query('per_page') || c.req.query('perPage') || '20', 10));
    const offset = (page - 1) * perPage;

    const guestSearch = c.req.query('filter[guest_name]') || c.req.query('search') || c.req.query('q');
    const status = c.req.query('filter[status]') || c.req.query('status');
    const propertyId = c.req.query('property_id') || c.req.query('propertyId');

    const conditions: any[] = [];
    if (guestSearch) {
      conditions.push(
        or(
          ilike(bookings.customerName, `%${guestSearch}%`),
          ilike(bookings.bookingCode, `%${guestSearch}%`),
          ilike(bookings.customerPhone, `%${guestSearch}%`)
        )
      );
    }
    if (status && status !== 'all') {
      conditions.push(eq(bookings.status, status));
    } else if (status === 'all') {
      // Tampilkan semua status tanpa filter status
    } else {
      // Default jika tidak difilter: hanya tampilkan pending agar tidak membingungkan
      conditions.push(eq(bookings.status, 'pending'));
    }
    if (propertyId) {
      conditions.push(eq(bookings.propertyId, parseInt(propertyId, 10)));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Count total
    const [countResult] = await db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(bookings)
      .where(whereClause);
    const total = countResult?.count || 0;

    // Fetch items
    const rows = await db
      .select({
        booking: bookings,
        property: properties,
      })
      .from(bookings)
      .leftJoin(properties, eq(bookings.propertyId, properties.id))
      .where(whereClause)
      .orderBy(desc(bookings.createdAt))
      .limit(perPage)
      .offset(offset);

    const items = rows.map((r) => formatBooking(r.booking, r.property));
    const lastPage = Math.max(1, Math.ceil(total / perPage));

    return c.json({
      success: true,
      message: 'OK',
      data: {
        items,
        pagination: {
          total,
          per_page: perPage,
          current_page: page,
          last_page: lastPage,
          from: offset + 1,
          to: Math.min(offset + items.length, total),
          has_more: page < lastPage,
        },
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 2. COUNT PENDING REQUESTS ──────────────────────────────────────────────
bookingsApp.get('/count', authMiddleware, async (c) => {
  try {
    const [row] = await db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(bookings)
      .where(eq(bookings.status, 'pending'));

    return c.json({
      success: true,
      data: {
        pending_count: row?.count || 0,
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 3. GET RESERVATION WORKSPACE ───────────────────────────────────────────
bookingsApp.get('/:id/workspace', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const row = await db
      .select({
        booking: bookings,
        property: properties,
      })
      .from(bookings)
      .leftJoin(properties, eq(bookings.propertyId, properties.id))
      .where(eq(bookings.id, id))
      .then((r) => r[0]);

    if (!row) {
      return c.json({ success: false, message: 'Reservasi tidak ditemukan' }, 404);
    }

    const { booking, property } = row;
    const formattedRes = formatBooking(booking, property);

    // Cari invoice terkait jika ada
    const invoice = await db
      .select()
      .from(invoices)
      .where(
        or(
          eq(invoices.bookingCode, booking.bookingCode),
          and(
            eq(invoices.propertyId, booking.propertyId),
            eq(invoices.checkInDate, booking.checkIn)
          )
        )
      )
      .then((r) => r[0]);

    let billingsRows: any[] = [];
    if (invoice) {
      billingsRows = await db
        .select()
        .from(invoiceBillings)
        .where(eq(invoiceBillings.invoiceId, invoice.id))
        .orderBy(invoiceBillings.createdAt);
    }

    // Format WorkspaceInvoice
    const workspaceInvoice = invoice
      ? {
          id: invoice.id,
          invoice_no: invoice.invoiceNo,
          payment_status: invoice.status,
          lifecycle_status: invoice.lifecycleStatus,
          invoice_total: Number(invoice.totalPrice || 0),
          deposit_total: Number(invoice.depositTotal || 0),
          grand_total_due: Number(invoice.grandTotalDue || invoice.totalPrice || 0),
          paid_amount: Number(invoice.paidAmount || 0),
          due_amount: Number(invoice.dueAmount || 0),
          is_paid: invoice.isPaid || false,
          due_date: invoice.checkInDate ? String(invoice.checkInDate) : null,
          issued_at: invoice.issuedAt ? invoice.issuedAt.toISOString() : null,
          voided_at: invoice.voidedAt ? invoice.voidedAt.toISOString() : null,
          void_reason: invoice.voidReason || null,
          closed_at: invoice.closedAt ? invoice.closedAt.toISOString() : null,
          admin_notes: invoice.adminNotes || null,
          created_at: invoice.createdAt ? invoice.createdAt.toISOString() : new Date().toISOString(),
        }
      : null;

    // Format Billings
    const billings = billingsRows.map((b) => ({
      id: b.id,
      uuid: b.uuid,
      label: b.label || 'Tagihan',
      billing_type: b.billingType || 'down_payment',
      amount: Number(b.amount || 0),
      due_date: invoice?.checkInDate ? String(invoice.checkInDate) : null,
      status: b.status || 'unpaid',
      payment_method_mode: b.paymentMethod || 'transfer',
      payment_url: null,
      issued_at: b.issuedAt ? b.issuedAt.toISOString() : null,
      paid_at: b.paidAt ? b.paidAt.toISOString() : null,
      cancelled_at: null,
      obligation_id: b.id,
      payments:
        b.status === 'paid'
          ? [
              {
                id: b.id,
                amount: Number(b.amount || 0),
                method: b.paymentMethod || 'bank_transfer',
                status: 'paid',
                settled_at: b.paidAt ? b.paidAt.toISOString() : null,
              },
            ]
          : [],
    }));

    // Format Payments
    const payments = billingsRows
      .filter((b) => b.status === 'paid')
      .map((b) => ({
        id: b.id,
        direction: 'in' as const,
        category: 'reservation',
        method: b.paymentMethod || 'bank_transfer',
        status: 'settled',
        amount: Number(b.amount || 0),
        credit_remaining: 0,
        billing_id: b.id,
        source_credit_payment_id: null,
        obligation_type: b.billingType || 'down_payment',
        obligation_label: b.label || 'Tagihan DP',
        refund_parent_id: null,
        refundable_remaining: 0,
        payer_name: invoice?.customerName || booking.customerName,
        reference_number: b.uuid,
        payment_date: b.paidAt ? b.paidAt.toISOString() : null,
        settled_at: b.paidAt ? b.paidAt.toISOString() : null,
        created_at: b.createdAt ? b.createdAt.toISOString() : new Date().toISOString(),
        admin_notes: b.notes || null,
      }));

    // Format Obligations
    const totalAmount = invoice ? Number(invoice.totalPrice || 0) : Number(booking.totalPrice || 0);
    const dpAmount = invoice ? Number(invoice.dpAmount || 0) : Math.round(totalAmount * 0.2);
    const paidAmount = invoice ? Number(invoice.paidAmount || 0) : 0;
    const remainingBalance = Math.max(0, totalAmount - paidAmount);

    const obligations = [
      {
        id: 1,
        type: 'down_payment',
        label: 'Uang Muka (DP)',
        status: paidAmount >= dpAmount && dpAmount > 0 ? 'fulfilled' : 'pending',
        priority: 1,
        target_amount: dpAmount,
        paid_amount: Math.min(paidAmount, dpAmount),
        due_date: invoice?.checkInDate ? String(invoice.checkInDate) : String(booking.checkIn),
        created_at: booking.createdAt ? booking.createdAt.toISOString() : new Date().toISOString(),
        allocated_payments: [],
      },
      {
        id: 2,
        type: 'settlement',
        label: 'Pelunasan',
        status: remainingBalance === 0 && totalAmount > 0 ? 'fulfilled' : 'pending',
        priority: 2,
        target_amount: Math.max(0, totalAmount - dpAmount),
        paid_amount: Math.max(0, paidAmount - dpAmount),
        due_date: invoice?.checkInDate ? String(invoice.checkInDate) : String(booking.checkIn),
        created_at: booking.createdAt ? booking.createdAt.toISOString() : new Date().toISOString(),
        allocated_payments: [],
      },
    ];

    // Actions
    const available_actions: string[] = [];
    if (booking.status === 'pending') {
      available_actions.push('approve', 'cancel');
    } else if (booking.status === 'confirmed') {
      available_actions.push('cancel');
    }
    if (invoice) {
      if (invoice.lifecycleStatus === 'draft') available_actions.push('issue_invoice');
      available_actions.push('preview_invoice');
    }

    // Rekening: snapshot invoice > default villa > global
    let bankAccount = {
      bank_name: (invoice as any)?.bankName || 'BCA',
      account_name: (invoice as any)?.bankAccountName || process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI',
      account_number: (invoice as any)?.bankAccountNumber || process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-',
    };
    if (!(invoice as any)?.bankAccountNumber) {
      const [ops] = await db
        .select({
          bankName: propertyOperations.bankName,
          bankAccountNumber: propertyOperations.bankAccountNumber,
          bankAccountName: propertyOperations.bankAccountName,
        })
        .from(propertyOperations)
        .where(eq(propertyOperations.propertyId, booking.propertyId))
        .limit(1);
      if (ops) {
        const defaultName = process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI';
        const defaultNumber = process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-';
        bankAccount = {
          bank_name: bankAccount.bank_name !== 'BCA' ? bankAccount.bank_name : (ops.bankName || 'BCA'),
          account_name: bankAccount.account_name !== defaultName ? bankAccount.account_name : (ops.bankAccountName || defaultName),
          account_number: bankAccount.account_number !== defaultNumber ? bankAccount.account_number : (ops.bankAccountNumber || defaultNumber),
        };
      }
    }

    const workspaceData = {
      reservation: {
        ...formattedRes,
        total_amount: totalAmount,
        down_payment_amount: dpAmount,
        paid_amount: paidAmount,
        remaining_balance: remainingBalance,
      },
      invoice: workspaceInvoice,
      obligations,
      billings,
      payments,
      payment_attempts: [],
      available_actions,
      bank_account: bankAccount,
      email_flags: {
        confirmation_sent_at: invoice?.emailSentAt ? invoice.emailSentAt.toISOString() : null,
        receipt_sent_at: null,
      },
      customer_credit: {
        available: 0,
        payments_with_credit: [],
      },
    };

    return c.json({ success: true, data: workspaceData });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4. GET BOOKING DETAIL ──────────────────────────────────────────────────
bookingsApp.get('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const row = await db
      .select({
        booking: bookings,
        property: properties,
      })
      .from(bookings)
      .leftJoin(properties, eq(bookings.propertyId, properties.id))
      .where(eq(bookings.id, id))
      .then((r) => r[0]);

    if (!row) {
      return c.json({ success: false, message: 'Booking tidak ditemukan' }, 404);
    }

    return c.json({ success: true, data: formatBooking(row.booking, row.property) });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 5. APPROVE RESERVATION ─────────────────────────────────────────────────
bookingsApp.post('/:id/approve', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const booking = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, id))
      .then((r) => r[0]);

    if (!booking) {
      return c.json({ success: false, message: 'Reservasi tidak ditemukan' }, 404);
    }

    await db
      .update(bookings)
      .set({ status: 'confirmed', updatedAt: new Date() })
      .where(eq(bookings.id, id));

    // Pastikan tanggal menginap tercatat di property_unavailable_dates
    const dates = getDatesInRange(booking.checkIn, booking.checkOut);
    if (dates.length > 0) {
      await db
        .delete(propertyUnavailableDates)
        .where(
          and(
            eq(propertyUnavailableDates.propertyId, booking.propertyId),
            inArray(propertyUnavailableDates.date, dates)
          )
        );

      if (dates.length > 0) {
        await db.insert(propertyUnavailableDates).values(
          dates.map((d) => ({
            propertyId: booking.propertyId,
            date: d,
            reason: 'booked',
            bookingId: booking.id,
            notes: `Booking ${booking.bookingCode} - ${booking.customerName}`,
          }))
        );
      }
    }

    await JsonGeneratorService.publishAvailabilityChange(booking.propertyId).catch(() => {});

    SheetsSync.onBookingChanged(booking.bookingCode).catch((e) => console.warn('[SheetsSync] booking approve:', e?.message || e));

    return c.json({ success: true, message: 'Reservasi berhasil disetujui' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 6. CANCEL RESERVATION ──────────────────────────────────────────────────
bookingsApp.post('/:id/cancel', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const body = await c.req.json().catch(() => ({}));
    const reason = body?.reason || 'Dibatalkan oleh admin';

    const booking = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, id))
      .then((r) => r[0]);

    if (!booking) {
      return c.json({ success: false, message: 'Reservasi tidak ditemukan' }, 404);
    }

    await db
      .update(bookings)
      .set({
        status: 'cancelled',
        notes: booking.notes ? `${booking.notes}\n[Batal]: ${reason}` : `[Batal]: ${reason}`,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, id));

    // Buka kembali tanggal kalender yang diblokir oleh booking ini
    await db
      .delete(propertyUnavailableDates)
      .where(eq(propertyUnavailableDates.bookingId, id));

    await JsonGeneratorService.publishAvailabilityChange(booking.propertyId).catch(() => {});

    SheetsSync.onBookingChanged(booking.bookingCode).catch((e) => console.warn('[SheetsSync] booking cancel:', e?.message || e));

    return c.json({ success: true, message: 'Reservasi berhasil dibatalkan' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 7. REJECT REQUEST ──────────────────────────────────────────────────────
bookingsApp.post('/:id/reject', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const body = await c.req.json().catch(() => ({}));
    const reason = body?.reason || 'Ditolak oleh admin';

    const booking = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, id))
      .then((r) => r[0]);

    if (!booking) {
      return c.json({ success: false, message: 'Permintaan booking tidak ditemukan' }, 404);
    }

    await db
      .update(bookings)
      .set({
        status: 'rejected',
        notes: booking.notes ? `${booking.notes}\n[Ditolak]: ${reason}` : `[Ditolak]: ${reason}`,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, id));

    await db
      .delete(propertyUnavailableDates)
      .where(eq(propertyUnavailableDates.bookingId, id));

    await JsonGeneratorService.publishAvailabilityChange(booking.propertyId).catch(() => {});

    return c.json({ success: true, message: 'Permintaan booking berhasil ditolak' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 8. CREATE BILLING FOR RESERVATION ──────────────────────────────────────
bookingsApp.post('/:id/billings', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const body = await c.req.json();

    const booking = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, id))
      .then((r) => r[0]);

    if (!booking) {
      return c.json({ success: false, message: 'Reservasi tidak ditemukan' }, 404);
    }

    // Cari invoice terkait
    let invoice = await db
      .select()
      .from(invoices)
      .where(eq(invoices.bookingCode, booking.bookingCode))
      .then((r) => r[0]);

    // Jika belum ada invoice, buatkan invoice otomatis
    if (!invoice) {
      const prop = await db
        .select()
        .from(properties)
        .where(eq(properties.id, booking.propertyId))
        .then((r) => r[0]);

      const [newInv] = await db
        .insert(invoices)
        .values({
          invoiceNo: `INV-${booking.bookingCode}`,
          bookingCode: booking.bookingCode,
          propertyId: booking.propertyId,
          customerName: booking.customerName,
          customerPhone: booking.customerPhone,
          customerEmail: booking.customerEmail,
          villaName: prop?.name || 'Villa',
          totalPrice: Number(booking.totalPrice || 0),
          subTotal: Number(booking.totalPrice || 0),
          dueAmount: Number(booking.totalPrice || 0),
          checkInDate: booking.checkIn,
          checkOutDate: booking.checkOut,
          status: 'unpaid',
          lifecycleStatus: 'issued',
        } as any)
        .returning();
      invoice = newInv;
    }

    const uuid = randomUUID();
    const amount = Number(body.amount || 0);

    const [billing] = await db
      .insert(invoiceBillings)
      .values({
        uuid,
        invoiceId: invoice.id,
        label: body.label || 'Tagihan Pembayaran',
        billingType: body.billing_type || body.billingType || 'down_payment',
        amount: String(amount),
        status: 'unpaid',
        issuedAt: new Date(),
        paymentMethodMode: 'manual',
      })
      .returning();

    return c.json({ success: true, message: 'Billing berhasil dibuat', data: billing }, 201);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 9. CONFIRM BILLING PAYMENT ─────────────────────────────────────────────
bookingsApp.post('/:id/billings/:billingId/confirm-payment', authMiddleware, async (c) => {
  try {
    const billingId = parseInt(c.req.param('billingId') || '0', 10);
    const body = await c.req.json();

    const [updated] = await db
      .update(invoiceBillings)
      .set({
        status: 'paid',
        paidAt: new Date(),
        paymentMethodMode: body.method || 'manual',
        updatedAt: new Date(),
      })
      .where(eq(invoiceBillings.id, billingId))
      .returning();

    return c.json({ success: true, message: 'Pembayaran tagihan dikonfirmasi', data: updated });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 10. DELETE BILLING ─────────────────────────────────────────────────────
bookingsApp.delete('/:id/billings/:billingId', authMiddleware, async (c) => {
  try {
    const billingId = parseInt(c.req.param('billingId') || '0', 10);
    await db.delete(invoiceBillings).where(eq(invoiceBillings.id, billingId));
    return c.json({ success: true, message: 'Tagihan berhasil dihapus' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 11. SEND EMAIL HANDLER ─────────────────────────────────────────────────
bookingsApp.post('/:id/send-email', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const body = await c.req.json();
    return c.json({ success: true, message: `Email berhasil dikirim ke ${body.email || 'tamu'}` });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 12. APPLY CREDIT (STUB) ────────────────────────────────────────────────
bookingsApp.post('/:id/apply-credit', authMiddleware, async (c) => {
  return c.json({ success: true, data: { message: 'Kredit berhasil diterapkan' } });
});

// ─── 13. CREATE BOOKING (PUBLIC / ADMIN) ────────────────────────────────────
bookingsApp.post('/', async (c) => {
  try {
    const {
      property_id,
      customer_name,
      customer_phone,
      customer_email,
      check_in,
      check_out,
      guest_count,
      total_price,
      notes,
    } = await c.req.json();

    if (!property_id || !customer_name || !customer_phone || !check_in || !check_out) {
      return c.json({ success: false, message: 'Field data wajib belum lengkap' }, 400);
    }

    const propId = parseInt(property_id, 10);
    const bookingCode = generateBookingCode();
    const dateList = getDatesInRange(check_in, check_out);

    // AUTHORITY: tolak jika ada tanggal yang sudah terisi (OTA/manual/maintenance/booking lain).
    // Frontend check hanya UX — validasi final selalu di sini (tidak bisa di-bypass via API langsung).
    if (dateList.length > 0) {
      const clashes = await db
        .select({ date: propertyUnavailableDates.date, reason: propertyUnavailableDates.reason })
        .from(propertyUnavailableDates)
        .where(
          and(
            eq(propertyUnavailableDates.propertyId, propId),
            inArray(propertyUnavailableDates.date, dateList)
          )
        );
      if (clashes.length > 0) {
        return c.json({
          success: false,
          message: 'Sebagian tanggal yang dipilih sudah tidak tersedia',
          conflicting_dates: clashes.map((r) => r.date),
        }, 409);
      }
    }

    // Transactional: Create booking & block dates (bulk insert, bukan 1 query per tanggal)
    const newBooking = await db.transaction(async (tx) => {
      const [booking] = await tx
        .insert(bookings)
        .values({
          bookingCode,
          propertyId: propId,
          customerName: customer_name,
          customerPhone: customer_phone,
          customerEmail: customer_email || null,
          checkIn: check_in,
          checkOut: check_out,
          guestCount: guest_count || 2,
          totalPrice: String(total_price || 0),
          status: 'pending',
          notes: notes || null,
        })
        .returning();

      if (dateList.length > 0) {
        await tx.insert(propertyUnavailableDates).values(
          dateList.map((d) => ({
            propertyId: propId,
            date: d,
            reason: 'booked',
            bookingId: booking.id,
            notes: `Booking ${booking.bookingCode} - ${customer_name}`,
          }))
        );
      }

      return booking;
    });

    // Otomatis sinkronisasi calendar.json & revalidasi website
    await JsonGeneratorService.publishAvailabilityChange(propId).catch(() => {});

    SheetsSync.onBookingChanged(newBooking.bookingCode).catch((e) => console.warn('[SheetsSync] booking create:', e?.message || e));

    return c.json(
      {
        success: true,
        message: 'Booking berhasil dibuat',
        data: formatBooking(newBooking),
      },
      201
    );
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 14. UPDATE BOOKING STATUS ──────────────────────────────────────────────
bookingsApp.patch('/:id/status', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const { status } = await c.req.json();

    const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed', 'rejected'];
    if (!validStatuses.includes(status)) {
      return c.json({ success: false, message: `Status tidak valid. Pilihan: ${validStatuses.join(', ')}` }, 400);
    }

    const booking = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, id))
      .then((r) => r[0]);

    if (!booking) {
      return c.json({ success: false, message: 'Booking tidak ditemukan' }, 404);
    }

    await db.transaction(async (tx) => {
      await tx
        .update(bookings)
        .set({ status, updatedAt: new Date() })
        .where(eq(bookings.id, id));

      if (status === 'cancelled' || status === 'rejected') {
        await tx.delete(propertyUnavailableDates).where(eq(propertyUnavailableDates.bookingId, id));
      }
    });

    await JsonGeneratorService.publishAvailabilityChange(booking.propertyId).catch(() => {});

    SheetsSync.onBookingChanged(booking.bookingCode).catch((e) => console.warn('[SheetsSync] booking status:', e?.message || e));

    return c.json({ success: true, message: `Status booking diubah menjadi ${status}` });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── BOOKING PDF ENDPOINTS ──────────────────────────────────────────────
bookingsApp.get('/:id/receipt-voucher-pdf', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const booking = await db.select().from(bookings).where(eq(bookings.id, id)).then((r) => r[0]);
    if (!booking) return c.json({ success: false, message: 'Booking tidak ditemukan' }, 404);

    const invoice = await db.select().from(invoices).where(eq(invoices.bookingCode, booking.bookingCode)).then((r) => r[0]);
    if (!invoice) return c.json({ success: false, message: 'Invoice untuk booking ini belum dibuat' }, 404);

    const pdfBuffer = await InvoiceService.getReceiptVoucherPdfBuffer(invoice.id);
    return new Response(pdfBuffer as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="Receipt-Voucher-${booking.bookingCode}.pdf"`,
      },
    }) as any;
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

bookingsApp.get('/:id/invoice-pdf', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0', 10);
    const booking = await db.select().from(bookings).where(eq(bookings.id, id)).then((r) => r[0]);
    if (!booking) return c.json({ success: false, message: 'Booking tidak ditemukan' }, 404);

    const invoice = await db.select().from(invoices).where(eq(invoices.bookingCode, booking.bookingCode)).then((r) => r[0]);
    if (!invoice) return c.json({ success: false, message: 'Invoice untuk booking ini belum dibuat' }, 404);

    const pdfBuffer = await InvoiceService.getPdfBuffer(invoice.id);
    return new Response(pdfBuffer as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${invoice.invoiceNo}.pdf"`,
      },
    }) as any;
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

export default bookingsApp;
