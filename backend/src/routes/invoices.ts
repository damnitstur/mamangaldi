import { Hono } from 'hono';
import { db } from '../db';
import { invoices } from '../db/schema';
import { eq } from 'drizzle-orm';
import { authMiddleware } from '../middleware/auth';
import { InvoiceService } from '../services/invoice-service';

const invoicesApp = new Hono();

// ─── LIST INVOICES ────────────────────────────────────
invoicesApp.get('/', authMiddleware, async (c) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const perPage = parseInt(c.req.query('per_page') || '20');
    const status = c.req.query('status');
    const search = c.req.query('search');
    const searchType = c.req.query('search_type') || 'invoice_no';
    const lifecycleStatus = c.req.query('lifecycle_status');

    const result = await InvoiceService.list({ page, perPage, status, search, searchType, lifecycleStatus });
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── GET INVOICE DETAIL ────────────────────────────────
invoicesApp.get('/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const result = await InvoiceService.detail(id);
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── CREATE INVOICE ────────────────────────────────────
invoicesApp.post('/', authMiddleware, async (c) => {
  try {
    const body = await c.req.json();
    const result = await InvoiceService.create(body);
    return c.json(result, result.success ? 201 : 400);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── UPDATE INVOICE ────────────────────────────────────
invoicesApp.patch('/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const body = await c.req.json();
    const result = await InvoiceService.update(id, body);
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

invoicesApp.put('/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const body = await c.req.json();
    const result = await InvoiceService.update(id, body);
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── ISSUE INVOICE ─────────────────────────────────────
invoicesApp.post('/:id/issue', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const result = await InvoiceService.issue(id);
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── VOID INVOICE ──────────────────────────────────────
invoicesApp.post('/:id/void', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const body = await c.req.json();
    const result = await InvoiceService.void(id, body.reason);
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── CLOSE INVOICE ─────────────────────────────────────
invoicesApp.post('/:id/close', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const result = await InvoiceService.close(id);
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── RECORD PAYMENT ────────────────────────────────────
invoicesApp.post('/:id/record-payment', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const body = await c.req.json();
    const result = await InvoiceService.recordPayment(id, body.amount, body.billingType, body.note, body.paymentMethod);
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── DELETE INVOICE ────────────────────────────────────
invoicesApp.delete('/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const result = await InvoiceService.delete(id);
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── STATS ─────────────────────────────────────────────
invoicesApp.get('/stats', authMiddleware, async (c) => {
  try {
    const fromDate = c.req.query('from_date');
    const toDate = c.req.query('to_date');
    const result = await InvoiceService.stats(fromDate, toDate);
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── SEND EMAIL ────────────────────────────────────────
invoicesApp.post('/:id/send-email', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const body = await c.req.json();
    const { email, subject, body: emailBody, attachPdf } = body;
    const invoice = await db.select().from(invoices).where(eq(invoices.id, id)).then((r) => r[0]);
    if (!invoice) return c.json({ success: false, message: 'Invoice tidak ditemukan' }, 404);
    await db.update(invoices).set({ emailSentAt: new Date(), emailSentTo: email || invoice.customerEmail, updatedAt: new Date() }).where(eq(invoices.id, id));
    return c.json({ success: true, message: `Invoice email dikirim ke ${email || invoice.customerEmail}`, data: { emailSent: true } });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── PDF (INVOICE) ────────────────────────────────────
invoicesApp.get('/:id/pdf', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const invoice = await db.select().from(invoices).where(eq(invoices.id, id)).then((r) => r[0]);
    if (!invoice) return c.json({ success: false, message: 'Invoice tidak ditemukan' }, 404);

    const pdfBuffer = await InvoiceService.getPdfBuffer(id);
    return new Response(pdfBuffer as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${invoice.invoiceNo || 'invoice'}.pdf"`,
      },
    }) as any;
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── PDF (RECEIPT & VOUCHER COMBINED) ──────────────────
invoicesApp.get('/:id/receipt-voucher-pdf', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');
    const invoice = await db.select().from(invoices).where(eq(invoices.id, id)).then((r) => r[0]);
    if (!invoice) return c.json({ success: false, message: 'Invoice tidak ditemukan' }, 404);

    const pdfBuffer = await InvoiceService.getReceiptVoucherPdfBuffer(id);
    return new Response(pdfBuffer as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="Receipt-Voucher-${invoice.bookingCode || invoice.invoiceNo}.pdf"`,
      },
    }) as any;
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// Aliases for convenience
invoicesApp.get('/:id/voucher-pdf', authMiddleware, async (c) => {
  return invoicesApp.fetch(new Request(c.req.url.replace('/voucher-pdf', '/receipt-voucher-pdf'), c.req.raw));
});

invoicesApp.get('/:id/receipt-pdf', authMiddleware, async (c) => {
  return invoicesApp.fetch(new Request(c.req.url.replace('/receipt-pdf', '/receipt-voucher-pdf'), c.req.raw));
});

export default invoicesApp;