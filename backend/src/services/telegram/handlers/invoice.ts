import { Context, Markup, Telegraf } from 'telegraf';
import { db } from '../../../db';
import { properties, propertyUnavailableDates, propertyCapacity, propertySpecs, propertyOperations } from '../../../db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { states, checkRateLimit, ParsedBookingData, setSessionState, trackBotMessage, clearSessionHistory, clearSessionHistoryExcept } from '../types';
import {
  BOOKING_TEMPLATE,
  validateAndParseBooking,
  formatBookingPreview,
  formatDateDisplay,
  resolveBankAccount,
} from '../parsers';
import { InvoiceService, getDatesInRange } from '../../invoice-service';

export async function handleBatal(c: Context) {
  const userId = c.from!.id;
  // Hanya pesan bot yang dihapus; perintah /batal milik user dibiarkan.
  const { deleted, total } = await clearSessionHistory(userId);
  if (total > 0) {
    await c.reply(`Sesi dibatalkan & ${deleted}/${total} pesan bot dihapus.`);
  } else {
    await c.reply('Sesi saat ini telah dibatalkan.');
  }
}

export async function handleInvoice(c: Context) {
  const userId = c.from!.id;

  const villaList = await db
    .select({
      id: properties.id,
      name: properties.name,
      extraBedFee: propertyCapacity.extraBedFee,
      extraBedCapacity: propertyCapacity.extraBedCapacity,
      floatiesIncluded: propertySpecs.floatiesIncluded,
      floatiesIsFree: propertySpecs.floatiesIsFree,
      floatiesFee: propertySpecs.floatiesFee,
      bankName: propertyOperations.bankName,
      bankAccountNumber: propertyOperations.bankAccountNumber,
      bankAccountName: propertyOperations.bankAccountName,
    })
    .from(properties)
    .leftJoin(propertyCapacity, eq(properties.id, propertyCapacity.propertyId))
    .leftJoin(propertySpecs, eq(properties.id, propertySpecs.propertyId))
    .leftJoin(propertyOperations, eq(properties.id, propertyOperations.propertyId))
    .where(eq(properties.status, 'published'))
    .orderBy(properties.id)
    .then((rows) =>
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        extraBedFee: Number(r.extraBedFee || 100000),
        extraBedCapacity: Number(r.extraBedCapacity || 0),
        floatiesIncluded: Boolean(r.floatiesIncluded),
        floatiesIsFree: Boolean(r.floatiesIsFree),
        floatiesFee: Number(r.floatiesFee || 0),
        bankName: r.bankName || 'BCA',
        bankAccountNumber: r.bankAccountNumber || process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-',
        bankAccountName: r.bankAccountName || process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI',
      }))
    );

  if (villaList.length === 0) {
    return c.reply('Tidak ada villa yang tersedia di database.');
  }

  setSessionState(userId, {
    step: 'selecting_villa',
    data: {},
    villaOptions: villaList,
  });

  const buttons = villaList.map((v) => [
    Markup.button.callback(v.name, `invoice:pick_villa:${v.id}`),
  ]);

  await c.reply('*Pilih Villa untuk Membuat Invoice:*', {
    parse_mode: 'Markdown',
    ...Markup.inlineKeyboard(buttons),
  });
}

export async function handleInvoiceSelectVilla(c: Context, text: string) {
  const userId = c.from!.id;
  const state = states.get(userId);
  if (!state) return;

  const num = parseInt(text.trim(), 10);
  const options = state.villaOptions || [];

  if (isNaN(num) || num < 1 || num > options.length) {
    return c.reply(`Pilihan tidak valid. Masukkan angka 1 - ${options.length}.`);
  }

  const selected = options[num - 1];
  setSessionState(userId, {
    ...state,
    step: 'waiting_booking',
    selectedVilla: selected,
  });

  return c.reply(
    `Villa dipilih: *${selected.name}*\n\nSilakan isi form berikut lalu kirim kembali:\n\n\`\`\`\n${BOOKING_TEMPLATE}\n\`\`\``,
    { parse_mode: 'Markdown' }
  );
}

export async function handleInvoiceWaitingBooking(c: Context, text: string) {
  const userId = c.from!.id;
  const state = states.get(userId);
  if (!state) return;

  const defaultExtraBedFee = Number(state.selectedVilla?.extraBedFee || 100000);
  const result = validateAndParseBooking(text, defaultExtraBedFee);

  if (result.errors && result.errors.length > 0) {
    const errorList = result.errors.map((e) => `• ${e}`).join('\n');
    return c.reply(
      `*Data belum valid:*\n\n${errorList}\n\nSilakan perbaiki form lalu kirim kembali.`,
      { parse_mode: 'Markdown' }
    );
  }

  const parsed = result.data!;
  const villaName = state.selectedVilla?.name || 'Villa';
  const propertyId = state.selectedVilla?.id || 1;

  // ── Cek Ketersediaan Tanggal (Strict: Cegah Double Booking) ──
  const datesToCheck = getDatesInRange(parsed.checkInDate, parsed.checkOutDate);
  const conflicts = await db
    .select({
      date: propertyUnavailableDates.date,
      notes: propertyUnavailableDates.notes,
    })
    .from(propertyUnavailableDates)
    .where(
      and(
        eq(propertyUnavailableDates.propertyId, propertyId),
        inArray(propertyUnavailableDates.date, datesToCheck)
      )
    );

  if (conflicts.length > 0) {
    const conflictDetails = conflicts
      .map((e) => {
        let source = 'Booked / Terisi';
        const n = (e.notes || '').toLowerCase();
        if (n.includes('airbnb')) {
          source = 'Airbnb (iCal)';
        } else if (n.includes('maintenance') || n.includes('pemeliharaan')) {
          source = 'Maintenance / Pemeliharaan';
        } else if (n.includes('invoice')) {
          source = e.notes || 'Invoice Lain';
        } else if (e.notes) {
          source = e.notes;
        }
        return `• *${formatDateDisplay(e.date)}* : ${source}`;
      })
      .join('\n');

    return c.reply(
      `*Tanggal Tidak Tersedia (Mencegah Double-Booking)*\n\nVilla *${villaName}* sudah terisi pada tanggal berikut:\n\n${conflictDetails}\n\nSilakan perbaiki tanggal Check-in / Check-out pada form lalu kirim kembali, atau ketik /invoice untuk memilih villa lain.`,
      { parse_mode: 'Markdown' }
    );
  }

  setSessionState(userId, {
    ...state,
    step: 'confirming',
    data: parsed,
    isProcessing: false,
  });

  const bank = resolveBankAccount(
    { bankName: parsed.bankName, bankAccountNumber: parsed.bankAccountNumber, bankAccountName: parsed.bankAccountName },
    state.selectedVilla
      ? { bankName: (state.selectedVilla as any).bankName, bankAccountNumber: (state.selectedVilla as any).bankAccountNumber, bankAccountName: (state.selectedVilla as any).bankAccountName }
      : undefined
  );
  const preview = formatBookingPreview(parsed, villaName, bank);

  // Kirim preview dengan Inline Keyboard Buttons
  return c.reply(preview, {
    parse_mode: 'Markdown',
    ...Markup.inlineKeyboard([
      Markup.button.callback('BUAT INVOICE', 'invoice:confirm'),
      Markup.button.callback('BATAL', 'invoice:cancel'),
    ]),
  });
}

export async function handleInvoiceConfirmingText(c: Context, text: string) {
  const userId = c.from!.id;
  const lower = text.toLowerCase();
  if (lower.includes('batal') || lower.includes('cancel')) {
    states.delete(userId);
    return c.reply('Invoice dibatalkan.');
  }
  if (lower.includes('konfirmasi') || lower.includes('buat')) {
    return executeCreateInvoice(c, userId);
  }
  return c.reply('Silakan klik tombol *[ BUAT INVOICE ]* atau *[ BATAL ]* di atas.', {
    parse_mode: 'Markdown',
  });
}

export async function executeCreateInvoice(c: Context, userId: number) {
  const state = states.get(userId);
  if (!state || state.step !== 'confirming' || !state.data) {
    return c.reply('Sesi invoice sudah kadaluarsa. Silakan ulangi dengan perintah /invoice.');
  }

  // Double click protection
  if (state.isProcessing) {
    return;
  }
  state.isProcessing = true;

  // Cek rate limit
  if (!checkRateLimit(userId)) {
    const { deleted, total } = await clearSessionHistory(userId);
    if (total > 0) {
      return c.reply(`Terlalu banyak permintaan. Sesi ditutup & ${deleted}/${total} pesan bot dihapus. Silakan tunggu 5 menit.`);
    }
    return c.reply('Terlalu banyak permintaan. Silakan tunggu 5 menit.');
  }

  const data = state.data as ParsedBookingData;
  const villa = state.selectedVilla;
  const villaName = villa?.name || 'Villa';
  const propertyId = villa?.id || 1;

  try {
    // Double check ketersediaan tanggal untuk proteksi concurrency
    const datesToCheck = getDatesInRange(data.checkInDate, data.checkOutDate);
    const conflicts = await db
      .select({
        date: propertyUnavailableDates.date,
        notes: propertyUnavailableDates.notes,
      })
      .from(propertyUnavailableDates)
      .where(
        and(
          eq(propertyUnavailableDates.propertyId, propertyId),
          inArray(propertyUnavailableDates.date, datesToCheck)
        )
      );

    if (conflicts.length > 0) {
      const { deleted, total } = await clearSessionHistory(userId);
      const wipeNote = total > 0 ? `\n\n${deleted}/${total} pesan bot sesi dihapus demi keamanan data.` : '';
      return c.reply(
        `Gagal membuat invoice: Tanggal tersebut sudah terisi di kalender/Airbnb (${conflicts.map((e) => formatDateDisplay(e.date)).join(', ')}). Pembuatan invoice dibatalkan untuk mencegah double-booking.${wipeNote}`
      );
    }

    const lineItems: any[] = [
      {
        label: villaName,
        description: `Villa ${villaName} - ${formatDateDisplay(data.checkInDate)} sampai ${formatDateDisplay(data.checkOutDate)}`,
        quantity: 1,
        unitPrice: data.villaPrice || data.totalPrice,
        total: data.villaPrice || data.totalPrice,
        category: 'accommodation',
      },
    ];

    if (data.extraBedQty && data.extraBedQty > 0) {
      lineItems.push({
        label: 'Extra Bed',
        description: `Extra Bed (${data.extraBedQty} set)`,
        quantity: data.extraBedQty,
        unitPrice: data.extraBedFee,
        total: data.extraBedTotal,
        category: 'extra_charge',
      });
    }

    const createResult = await InvoiceService.create({
      propertyId,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      villaName,
      subTotal: data.totalPrice,
      totalPrice: data.totalPrice,
      dpAmount: data.dpAmount,
      isDpPaid: data.isDpPaid,
      paymentMethod: data.paymentMethod || 'transfer',
      transferName: data.transferName,
      pax: data.pax || 2,
      checkInDate: data.checkInDate,
      checkOutDate: data.checkOutDate,
      lineItems,
      adminNotes: data.tambahan || null,
      bankName: data.bankName || (villa as any)?.bankName || null,
      bankAccountNumber: data.bankAccountNumber || (villa as any)?.bankAccountNumber || null,
      bankAccountName: data.bankAccountName || (villa as any)?.bankAccountName || null,
    });

    if (!createResult.success || !createResult.data) {
      const { deleted, total } = await clearSessionHistory(userId);
      const wipeNote = total > 0 ? ` (${deleted}/${total} pesan bot dihapus)` : '';
      return c.reply(`Gagal membuat invoice: ${createResult.message}${wipeNote}`);
    }

    const invoice = createResult.data;
    const invoiceId = invoice.id;
    const invoiceNo = invoice.invoice_no || invoice.invoiceNo;

    // Issue the invoice (draft -> issued)
    const issueResult = await InvoiceService.issue(invoiceId);
    if (!issueResult.success) {
      const { deleted, total } = await clearSessionHistory(userId);
      const wipeNote = total > 0 ? ` (${deleted}/${total} pesan bot dihapus)` : '';
      return c.reply(`Gagal meng-issue invoice: ${issueResult.message}${wipeNote}`);
    }

    // Generate PDF via backend PDF service
    const pdfBuffer = await InvoiceService.getPdfBuffer(invoiceId);

    const paidStr = (data.isDpPaid ? data.dpAmount : 0).toLocaleString('id-ID');
    const dueStr = data.dueAmount.toLocaleString('id-ID');
    const totalStr = data.totalPrice.toLocaleString('id-ID');

    // Send PDF document to Telegram chat with quick actions
    const buttons = [];
    if (data.dueAmount > 0) {
      buttons.push([
        Markup.button.callback(`Lunasi Sisa Tagihan (Rp ${dueStr})`, `pay:full:${invoiceId}`),
      ]);
    } else {
      buttons.push([
        Markup.button.callback('Unduh Bukti Bayar & Voucher', `doc:voucher:${invoiceId}`),
      ]);
    }

    const sentDoc = await c.replyWithDocument(
      { source: pdfBuffer, filename: `${invoiceNo}.pdf` },
      {
        caption: `*Invoice Berhasil Dibuat & Terbit*\n\nNo: *${invoiceNo}*\nVilla: *${villaName}*\nTanggal: *${formatDateDisplay(data.checkInDate)} - ${formatDateDisplay(data.checkOutDate)}*\nStatus Kalender: BLOCK\nRekening: ${invoice.bankName || invoice.bank_name || 'BCA'} ${invoice.bankAccountNumber || invoice.bank_account_number || '-'} a/n ${invoice.bankAccountName || invoice.bank_account_name || '-'}\n\nTotal: Rp ${totalStr}\nDibayar: Rp ${paidStr}\nSisa: Rp ${dueStr}\n\n_Riwayat form sensitif sesi ini otomatis dihapus._`,
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard(buttons),
      }
    );

    // WIPE: hapus SEMUA pesan bot sesi (picker villa, template, preview) —
    // sisakan hanya PDF hasil akhir di atas. Pesan user dibiarkan.
    try {
      const sentId = (sentDoc as any)?.message_id;
      if (sentId) trackBotMessage(userId, c.chat?.id, sentId);
      const { deleted, total } = await clearSessionHistoryExcept(userId, sentId ? [sentId] : []);
      console.log(`[TelegramBot] invoice ${invoiceNo}: wiped ${deleted}/${total} bot messages, kept PDF ${sentId}`);
    } catch (err) {
      console.warn('[TelegramBot] wipe after invoice failed:', (err as any)?.message || err);
      states.delete(userId);
    }
  } catch (err: any) {
    console.error('Invoice creation error:', err);
    const { deleted, total } = await clearSessionHistory(userId);
    const wipeNote = total > 0 ? ` (${deleted}/${total} pesan bot dihapus)` : '';
    await c.reply(`Terjadi kesalahan: ${err.message}${wipeNote}`);
  }
}

export function registerInvoiceActions(bot: Telegraf) {
  bot.action('invoice:confirm', async (c) => {
    const userId = c.from.id;
    const state = states.get(userId);
    if (!state || state.step !== 'confirming') {
      await c.answerCbQuery('Sesi invoice sudah kadaluarsa.');
      return;
    }

    if (state.isProcessing) {
      await c.answerCbQuery('Sedang diproses, mohon tunggu...');
      return;
    }

    await c.answerCbQuery('Membuat invoice...');

    try {
      await c.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch { }

    await executeCreateInvoice(c, userId);
  });

  bot.action('invoice:cancel', async (c) => {
    const userId = c.from.id;
    await c.answerCbQuery('Dibatalkan');
    try {
      await c.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch { }
    const { deleted, total } = await clearSessionHistory(userId);
    if (total > 0) {
      await c.reply(`Pembuatan invoice dibatalkan & ${deleted}/${total} pesan bot dihapus.`);
    } else {
      await c.reply('Pembuatan invoice dibatalkan.');
    }
  });

  bot.action(/^invoice:pick_villa:(\d+)$/, async (c) => {
    const userId = c.from.id;
    const propId = parseInt(c.match[1], 10);
    await c.answerCbQuery();
    try {
      await c.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch { }

    const state = states.get(userId);
    let selected = state?.villaOptions?.find((v) => v.id === propId);

    if (!selected) {
      const [v] = await db
        .select({
          id: properties.id,
          name: properties.name,
          extraBedFee: propertyCapacity.extraBedFee,
          extraBedCapacity: propertyCapacity.extraBedCapacity,
          floatiesIncluded: propertySpecs.floatiesIncluded,
          floatiesIsFree: propertySpecs.floatiesIsFree,
          floatiesFee: propertySpecs.floatiesFee,
          bankName: propertyOperations.bankName,
          bankAccountNumber: propertyOperations.bankAccountNumber,
          bankAccountName: propertyOperations.bankAccountName,
        })
        .from(properties)
        .leftJoin(propertyCapacity, eq(properties.id, propertyCapacity.propertyId))
        .leftJoin(propertySpecs, eq(properties.id, propertySpecs.propertyId))
        .leftJoin(propertyOperations, eq(properties.id, propertyOperations.propertyId))
        .where(eq(properties.id, propId))
        .limit(1);

      if (v) {
        selected = {
          id: v.id,
          name: v.name,
          extraBedFee: Number(v.extraBedFee || 100000),
          extraBedCapacity: Number(v.extraBedCapacity || 0),
          floatiesIncluded: Boolean(v.floatiesIncluded),
          floatiesIsFree: Boolean(v.floatiesIsFree),
          floatiesFee: Number(v.floatiesFee || 0),
          bankName: v.bankName || 'BCA',
          bankAccountNumber: v.bankAccountNumber || process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-',
          bankAccountName: v.bankAccountName || process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI',
        };
      }
    }

    if (!selected) {
      return c.reply('Villa tidak ditemukan.');
    }

    setSessionState(userId, {
      step: 'waiting_booking',
      data: {},
      selectedVilla: selected,
    });

    return c.reply(
      `Villa dipilih: *${selected.name}*\n\nSilakan isi form berikut lalu kirim kembali:\n\n\`\`\`\n${BOOKING_TEMPLATE}\n\`\`\``,
      { parse_mode: 'Markdown' }
    );
  });
}
