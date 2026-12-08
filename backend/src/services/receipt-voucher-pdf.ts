import PDFDocument from 'pdfkit';
import * as path from 'path';
import * as fs from 'fs';
import { db } from '../db';
import {
  invoices,
  invoiceItems,
  properties,
  propertyLocations,
  propertyOperations,
  propertySpecs,
  bookings,
} from '../db/schema';
import { eq } from 'drizzle-orm';

/**
 * ============================================================
 * MAMANG ALDI — RECEIPT & VOUCHER COMBINED PDF (2 PAGES)
 * Page 1: Bukti Pembelian (RECEIPT) with PAID stamp
 * Page 2: Mamang Aldi Voucher (E-Tiket) with dual logos & terms
 * ============================================================
 */

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;

const ASSETS_DIR = path.resolve(__dirname, '../assets/invoice');
const LOGO_PATH = path.join(ASSETS_DIR, 'logo.png');
const STAMP_PATH = path.join(ASSETS_DIR, 'paid-cap.png');
const KOPI_LOGO_PATH = path.join(ASSETS_DIR, 'kopi-nusae-logo.png');

const money = (val: unknown): string => {
  const num = Number(val || 0);
  return `Rp. ${num.toLocaleString('id-ID', { maximumFractionDigits: 0 })}`;
};

const formatDateIndonesian = (val: unknown): string => {
  if (!val) return '-';
  const d = val instanceof Date ? val : new Date(String(val));
  if (Number.isNaN(d.getTime())) return '-';
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

export async function generateReceiptVoucherPdfBuffer(invoiceId: number): Promise<Buffer> {
  const invoice = await db
    .select()
    .from(invoices)
    .where(eq(invoices.id, invoiceId))
    .then((rows) => rows[0]);

  if (!invoice) {
    throw new Error('Invoice tidak ditemukan');
  }

  // Load items
  const items = await db
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, invoiceId))
    .orderBy(invoiceItems.id);

  // Load property details if available
  let villaAddress = invoice.villaAddress || 'Jogjogan, Cisarua, Bogor Regency, West Java 16750';
  let checkinTime = '14:00 WIB';
  let checkoutTime = '12:00 WIB';
  let villaPhone = '+6285924104493';
  let villaEmail = 'cs@mamangaldi.com';

  if (invoice.propertyId) {
    try {
      const [loc] = await db
        .select()
        .from(propertyLocations)
        .where(eq(propertyLocations.propertyId, invoice.propertyId))
        .limit(1);
      if (loc?.address) villaAddress = loc.address;

      const [ops] = await db
        .select()
        .from(propertyOperations)
        .where(eq(propertyOperations.propertyId, invoice.propertyId))
        .limit(1);
      if (ops?.checkinTime) checkinTime = `${ops.checkinTime} WIB`;
      if (ops?.checkoutTime) checkoutTime = `${ops.checkoutTime} WIB`;
      if (ops?.picPhone) villaPhone = ops.picPhone;
    } catch (e) {
      console.warn('Error fetching property info for receipt/voucher:', e);
    }
  }

  // Layanan Tambahan (items non-accommodation + adminNotes catatan voucher)
  const additionalItems = items.filter(
    (it) => it.category && it.category !== 'accommodation' && it.category !== 'discount'
  );
  const additionalParts: string[] = [];
  if (additionalItems.length > 0) {
    additionalParts.push(...additionalItems.map((it) => (it.qty > 1 ? `${it.label} (${it.qty})` : it.label)));
  }
  if (invoice.adminNotes && invoice.adminNotes.trim()) {
    additionalParts.push(invoice.adminNotes.trim());
  }
  const additionalServicesText = additionalParts.length > 0 ? additionalParts.join(', ') : '-';

  const cleanInvoiceNo = (invoice.invoiceNo || '').replace(/^ELH-?/i, '').replace(/-/g, '');
  let receiptNo = (invoice.bookingCode || '').replace(/^ELH-?/i, '').replace(/-/g, '');

  if (!receiptNo || receiptNo === cleanInvoiceNo) {
    // Deterministic 12-digit numeric receipt number different from cleanInvoiceNo
    const datePart = (invoice.createdAt ? new Date(invoice.createdAt) : new Date())
      .toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = String((invoice.id * 137 + 7919) % 9000 + 1000);
    receiptNo = `${datePart}${suffix}`;
    if (receiptNo === cleanInvoiceNo) {
      receiptNo = `${datePart}${String((Number(suffix) + 1) % 9000 + 1000).padStart(4, '0')}`;
    }
  }

  // Load booking pax if needed
  let pax = invoice.pax || 2;
  const lookupCode = invoice.bookingCode || invoice.invoiceNo;
  if (lookupCode) {
    try {
      const [b] = await db
        .select({ guestCount: bookings.guestCount })
        .from(bookings)
        .where(eq(bookings.bookingCode, lookupCode))
        .limit(1);
      if (b?.guestCount) pax = b.guestCount;
    } catch (e) {
      // ignore
    }
  }

  const totalPrice = Number(invoice.totalPrice || 0);
  const subTotal = Number(invoice.subTotal || totalPrice);
  const discount = Math.max(0, subTotal - totalPrice);

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      bufferPages: true,
      info: {
        Title: `Receipt & Voucher ${receiptNo} - Mamang Aldi`,
        Author: 'Mamang Aldi',
        Subject: 'Bukti Pembelian & E-Tiket Menginap',
      },
    });

    const buffers: Buffer[] = [];
    doc.on('data', (chunk) => buffers.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', (err) => reject(err));

    const left = 40;
    const right = PAGE_WIDTH - 40;
    const contentWidth = right - left;

    // =========================================================================
    // PAGE 1: BUKTI PEMBELIAN (RECEIPT)
    // =========================================================================

    // Top-left Accent Bar & Title
    doc
      .save()
      .fillColor('#B38E65')
      .rect(left, 40, 4, 48)
      .fill()
      .restore();

    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor('#111827')
      .text('RECEIPT', left + 12, 40);

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#4B5563')
      .text('Nomor :', left + 12, 60, { lineBreak: false })
      .font('Helvetica')
      .fillColor('#111827')
      .text(receiptNo, left + 65, 60);

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#4B5563')
      .text('Tanggal :', left + 12, 74, { lineBreak: false })
      .font('Helvetica')
      .fillColor('#111827')
      .text(formatDateIndonesian(invoice.createdAt), left + 65, 74);

    // Top-right Logo
    if (fs.existsSync(LOGO_PATH)) {
      try {
        doc.image(LOGO_PATH, right - 37, 40, { width: 37 });
      } catch (e) {
        console.warn('Could not render logo in receipt:', e);
      }
    }

    // Detail Pembayaran Section
    let currentY = 125;

    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor('#111827')
      .text('Detail Pembayaran', left, currentY);

    currentY += 18;

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#1F2937')
      .text(cleanInvoiceNo, left, currentY, { lineBreak: false });

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#4B5563')
      .text('Pembayaran melalui: ', left + 150, currentY, { lineBreak: false })
      .font('Helvetica-Bold')
      .fillColor('#111827')
      .text(invoice.paymentMethod || 'Transfer', left + 250, currentY, { lineBreak: false });

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#4B5563')
      .text('Detail transaksi: ', left + 340, currentY, { lineBreak: false })
      .font('Helvetica-Bold')
      .fillColor('#111827')
      .text('PAID', left + 418, currentY);

    // Detail Pemesanan Section
    currentY += 28;

    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor('#111827')
      .text('Detail Pemesanan', left, currentY);

    currentY += 18;

    const guestName = invoice.guestName || invoice.customerName || '-';
    const guestEmail = invoice.customerEmail || '-';
    const guestPhone = invoice.customerPhone || '-';

    const printBookingInfoRow = (label: string, value: string, rowY: number) => {
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#4B5563')
        .text(label, left, rowY, { width: 80, lineBreak: false });
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#1F2937')
        .text(value, left + 85, rowY);
    };

    printBookingInfoRow('Nama', guestName, currentY);
    printBookingInfoRow('Email', guestEmail, currentY + 16);
    printBookingInfoRow('No. Kontak', guestPhone, currentY + 32);

    currentY += 54;

    // Dotted separator
    doc
      .save()
      .dash(2, { space: 2 })
      .strokeColor('#D1D5DB')
      .moveTo(left, currentY)
      .lineTo(right, currentY)
      .stroke()
      .restore();

    currentY += 14;

    // Detail Villa Section
    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor('#111827')
      .text('Detail Villa', left, currentY);

    currentY += 18;

    const printVillaRow = (label: string, value: string, rowY: number) => {
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#4B5563')
        .text(label, left, rowY, { width: 75, lineBreak: false });
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#4B5563')
        .text(':', left + 75, rowY, { width: 10, lineBreak: false });
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#1F2937')
        .text(value, left + 90, rowY, { width: right - (left + 90) });
    };

    printVillaRow('Alamat', villaAddress, currentY);
    printVillaRow('Email', villaEmail, currentY + 18);
    printVillaRow('No. Kontak', villaPhone, currentY + 34);

    currentY += 56;

    // Dotted separator
    doc
      .save()
      .dash(2, { space: 2 })
      .strokeColor('#D1D5DB')
      .moveTo(left, currentY)
      .lineTo(right, currentY)
      .stroke()
      .restore();

    currentY += 14;

    // Detail Pembelian Section
    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor('#111827')
      .text('Detail Pembelian', left, currentY);

    currentY += 16;

    // Table Header Bar
    const rcpHeaderH = 22;
    doc
      .save()
      .fillColor('#F4F5F7')
      .rect(left, currentY, contentWidth, rcpHeaderH)
      .fill()
      .restore();

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#374151');

    doc.text('No', left + 8, currentY + 6, { width: 25, lineBreak: false });
    doc.text('Deskripsi', left + 45, currentY + 6, { width: 190, lineBreak: false });
    doc.text('Jml.', left + 245, currentY + 6, { width: 40, align: 'center', lineBreak: false });
    doc.text('Harga satuan', left + 300, currentY + 6, { width: 100, align: 'right', lineBreak: false });
    doc.text('Total', right - 95, currentY + 6, { width: 90, align: 'right', lineBreak: false });

    currentY += rcpHeaderH + 12;

    const receiptItems = items.length > 0 ? items.map((it) => ({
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

    let rowIdx = 1;
    for (const itm of receiptItems) {
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#1F2937');

      doc.text(String(rowIdx++), left + 8, currentY, { width: 25 });
      doc.text(itm.label, left + 45, currentY, { width: 190 });
      doc.text(String(itm.qty || 1), left + 245, currentY, { width: 40, align: 'center' });
      doc.text(money(itm.price || itm.total), left + 300, currentY, { width: 100, align: 'right' });
      doc.text(money(itm.total), right - 95, currentY, { width: 90, align: 'right' });

      currentY += 22;
    }

    // Dotted separator
    doc
      .save()
      .dash(2, { space: 2 })
      .strokeColor('#D1D5DB')
      .moveTo(left, currentY)
      .lineTo(right, currentY)
      .stroke()
      .restore();

    currentY += 14;

    // Stamp on Left + Summary on Right
    const stampY = currentY;
    if (fs.existsSync(STAMP_PATH)) {
      try {
        doc.image(STAMP_PATH, left + 20, stampY, { width: 120 });
      } catch (e) {
        console.warn('Could not render stamp in receipt:', e);
      }
    }

    const rcpSumLabelX = 300;
    const rcpSumValW = right - rcpSumLabelX;

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#4B5563')
      .text('Subtotal:', rcpSumLabelX, currentY, { lineBreak: false });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#1F2937')
      .text(money(subTotal), rcpSumLabelX, currentY, { width: rcpSumValW, align: 'right' });

    currentY += 16;

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#4B5563')
      .text('Discount:', rcpSumLabelX, currentY, { lineBreak: false });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#1F2937')
      .text(money(discount), rcpSumLabelX, currentY, { width: rcpSumValW, align: 'right' });

    currentY += 16;

    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#111827')
      .text('Jumlah Pembayaran:', rcpSumLabelX, currentY, { lineBreak: false });
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#111827')
      .text(money(totalPrice), rcpSumLabelX, currentY, { width: rcpSumValW, align: 'right' });

    // Bottom Banner Footer
    const bannerH = 90;
    const bannerY = PAGE_HEIGHT - bannerH;

    doc
      .save()
      .fillColor('#3D2517')
      .rect(0, bannerY, PAGE_WIDTH, bannerH)
      .fill()
      .restore();

    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#FFFFFF')
      .text('Untuk pertanyaan apa pun, Kunjungi Mamang Aldi Help Center: ', left, bannerY + 28, { lineBreak: false });

    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#F5D7B2')
      .text('www.mamangaldi.com', left + 266, bannerY + 28, {
        link: 'https://mamangaldi.com',
        underline: true,
        lineBreak: false,
      });

    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#D1D5DB')
      .text('Syarat dan ketentuan berlaku silahkan lihat www.mamangaldi.com/s&k', left, bannerY + 46, {
        link: 'https://mamangaldi.com/s&k',
        lineBreak: false,
      });

    // =========================================================================
    // PAGE 2: MAMANG ALDI VOUCHER / E-TIKET
    // =========================================================================
    doc.addPage();

    // Top-left Title "Mamang Aldi Voucher"
    doc
      .font('Times-Bold')
      .fontSize(28)
      .fillColor('#111827')
      .text('Mamang Aldi Voucher', left, 45, { lineBreak: false });

    // Top-right Logo
    if (fs.existsSync(LOGO_PATH)) {
      try {
        doc.image(LOGO_PATH, right - 37, 40, { width: 37 });
      } catch (e) {
        console.warn('Could not render logo in voucher:', e);
      }
    }

    // Villa Details (Left)
    let vcrY = 135;

    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .fillColor('#111827')
      .text(invoice.villaName || 'Mamang Aldi', left, vcrY);

    vcrY += 20;

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#6B7280')
      .text('No. Pemesanan:', left, vcrY);

    vcrY += 12;

    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#1F2937')
      .text(receiptNo, left, vcrY);

    vcrY += 16;

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#6B7280')
      .text('Itinerary ID :', left, vcrY);

    vcrY += 12;

    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#1F2937')
      .text('N/A', left, vcrY);

    // Check-in & Check-out Cards (Middle & Right) - with generous header padding bottom
    const cardY = 135;
    const checkinX = 230;
    const checkoutX = 370;

    // Check-in
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#6B7280')
      .text('Check-in', checkinX, cardY);

    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor('#111827')
      .text(formatDateIndonesian(invoice.checkInDate), checkinX, cardY + 16);

    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#B38E65')
      .text(checkinTime, checkinX, cardY + 34);

    // Check-out
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#6B7280')
      .text('Check-out', checkoutX, cardY);

    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor('#111827')
      .text(formatDateIndonesian(invoice.checkOutDate), checkoutX, cardY + 16);

    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#B38E65')
      .text(checkoutTime, checkoutX, cardY + 34);

    // Detail Pemesan Table
    vcrY = 220;

    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor('#111827')
      .text('Detail Pemesan', left, vcrY);

    vcrY += 16;

    // Header bar
    const vcrHeaderH = 22;
    doc
      .save()
      .fillColor('#F4F5F7')
      .rect(left, vcrY, contentWidth, vcrHeaderH)
      .fill()
      .restore();

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#374151');

    doc.text('No', left + 8, vcrY + 6, { width: 30, lineBreak: false });
    doc.text('Nama', left + 50, vcrY + 6, { width: 170, lineBreak: false });
    doc.text('Jumlah Tamu', left + 230, vcrY + 6, { width: 120, lineBreak: false });
    doc.text('Layanan Tambahan', left + 360, vcrY + 6, { width: 150, lineBreak: false });

    vcrY += vcrHeaderH + 10;

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#1F2937');

    doc.text('1', left + 8, vcrY, { width: 30 });
    doc.text(guestName, left + 50, vcrY, { width: 170 });
    doc.text(`${pax} orang`, left + 230, vcrY, { width: 120 });
    doc.text(additionalServicesText, left + 360, vcrY, { width: 150 });

    const addServicesH = doc.heightOfString(additionalServicesText, { width: 150 });
    vcrY += Math.max(20, addServicesH + 6);

    // Dotted separator
    doc
      .save()
      .dash(2, { space: 2 })
      .strokeColor('#D1D5DB')
      .moveTo(left, vcrY)
      .lineTo(right, vcrY)
      .stroke()
      .restore();

    vcrY += 14;

    // Termasuk (Included perks)
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#111827')
      .text('Termasuk', left, vcrY);

    vcrY += 14;

    const drawPerkBadge = (label: string, badgeX: number, badgeY: number) => {
      // Rounded beige box
      doc
        .save()
        .fillColor('#EFE4D6')
        .strokeColor('#D8BCA0')
        .lineWidth(1)
        .roundedRect(badgeX, badgeY, 18, 18, 3)
        .fillAndStroke()
        .restore();

      // Vector checkmark inside
      doc
        .save()
        .lineWidth(2)
        .strokeColor('#4A2E1B')
        .lineCap('round')
        .lineJoin('round')
        .moveTo(badgeX + 4.5, badgeY + 9)
        .lineTo(badgeX + 7.5, badgeY + 12.5)
        .lineTo(badgeX + 13.5, badgeY + 5.5)
        .stroke()
        .restore();

      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#111827')
        .text(label, badgeX + 26, badgeY + 4, { lineBreak: false });
    };

    drawPerkBadge('WIFI Gratis', left, vcrY);

    vcrY += 32;

    // Divider line
    doc
      .save()
      .strokeColor('#E5E7EB')
      .moveTo(left, vcrY)
      .lineTo(right, vcrY)
      .stroke()
      .restore();

    vcrY += 12;

    // Two Columns: Policy
    const colWidth = 245;
    const col2X = left + colWidth + 25;

    // Column 1: Kebijakan Reschedule
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#111827')
      .text('Kebijakan Reschedule (Perubahan Jadwal)', left, vcrY);

    let col1Y = vcrY + 14;

    const printPolicyItem = (header: string, desc: string, x: number, startY: number, width: number): number => {
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor('#1F2937')
        .text(header, x, startY, { width });

      const textY = startY + 10;
      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor('#4B5563')
        .text(desc, x, textY, { width, lineGap: 1 });

      return textY + doc.heightOfString(desc, { width, lineGap: 1 }) + 8;
    };

    col1Y = printPolicyItem(
      'Batas Pengajuan:',
      '• Pengajuan perubahan jadwal (reschedule) dapat diproses bila diajukan paling lambat H-7 sebelum tanggal check-in.',
      left,
      col1Y,
      colWidth
    );

    col1Y = printPolicyItem(
      'Batasan Kelonggaran:',
      '• Perubahan jadwal hanya diberikan maksimal 1 kali.\n• Penentuan Tanggal Baru: Tanggal pengganti wajib dikonfirmasikan paling lambat dalam 1x24 jam setelah pengajuan disetujui.',
      left,
      col1Y,
      colWidth
    );

    col1Y = printPolicyItem(
      'Masa Berlaku:',
      '• Tanggal menginap yang baru maksimal berjarak 1 bulan ke depan dari jadwal awal.',
      left,
      col1Y,
      colWidth
    );

    col1Y = printPolicyItem(
      'Ketentuan Jenis Hari:',
      '• Perubahan tanggal harus berada pada kategori hari yang sejenis (Weekday ke Weekday, atau Weekend ke Weekend).\n• Apabila memilih tanggal dengan kisaran harga lebih tinggi, pemesan wajib membayar selisih penyesuaian tarif.',
      left,
      col1Y,
      colWidth
    );

    // Column 2: Prosedur Pembatalan & Refund
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#111827')
      .text('Prosedur Pembatalan & Pengajuan Refund', col2X, vcrY);

    let col2Y = vcrY + 14;

    col2Y = printPolicyItem(
      'Kebijakan Non-Refundable:',
      '• Seluruh pembayaran DP maupun pelunasan bersifat tidak dapat dikembalikan ( non-refundable ) apabila pembatalan berasal dari pihak pemesan.',
      col2X,
      col2Y,
      colWidth
    );

    col2Y = printPolicyItem(
      'Prosedur Pembatalan:',
      '• Pemesan menghubungi layanan pelanggan resmi Villa El Hafz via WhatsApp untuk mengajukan pembatalan.\n• Mengisi formulir pembatalan dengan menyertakan Kode Booking.\n• Tim manajemen akan memverifikasi data dan status reservasi.\n• Bila terdapat kondisi khusus yang memenuhi kualifikasi pengembalian dana, proses pencairan memerlukan waktu 1–3 hari kerja setelah verifikasi disetujui.',
      col2X,
      col2Y,
      colWidth
    );

    // Full Width Section: Ketentuan Check-In & Check-Out
    const checkY = Math.max(col1Y, col2Y) + 2;

    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#111827')
      .text('Ketentuan Check-In & Check-Out', left, checkY);

    const checkBullets = [
      `• Waktu Check-In: Mulai pukul ${checkinTime}.`,
      `• Waktu Check-Out: Maksimal pukul ${checkoutTime} (Toleransi 15 menit diberikan apabila tamu sedang melaksanakan ibadah shalat Dzuhur).`,
      '• Tamu wajib menunjukkan identitas resmi (KTP/SIM) atau menyerahkan Security Deposit sebesar Rp 500.000 saat check-in (dikembalikan penuh saat check-out bila tidak ada kerusakan/pelanggaran).',
      '• Kedatangan pada dini hari (setelah pukul 00:00 WIB) terhitung sebagai masa inap sejak malam sebelumnya dan dikenakan tarif menginap 2 malam.',
      '• Sebelum jam check-in resmi, tamu mohon berkenan menunggu di luar area villa untuk memberi waktu bagi tim kebersihan melakukan penyegaran dan sterilisasi villa secara maksimal.'
    ];

    let bulletY = checkY + 14;
    for (const b of checkBullets) {
      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor('#4B5563')
        .text(b, left, bulletY, { width: contentWidth, lineGap: 1 });
      bulletY += doc.heightOfString(b, { width: contentWidth, lineGap: 1 }) + 3;
    }

    // Bottom Banner Footer
    doc
      .save()
      .fillColor('#3D2517')
      .rect(0, bannerY, PAGE_WIDTH, bannerH)
      .fill()
      .restore();

    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor('#FFFFFF')
      .text('Butuh bantuan?', left, bannerY + 16, { lineBreak: false });

    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#D1D5DB')
      .text('informasikan Booking ID saat menghubungi kami', left, bannerY + 30, { lineBreak: false });

    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor('#FFFFFF')
      .text('Hubungi Kami', 360, bannerY + 20, {
        link: 'https://mamangaldi.com',
        underline: true,
        lineBreak: false,
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor('#FFFFFF')
      .text('Buka pusat bantuan', 460, bannerY + 20, {
        link: 'https://mamangaldi.com',
        underline: true,
        lineBreak: false,
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor('#FFFFFF')
      .text('Tidak perlu Dicetak', left, bannerY + 54, { lineBreak: false });

    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor('#D1D5DB')
      .text('Lestarikan hutan dengan tidak mencetak! Tunjukan e-tiket saat penukaran atau dipintu masuk', left, bannerY + 67, { lineBreak: false });

    doc.end();
  });
}
