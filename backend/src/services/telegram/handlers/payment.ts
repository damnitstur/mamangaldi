import { Context, Markup, Telegraf } from 'telegraf';
import { db } from '../../../db';
import { invoices } from '../../../db/schema';
import { eq } from 'drizzle-orm';
import { states, setSessionState, trackBotMessage, clearSessionHistoryExcept } from '../types';
import { parseMoney, formatDateDisplay } from '../parsers';
import { InvoiceService } from '../../invoice-service';

export async function processInvoicePayment(
  c: Context,
  invoice: any,
  paymentAmount: number,
  note?: string,
  paymentMethod?: string
) {
  const invoiceId = invoice.id;
  const invoiceNo = invoice.invoice_no || invoice.invoiceNo;
  const custName = invoice.customer_name || invoice.customerName || '-';
  const villaName = invoice.villa_name || invoice.villaName || 'Villa';
  const checkIn = invoice.check_in_date || invoice.checkInDate;
  const checkOut = invoice.check_out_date || invoice.checkOutDate;
  const stayDates = checkIn && checkOut ? `${formatDateDisplay(checkIn)} - ${formatDateDisplay(checkOut)}` : '-';

  const recordRes = await InvoiceService.recordPayment(
    invoiceId,
    paymentAmount,
    paymentAmount >= Number(invoice.due_amount || invoice.dueAmount) ? 'settlement' : 'partial',
    note || 'Pembayaran via Telegram Bot',
    paymentMethod || 'transfer'
  );

  if (!recordRes.success || !recordRes.data) {
    return c.reply(`Gagal mencatat pembayaran: ${recordRes.message}`);
  }

  const updatedInv = recordRes.data;
  const isPaid = updatedInv.isPaid || updatedInv.status === 'paid';
  const total = Number(updatedInv.totalPrice || invoice.total_price || invoice.totalPrice || 0);
  const paid = Number(updatedInv.paidAmount || 0);
  const due = Number(updatedInv.dueAmount || 0);

  if (isPaid) {
    // Generate 2-halaman Bukti Pembelian (Receipt) & Voucher Reservasi (E-Tiket)
    const rcpVcrBuffer = await InvoiceService.getReceiptVoucherPdfBuffer(invoiceId);

    const caption =
      `*PEMBAYARAN LUNAS & DOKUMEN DITERBITKAN*

No. Invoice: *${invoiceNo}*
Customer: *${custName}*
Villa: *${villaName}*
Tanggal Menginap: *${stayDates}*

*Rincian Pembayaran:*
Total Tagihan: Rp ${total.toLocaleString('id-ID')}
Pembayaran Masuk: Rp ${paymentAmount.toLocaleString('id-ID')}
Total Terbayar: Rp ${paid.toLocaleString('id-ID')}
Sisa Tagihan: Rp 0
Status: *LUNAS (PAID)*

Dokumen Bukti Pembayaran (Receipt) dan Voucher Reservasi (E-Tiket) telah diterbitkan terlampir.`;

    const sentPaid = await c.replyWithDocument(
      { source: rcpVcrBuffer, filename: `Receipt-Voucher-${invoiceNo}.pdf` },
      {
        caption,
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('Unduh Invoice Tagihan', `doc:invoice:${invoiceId}`)],
        ]),
      }
    );
    // Wipe nominal sensitif, sisakan dokumen hasil
    try {
      const userId = c.from?.id;
      const sentId = (sentPaid as any)?.message_id;
      if (userId && sentId) {
        trackBotMessage(userId, c.chat?.id, sentId);
        await clearSessionHistoryExcept(userId, [sentId]);
      }
    } catch { }
  } else {
    // Pembayaran sebagian (Partial): Generate Invoice PDF ter-update
    const invBuffer = await InvoiceService.getPdfBuffer(invoiceId);

    const caption =
      `*PEMBAYARAN BERHASIL DICATAT*

No. Invoice: *${invoiceNo}*
Customer: *${custName}*
Villa: *${villaName}*
Tanggal Menginap: *${stayDates}*

*Rincian Pembayaran:*
Total Tagihan: Rp ${total.toLocaleString('id-ID')}
Pembayaran Masuk: Rp ${paymentAmount.toLocaleString('id-ID')}
Total Terbayar: Rp ${paid.toLocaleString('id-ID')}
Sisa Tagihan: Rp ${due.toLocaleString('id-ID')}
Status: *SEBAGIAN (PARTIAL)*

Invoice dengan sisa tagihan ter-update telah diterbitkan terlampir.`;

    const sentPartial = await c.replyWithDocument(
      { source: invBuffer, filename: `${invoiceNo}.pdf` },
      {
        caption,
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback(`Lunasi Sisa Tagihan (Rp ${due.toLocaleString('id-ID')})`, `pay:full:${invoiceId}`)],
          [Markup.button.callback('Bayar Sebagian Lagi', `pay:amount:${invoiceId}`)],
        ]),
      }
    );
    // Wipe nominal sensitif, sisakan dokumen hasil
    try {
      const userId = c.from?.id;
      const sentId = (sentPartial as any)?.message_id;
      if (userId && sentId) {
        trackBotMessage(userId, c.chat?.id, sentId);
        await clearSessionHistoryExcept(userId, [sentId]);
      }
    } catch { }
  }
}

export async function handleWaitingPayAmount(c: Context, text: string) {
  const userId = c.from!.id;
  const state = states.get(userId);
  if (!state || !state.paymentTargetInvoice) return;

  const target = state.paymentTargetInvoice;
  const lower = text.trim().toLowerCase();
  let paymentAmount = 0;
  if (lower === 'lunas' || lower === 'full') {
    paymentAmount = target.dueAmount;
  } else {
    paymentAmount = parseMoney(text);
  }

  if (paymentAmount <= 0) {
    return c.reply('Nominal pembayaran tidak valid. Masukkan angka (contoh: 1500000 atau 1.5jt) atau ketik "lunas":');
  }

  if (paymentAmount > target.dueAmount) {
    return c.reply(
      `Nominal pembayaran (Rp ${paymentAmount.toLocaleString('id-ID')}) melebihi sisa tagihan (Rp ${target.dueAmount.toLocaleString('id-ID')}). Silakan masukkan nominal yang sesuai:`
    );
  }

  // Jangan hapus state di sini — biarkan wipe di processInvoicePayment
  // yang menutup sesi setelah dokumen terkirim (nominal ikut terhapus).
  const invRes = await InvoiceService.searchByNo(target.invoiceNo);
  const inv = invRes.data.items[0];
  if (!inv) {
    states.delete(userId);
    return c.reply('Invoice tidak ditemukan.');
  }

  await c.reply(`Mencatat pembayaran Rp ${paymentAmount.toLocaleString('id-ID')} untuk invoice *${target.invoiceNo}*...`, { parse_mode: 'Markdown' });
  await processInvoicePayment(c, inv, paymentAmount, 'Pembayaran interaktif via bot Telegram');
}

export async function handleStatus(c: Context) {
  const msg = c.message as any;
  const invoiceNo = (msg?.text ?? '').split(' ')[1];
  if (!invoiceNo) {
    return c.reply('Contoh: /status ELH-20260919-1234');
  }
  try {
    const result = await InvoiceService.searchByNo(invoiceNo);
    const invoicesList = result.data.items || [];
    if (invoicesList.length === 0) {
      return c.reply(`Invoice ${invoiceNo} tidak ditemukan.`);
    }
    const inv = invoicesList[0];
    const total = Number(inv.total_price || inv.totalPrice || 0);
    const dp = Number(inv.dp_amount || inv.dpAmount || 0);
    const paid = Number(inv.paid_amount || inv.paidAmount || 0);
    const due = Number(inv.due_amount || inv.dueAmount || 0);
    const isPaid = inv.status === 'paid' || inv.is_paid || inv.isPaid || due <= 0;

    const statusText = `*Status Invoice ${invoiceNo}*\n\nCustomer: ${inv.customer_name || inv.customerName}\nVilla: ${inv.villa_name || inv.villaName}\nTotal: Rp ${total.toLocaleString('id-ID')}\nDP: Rp ${dp.toLocaleString('id-ID')}\nSudah Bayar: Rp ${paid.toLocaleString('id-ID')}\nSisa Tagihan: Rp ${due.toLocaleString('id-ID')}\nStatus: ${inv.status.toUpperCase()}\nLifecycle: ${inv.lifecycle_status || inv.lifecycleStatus}`;

    const buttons = [];
    if (!isPaid && due > 0) {
      buttons.push([
        Markup.button.callback(`Lunasi (Rp ${due.toLocaleString('id-ID')})`, `pay:full:${inv.id}`),
        Markup.button.callback('Bayar Sebagian', `pay:amount:${inv.id}`),
      ]);
      buttons.push([
        Markup.button.callback('Unduh Invoice Tagihan', `doc:invoice:${inv.id}`),
      ]);
    } else {
      buttons.push([
        Markup.button.callback('Unduh Bukti Bayar & Voucher', `doc:voucher:${inv.id}`),
        Markup.button.callback('Unduh Invoice Tagihan', `doc:invoice:${inv.id}`),
      ]);
    }

    await c.reply(statusText, {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard(buttons),
    });
  } catch (err: any) {
    console.error('Error handleStatus:', err);
    await c.reply('Gagal mengambil status invoice.');
  }
}

export async function handleLunas(c: Context) {
  const msg = c.message as any;
  const parts = (msg?.text ?? '').trim().split(/\s+/);
  const invoiceNo = parts[1];

  if (!invoiceNo) {
    return c.reply('Gunakan format: /lunas <no_invoice>\nContoh: /lunas 2609203819');
  }

  try {
    const result = await InvoiceService.searchByNo(invoiceNo);
    const invoicesList = result.data.items || [];
    if (invoicesList.length === 0) {
      return c.reply(`Invoice ${invoiceNo} tidak ditemukan.`);
    }

    const inv = invoicesList[0];
    const dueAmount = Number(inv.due_amount || inv.dueAmount || 0);

    if (dueAmount <= 0 || inv.status === 'paid' || inv.is_paid || inv.isPaid) {
      return c.reply(
        `Invoice *${invoiceNo}* sudah berstatus LUNAS.\n\nGunakan perintah \`/voucher ${invoiceNo}\` untuk mengunduh Bukti Pembayaran dan Voucher E-Tiket.`,
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [Markup.button.callback('Unduh Bukti Bayar & Voucher', `doc:voucher:${inv.id}`)],
          ]),
        }
      );
    }

    await c.reply(`Memproses pelunasan invoice *${invoiceNo}* sebesar Rp ${dueAmount.toLocaleString('id-ID')}...`, { parse_mode: 'Markdown' });
    await processInvoicePayment(c, inv, dueAmount, 'Pelunasan penuh via perintah /lunas');
  } catch (err: any) {
    console.error('Error handleLunas:', err);
    await c.reply(`Gagal memproses pelunasan: ${err.message}`);
  }
}

export async function handleBayar(c: Context) {
  const userId = c.from!.id;
  const msg = c.message as any;
  const text = (msg?.text ?? '').trim();
  const parts = text.split(/\s+/);
  const invoiceNo = parts[1];
  const rawAmount = parts.slice(2).join(' ');

  if (!invoiceNo) {
    return c.reply('Gunakan format:\n• /bayar <no_invoice> <nominal>\n• /bayar <no_invoice> lunas\nContoh: /bayar 2609203819 1.500.000');
  }

  try {
    const result = await InvoiceService.searchByNo(invoiceNo);
    const invoicesList = result.data.items || [];
    if (invoicesList.length === 0) {
      return c.reply(`Invoice ${invoiceNo} tidak ditemukan.`);
    }

    const inv = invoicesList[0];
    const dueAmount = Number(inv.due_amount || inv.dueAmount || 0);

    if (dueAmount <= 0 || inv.status === 'paid' || inv.is_paid || inv.isPaid) {
      return c.reply(
        `Invoice *${invoiceNo}* sudah LUNAS.\n\nGunakan perintah \`/voucher ${invoiceNo}\` untuk mengunduh dokumen.`,
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [Markup.button.callback('Unduh Bukti Bayar & Voucher', `doc:voucher:${inv.id}`)],
          ]),
        }
      );
    }

    // Jika admin tidak mengetikkan nominal setelah invoiceNo
    if (!rawAmount) {
      setSessionState(userId, {
        step: 'waiting_pay_amount',
        data: {},
        paymentTargetInvoice: {
          id: inv.id,
          invoiceNo,
          dueAmount,
          totalPrice: Number(inv.total_price || inv.totalPrice || 0),
          customerName: inv.customer_name || inv.customerName || '-',
        },
      });

      return c.reply(
        `*Catat Pembayaran Invoice*\n\n` +
        `No. Invoice: *${invoiceNo}*\n` +
        `Customer: ${inv.customer_name || inv.customerName}\n` +
        `Sisa Tagihan: *Rp ${dueAmount.toLocaleString('id-ID')}*\n\n` +
        `Silakan balas dengan nominal pembayaran (contoh: \`1500000\` atau \`1.5jt\` atau \`lunas\`):\n` +
        `_Ketik /batal jika ingin membatalkan._`,
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [Markup.button.callback(`Lunasi Langsung (Rp ${dueAmount.toLocaleString('id-ID')})`, `pay:full:${inv.id}`)],
          ]),
        }
      );
    }

    // Parse nominal
    let paymentAmount = 0;
    if (rawAmount.toLowerCase() === 'lunas' || rawAmount.toLowerCase() === 'full') {
      paymentAmount = dueAmount;
    } else {
      paymentAmount = parseMoney(rawAmount);
    }

    if (paymentAmount <= 0) {
      return c.reply('Nominal pembayaran tidak valid. Contoh: 1500000 atau 1.5jt');
    }

    if (paymentAmount > dueAmount) {
      return c.reply(`Nominal pembayaran (Rp ${paymentAmount.toLocaleString('id-ID')}) melebihi sisa tagihan (Rp ${dueAmount.toLocaleString('id-ID')}).`);
    }

    await c.reply(`Memproses pencatatan pembayaran Rp ${paymentAmount.toLocaleString('id-ID')}...`);
    await processInvoicePayment(c, inv, paymentAmount, 'Pembayaran via perintah /bayar');
  } catch (err: any) {
    console.error('Error handleBayar:', err);
    await c.reply(`Gagal memproses pembayaran: ${err.message}`);
  }
}

export async function handleVoucher(c: Context) {
  const msg = c.message as any;
  const parts = (msg?.text ?? '').trim().split(/\s+/);
  const invoiceNo = parts[1];

  if (!invoiceNo) {
    return c.reply('Contoh: /voucher 2609203819');
  }

  try {
    const result = await InvoiceService.searchByNo(invoiceNo);
    const invoicesList = result.data.items || [];
    if (invoicesList.length === 0) {
      return c.reply(`Invoice ${invoiceNo} tidak ditemukan.`);
    }

    const inv = invoicesList[0];
    const isPaid = inv.status === 'paid' || inv.is_paid || inv.isPaid || Number(inv.due_amount || inv.dueAmount || 0) <= 0;

    if (!isPaid) {
      const due = Number(inv.due_amount || inv.dueAmount || 0);
      return c.reply(
        `Dokumen Bukti Pembayaran (Receipt) dan Voucher E-Tiket hanya dapat diterbitkan setelah invoice *LUNAS*.\n\nSisa tagihan invoice ${invoiceNo} saat ini: *Rp ${due.toLocaleString('id-ID')}*`,
        {
          parse_mode: 'Markdown',
          ...Markup.inlineKeyboard([
            [Markup.button.callback(`Lunasi Sekarang (Rp ${due.toLocaleString('id-ID')})`, `pay:full:${inv.id}`)],
            [Markup.button.callback('Unduh Invoice Tagihan', `doc:invoice:${inv.id}`)],
          ]),
        }
      );
    }

    await c.reply(`Menyiapkan Bukti Pembayaran dan Voucher E-Tiket untuk ${invoiceNo}...`);
    const rcpVcrBuffer = await InvoiceService.getReceiptVoucherPdfBuffer(inv.id);
    await c.replyWithDocument(
      { source: rcpVcrBuffer, filename: `Receipt-Voucher-${invoiceNo}.pdf` },
      {
        caption: `*Bukti Pembayaran & Voucher Reservasi*\n\nNo. Invoice: *${invoiceNo}*\nCustomer: ${inv.customer_name || inv.customerName}\nVilla: ${inv.villa_name || inv.villaName}\nStatus: *LUNAS (PAID)*`,
        parse_mode: 'Markdown',
      }
    );
  } catch (err: any) {
    console.error('Error handleVoucher:', err);
    await c.reply('Gagal mengirim file voucher.');
  }
}

export async function handlePdf(c: Context) {
  const msg = c.message as any;
  const invoiceNo = (msg?.text ?? '').split(' ')[1]?.trim();
  if (!invoiceNo) {
    const userId = c.from?.id;
    if (userId) {
      setSessionState(userId, { step: 'waiting_pdf_invoice_no', data: {} });
    }
    return c.reply(
      'Silakan ketik *Nomor Invoice* yang ingin diunduh:\n\nContoh: `2609203163`\n(atau ketik /batal untuk membatalkan)',
      { parse_mode: 'Markdown' }
    );
  }

  await processPdfRequest(c, invoiceNo);
}

export async function handleWaitingPdfInvoiceNo(c: Context, text: string) {
  const userId = c.from!.id;
  const invoiceNo = text.trim();
  states.delete(userId);
  await processPdfRequest(c, invoiceNo);
}

export async function processPdfRequest(c: Context, invoiceNo: string) {
  try {
    const result = await InvoiceService.searchByNo(invoiceNo);
    const invoicesList = result.data.items || [];
    if (invoicesList.length === 0) {
      return c.reply(`Invoice "${invoiceNo}" tidak ditemukan. Silakan periksa kembali nomor invoice.`);
    }
    const inv = invoicesList[0];
    const isPaid = inv.status === 'paid' || inv.is_paid || inv.isPaid || Number(inv.due_amount || inv.dueAmount || 0) <= 0;

    const buttons = [
      [Markup.button.callback('Unduh Invoice Tagihan', `doc:invoice:${inv.id}`)],
    ];
    if (isPaid) {
      buttons.unshift([Markup.button.callback('Unduh Bukti Bayar & Voucher', `doc:voucher:${inv.id}`)]);
    }

    return c.reply(
      `*Pilih Dokumen PDF*\n\nInvoice: *${invoiceNo}*\nCustomer: ${inv.customer_name || inv.customerName}\nStatus: *${inv.status.toUpperCase()}*`,
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard(buttons),
      }
    );
  } catch {
    await c.reply('Gagal memproses permintaan dokumen PDF.');
  }
}

export function registerPaymentActions(bot: Telegraf) {
  bot.action(/^pay:full:(\d+)$/, async (c) => {
    const invoiceId = parseInt(c.match[1], 10);

    await c.answerCbQuery('Memproses pelunasan...');
    try {
      await c.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch { }

    const [inv] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, invoiceId))
      .limit(1);

    if (!inv) {
      return c.reply('Invoice tidak ditemukan.');
    }

    const dueAmount = Number(inv.dueAmount || 0);
    if (dueAmount <= 0 || inv.isPaid || inv.status === 'paid') {
      return c.reply(`Invoice *${inv.invoiceNo}* sudah berstatus LUNAS.\n\nGunakan perintah \`/voucher ${inv.invoiceNo}\` untuk mengunduh dokumen.`, {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('Unduh Bukti Bayar & Voucher', `doc:voucher:${inv.id}`)],
        ]),
      });
    }

    await c.reply(`Memproses pelunasan invoice *${inv.invoiceNo}* sebesar Rp ${dueAmount.toLocaleString('id-ID')}...`, { parse_mode: 'Markdown' });
    await processInvoicePayment(c, inv, dueAmount, 'Pelunasan one-click via bot Telegram');
  });

  bot.action(/^pay:amount:(\d+)$/, async (c) => {
    const userId = c.from.id;
    const invoiceId = parseInt(c.match[1], 10);

    await c.answerCbQuery();
    try {
      await c.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch { }

    const [inv] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, invoiceId))
      .limit(1);

    if (!inv) {
      return c.reply('Invoice tidak ditemukan.');
    }

    const dueAmount = Number(inv.dueAmount || 0);
    if (dueAmount <= 0 || inv.isPaid || inv.status === 'paid') {
      return c.reply(`Invoice *${inv.invoiceNo}* sudah berstatus LUNAS.\n\nGunakan perintah \`/voucher ${inv.invoiceNo}\` untuk mengunduh dokumen.`, {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('Unduh Bukti Bayar & Voucher', `doc:voucher:${inv.id}`)],
        ]),
      });
    }

    setSessionState(userId, {
      step: 'waiting_pay_amount',
      data: {},
      paymentTargetInvoice: {
        id: inv.id,
        invoiceNo: inv.invoiceNo,
        dueAmount,
        totalPrice: Number(inv.totalPrice || 0),
        customerName: inv.customerName || '-',
      },
    });

    await c.reply(
      `*Catat Pembayaran Invoice*\n\n` +
      `No. Invoice: *${inv.invoiceNo}*\n` +
      `Customer: ${inv.customerName}\n` +
      `Sisa Tagihan: *Rp ${dueAmount.toLocaleString('id-ID')}*\n\n` +
      `Silakan balas dengan nominal pembayaran (contoh: \`1500000\` atau \`1.5jt\` atau \`lunas\`):\n` +
      `_Ketik /batal jika ingin membatalkan._`,
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback(`Lunasi Langsung (Rp ${dueAmount.toLocaleString('id-ID')})`, `pay:full:${inv.id}`)],
        ]),
      }
    );
  });

  bot.action(/^doc:voucher:(\d+)$/, async (c) => {
    const invoiceId = parseInt(c.match[1], 10);
    await c.answerCbQuery('Menyiapkan file Bukti Bayar & Voucher...');

    const [inv] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, invoiceId))
      .limit(1);

    if (!inv) {
      return c.reply('Invoice tidak ditemukan.');
    }

    const isPaid = inv.status === 'paid' || inv.isPaid || Number(inv.dueAmount || 0) <= 0;
    if (!isPaid) {
      return c.reply(`Dokumen Bukti Pembayaran (Receipt) dan Voucher E-Tiket hanya dapat diterbitkan setelah invoice LUNAS. Sisa tagihan: Rp ${Number(inv.dueAmount || 0).toLocaleString('id-ID')}`);
    }

    try {
      const rcpVcrBuffer = await InvoiceService.getReceiptVoucherPdfBuffer(inv.id);
      await c.replyWithDocument(
        { source: rcpVcrBuffer, filename: `Receipt-Voucher-${inv.invoiceNo}.pdf` },
        {
          caption: `*Bukti Pembayaran & Voucher Reservasi*\n\nNo. Invoice: *${inv.invoiceNo}*\nCustomer: ${inv.customerName}\nVilla: ${inv.villaName}\nStatus: *LUNAS (PAID)*`,
          parse_mode: 'Markdown',
        }
      );
    } catch (err: any) {
      console.error('Error doc:voucher callback:', err);
      await c.reply('Gagal mengirim file voucher.');
    }
  });

  bot.action(/^doc:invoice:(\d+)$/, async (c) => {
    const invoiceId = parseInt(c.match[1], 10);
    await c.answerCbQuery('Menyiapkan file invoice...');

    const [inv] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.id, invoiceId))
      .limit(1);

    if (!inv) {
      return c.reply('Invoice tidak ditemukan.');
    }

    try {
      const pdfBuffer = await InvoiceService.getPdfBuffer(inv.id);
      await c.replyWithDocument(
        { source: pdfBuffer, filename: `${inv.invoiceNo}.pdf` },
        { caption: `Invoice ${inv.invoiceNo}\nTotal: Rp ${Number(inv.totalPrice).toLocaleString('id-ID')}` }
      );
    } catch (err: any) {
      console.error('Error doc:invoice callback:', err);
      await c.reply('Gagal mengirim file invoice.');
    }
  });
}
