import PDFDocument from 'pdfkit';
import * as path from 'path';
import * as fs from 'fs';
import { db } from '../db';
import { invoices, invoiceItems, invoiceBillings, propertyOperations } from '../db/schema';
import { eq } from 'drizzle-orm';

/**
 * ============================================================
 * MAMANG ALDI — INVOICE PDF GENERATOR (A4 SINGLE PAGE)
 * Matches the official modern inv.pdf design exactly.
 * ============================================================
 */

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;

const ASSETS_DIR = path.resolve(__dirname, '../assets/invoice');
const LOGO_PATH = path.join(ASSETS_DIR, 'logo.png');

const money = (val: unknown): string => {
  const num = Number(val || 0);
  return `Rp. ${num.toLocaleString('id-ID', { maximumFractionDigits: 0 })}`;
};

const formatDateDMY = (val: unknown): string => {
  if (!val) return '-';
  const d = val instanceof Date ? val : new Date(String(val));
  if (Number.isNaN(d.getTime())) return '-';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(d.getDate()).padStart(2, '0');
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

export async function generateInvoicePdfBuffer(invoiceId: number): Promise<Buffer> {
  const invoice = await db
    .select()
    .from(invoices)
    .where(eq(invoices.id, invoiceId))
    .then((rows) => rows[0]);

  if (!invoice) {
    throw new Error('Invoice tidak ditemukan');
  }

  const items = await db
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, invoiceId))
    .orderBy(invoiceItems.id);

  const billings = await db
    .select()
    .from(invoiceBillings)
    .where(eq(invoiceBillings.invoiceId, invoiceId))
    .orderBy(invoiceBillings.createdAt);

  const totalPrice = Number(invoice.totalPrice || 0);
  const subTotal = Number(invoice.subTotal || totalPrice);
  const paidAmount = Number(invoice.paidAmount || 0);
  const dueAmount = Math.max(0, totalPrice - paidAmount);

  // Rekening: snapshot invoice > default villa > global (untuk invoice lama yg snapshot-nya null)
  let bankName = (invoice as any).bankName || '';
  let bankAccountNumber = (invoice as any).bankAccountNumber || '';
  let bankAccountName = (invoice as any).bankAccountName || '';
  if (!bankAccountNumber || !bankName || !bankAccountName) {
    if (invoice.propertyId) {
      const [ops] = await db
        .select({
          bankName: propertyOperations.bankName,
          bankAccountNumber: propertyOperations.bankAccountNumber,
          bankAccountName: propertyOperations.bankAccountName,
        })
        .from(propertyOperations)
        .where(eq(propertyOperations.propertyId, invoice.propertyId))
        .limit(1);
      if (ops) {
        bankName = bankName || ops.bankName || 'BCA';
        bankAccountNumber = bankAccountNumber || ops.bankAccountNumber || process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-';
        bankAccountName = bankAccountName || ops.bankAccountName || process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI';
      }
    }
    bankName = bankName || 'BCA';
    bankAccountNumber = bankAccountNumber || process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-';
    bankAccountName = bankAccountName || process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI';
  }

  // Status mapping
  let statusText = 'UNPAID';
  const rawStatus = (invoice.status || '').toLowerCase();
  if (rawStatus === 'paid' || paidAmount >= totalPrice) {
    statusText = 'PAID';
  } else if (rawStatus === 'partial' || paidAmount > 0) {
    statusText = 'Partially Paid';
  } else if (rawStatus === 'overdue') {
    statusText = 'OVERDUE';
  } else if (rawStatus === 'refunded') {
    statusText = 'REFUNDED';
  }

  const cleanInvoiceNo = (invoice.invoiceNo || '').replace(/^ELH-?/i, '').replace(/-/g, '');

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      bufferPages: true,
      info: {
        Title: `Invoice ${cleanInvoiceNo} - Mamang Aldi`,
        Author: 'Mamang Aldi',
        Subject: 'Booking Invoice',
      },
    });

    const buffers: Buffer[] = [];
    doc.on('data', (chunk) => buffers.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', (err) => reject(err));

    const left = 40;
    const right = PAGE_WIDTH - 40;
    const contentWidth = right - left;

    // ─── TOP HEADER ──────────────────────────────────────────
    // INVOICE Title
    doc
      .font('Helvetica-Bold')
      .fontSize(22)
      .fillColor('#111827')
      .text('INVOICE', left, 45, { lineBreak: false });

    // Logo on top right
    if (fs.existsSync(LOGO_PATH)) {
      try {
        doc.image(LOGO_PATH, right - 37, 40, { width: 37 });
      } catch (e) {
        console.warn('Could not render logo in invoice PDF:', e);
      }
    }

    // ─── BILL TO & METADATA SECTION ──────────────────────────
    const metaY = 135;

    // Left Column: BILL TO
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#1F2937')
      .text('BILL TO:', left, metaY);

    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#374151')
      .text(invoice.guestName || invoice.customerName || '-', left, metaY + 16)
      .text(invoice.customerEmail || '-', left, metaY + 30)
      .text(invoice.customerPhone || '-', left, metaY + 44);

    // Right Column: Invoice Meta
    const metaLabelX = 370;
    const metaValueX = right;

    const printMetaRow = (label: string, value: string, rowY: number, isBoldValue = false) => {
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#4B5563')
        .text(label, metaLabelX, rowY, { lineBreak: false });

      doc
        .font(isBoldValue ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(9)
        .fillColor('#1F2937')
        .text(value, metaLabelX, rowY, { width: metaValueX - metaLabelX, align: 'right' });
    };

    let curMetaY = metaY;
    printMetaRow('Invoice No.', cleanInvoiceNo, curMetaY);
    curMetaY += 15;
    printMetaRow('Invoice Date.', formatDateDMY(invoice.createdAt), curMetaY);
    curMetaY += 15;
    printMetaRow('Due Date', formatDateDMY(invoice.paymentExpiresAt || invoice.checkInDate || invoice.createdAt), curMetaY);
    curMetaY += 15;

    if (invoice.checkInDate) {
      const checkinStr = invoice.checkOutDate
        ? `${formatDateDMY(invoice.checkInDate)} - ${formatDateDMY(invoice.checkOutDate)}`
        : formatDateDMY(invoice.checkInDate);
      printMetaRow('Check-in', checkinStr, curMetaY);
      curMetaY += 15;
    }

    // Status under Due Date / Check-in
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#111827')
      .text(statusText, metaLabelX, curMetaY + 2, { width: metaValueX - metaLabelX, align: 'right' });

    // ─── ITEMS TABLE ─────────────────────────────────────────
    const tableHeaderY = Math.max(225, curMetaY + 22);
    const tableHeaderHeight = 22;

    // Light gray background bar for table header
    doc
      .save()
      .fillColor('#F4F5F7')
      .rect(left, tableHeaderY, contentWidth, tableHeaderHeight)
      .fill()
      .restore();

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#374151');

    doc.text('Descriptions', left + 10, tableHeaderY + 6, { width: 200, lineBreak: false });
    doc.text('qty', left + 200, tableHeaderY + 6, { width: 50, align: 'center', lineBreak: false });
    doc.text('Prices', left + 290, tableHeaderY + 6, { width: 100, align: 'right', lineBreak: false });
    doc.text('Total', right - 100, tableHeaderY + 6, { width: 90, align: 'right', lineBreak: false });

    // Table rows
    let currentY = tableHeaderY + tableHeaderHeight + 14;

    const renderItems = items.length > 0 ? items.map((it) => ({
      label: it.label,
      qty: it.qty,
      price: it.price,
      total: it.total,
    })) : [
      {
        label: invoice.villaName || 'Mamang Aldi',
        qty: 1,
        price: String(subTotal),
        total: String(totalPrice),
      },
    ];

    for (const item of renderItems) {
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#1F2937');

      doc.text(item.label, left + 10, currentY, { width: 200 });
      doc.text(String(item.qty || 1), left + 200, currentY, { width: 50, align: 'center' });
      doc.text(money(item.price || item.total), left + 290, currentY, { width: 100, align: 'right' });
      doc.text(money(item.total), right - 100, currentY, { width: 90, align: 'right' });

      currentY += 24;
    }

    // Dotted separator line
    doc
      .save()
      .dash(2, { space: 2 })
      .strokeColor('#D1D5DB')
      .moveTo(left, currentY)
      .lineTo(right, currentY)
      .stroke()
      .restore();

    currentY += 16;

    // ─── SUMMARY BLOCK (RIGHT ALIGNED) ───────────────────────
    const sumLabelX = 395;
    const sumValWidth = right - sumLabelX;

    // Subtotal
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#4B5563')
      .text('Subtotal', sumLabelX, currentY, { lineBreak: false });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#1F2937')
      .text(money(subTotal), sumLabelX, currentY, { width: sumValWidth, align: 'right' });

    currentY += 13;

    // Dotted line
    doc
      .save()
      .dash(2, { space: 2 })
      .strokeColor('#E5E7EB')
      .moveTo(sumLabelX, currentY)
      .lineTo(right, currentY)
      .stroke()
      .restore();

    currentY += 7;

    // Total (Bold)
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#111827')
      .text('Total', sumLabelX, currentY, { lineBreak: false });
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#111827')
      .text(money(totalPrice), sumLabelX, currentY, { width: sumValWidth, align: 'right' });

    currentY += 13;

    // Dotted line
    doc
      .save()
      .dash(2, { space: 2 })
      .strokeColor('#E5E7EB')
      .moveTo(sumLabelX, currentY)
      .lineTo(right, currentY)
      .stroke()
      .restore();

    currentY += 7;

    // Paid
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#4B5563')
      .text('Paid', sumLabelX, currentY, { lineBreak: false });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#1F2937')
      .text(money(paidAmount), sumLabelX, currentY, { width: sumValWidth, align: 'right' });

    currentY += 13;

    // Due (Red if > 0)
    const dueColor = dueAmount > 0 ? '#DC2626' : '#16A34A';
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(dueColor)
      .text('Due', sumLabelX, currentY, { lineBreak: false });
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(dueColor)
      .text(money(dueAmount), sumLabelX, currentY, { width: sumValWidth, align: 'right' });

    // ─── PEMBAYARAN / BANK INFO (BOTTOM LEFT) ────────────────
    const payY = 440;

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#4B5563')
      .text('Pembayaran:', left, payY);

    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .fillColor('#111827')
      .text(bankName, left, payY + 16);

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#4B5563')
      .text('NO REKENING:', left, payY + 36);

    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor('#111827')
      .text(bankAccountNumber, left, payY + 48);

    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#1F2937')
      .text(bankAccountName, left, payY + 64);

    // ─── FOOTER ──────────────────────────────────────────────
    const footerY = PAGE_HEIGHT - 45;

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#4B5563')
      .text('Terima kasih telah mempercayakan liburan Anda bersama kami.', left, footerY, { lineBreak: false });

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#4B5563')
      .text('Page 1/1', right - 60, footerY, { width: 60, align: 'right' });

    doc.end();
  });
}