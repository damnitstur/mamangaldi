import { Context } from 'telegraf';
import { Hono } from 'hono';
import {
  bot,
  states,
  isAdmin,
  ADMIN_IDS,
  BotState,
  trackSessionMessage,
  trackBotMessage,
  clearSessionHistory,
} from './telegram/types';
import {
  handleKetersediaan,
  handleKetersediaanSelectVilla,
  handleKetersediaanWaitingDates,
  registerKetersediaanActions,
} from './telegram/handlers/ketersediaan';
import {
  handleKalender,
  handleKalenderSelectVilla,
  handleKalenderWaitingMonth,
  registerKalenderActions,
} from './telegram/handlers/kalender';
import {
  handleInvoice,
  handleBatal,
  handleInvoiceSelectVilla,
  handleInvoiceWaitingBooking,
  handleInvoiceConfirmingText,
  registerInvoiceActions,
} from './telegram/handlers/invoice';
import {
  handleStatus,
  handleLunas,
  handleBayar,
  handleVoucher,
  handlePdf,
  handleWaitingPayAmount,
  handleWaitingPdfInvoiceNo,
  registerPaymentActions,
} from './telegram/handlers/payment';

async function handleStart(c: Context) {
  await c.reply(
    '*Mamang Aldi Bot*\n\n' +
    'Gunakan perintah:\n' +
    '/invoice\n' +
    '/ketersediaan\n' +
    '/pdf\n' +
    '/lainnya\n' +
    '/help\n' +
    '/batal (batalkan + hapus riwayat)\n',
    { parse_mode: 'Markdown' }
  );
}

async function handleLainnya(c: Context) {
  const text =
    `
• /status 
  Contoh: \`/status 2609203163\`

• /bayar <no-invoice> (nominal)
  Contoh: \`/bayar 2609203163 500000\`

• /lunas <no-invoice>
  Contoh: \`/lunas 2609203163\`

• /voucher <no-invoice>
  Contoh: \`/voucher 2609203163\`

• /kalender
  Lihat gambar kalender ketersediaan villa per bulan.
`;

  await c.reply(text, { parse_mode: 'Markdown' });
}

async function handleHelp(c: Context) {
  const helpText =
    `*PANDUAN BOT MAMANG ALDI*

*1. Menu Utama*
• /invoice
  Membuat invoice baru dari format chat pemesanan.
• /ketersediaan (atau /cek)
  Mengecek ketersediaan villa.
• /pdf [no-invoice]
  Mengunduh file PDF.
• /batal (atau /cancel, /hapus)
  Membatalkan sesi + menghapus riwayat chat sesi (data sensitif).
• /help
  Membuka kembali panduan dokumentasi ini.

*2. Perintah Cepat Tagihan & Pembayaran*
• /status <no-invoice>
  Melihat rincian invoice (total harga, DP, sisa tagihan, status) beserta tombol aksi interaktif (Lunasi, Bayar Sebagian, Unduh PDF).
  Contoh: \`/status 2609203163\`
• /bayar <no-invoice> (nominal)
  Mencatat pembayaran sebagian (DP / cicilan).
  Contoh: \`/bayar 2609203163 500000\`
  (Jika nominal tidak disertakan, bot akan meminta Anda mengetikkan nominalnya).
• /lunas <no-invoice>
  Melunasi sisa tagihan secara penuh dan otomatis mengirimkan dokumen Bukti Pembayaran (Receipt) serta Voucher E-Tiket PDF.
  Contoh: \`/lunas 2609203163\`
• /voucher <no-invoice> (atau /receipt)
  Mengunduh file Bukti Pembayaran dan Voucher E-Tiket (hanya tersedia jika tagihan sudah berstatus LUNAS).

*3. Format Chat Pemesanan (/invoice)*
Kirimkan rincian pemesanan dalam format berikut:
\`\`\`
Nama: [Nama Tamu]
Check in: [DD-MM-YYYY]
Check out: [DD-MM-YYYY]
Tamu: [Jumlah Orang]
Harga: [Nominal Sewa]
DP: [Nominal DP]
Extra bed: [Jumlah]
Tambahan: [Catatan layanan tambahan]
Bank: [opsional, cth: BCA]
No. Rekening: [opsional]
Atas Nama: [opsional]
\`\`\`
_Keterangan:_
- *Extra bed* otomatis menambah tagihan invoice (Rp 100.000 / bed).
- *Tambahan* (misal Floaties Gratis, BBQ Grill, dll) otomatis masuk sebagai catatan Layanan Tambahan pada Voucher tamu.
- *Bank / No. Rekening / Atas Nama* opsional: jika dikosongkan, bot memakai rekening default villa tersebut.

*Tips:*
Anda tidak perlu menghafal semua perintah, karena setiap respon bot telah dilengkapi tombol-tombol interaktif yang bisa langsung diklik.`;

  await c.reply(helpText, { parse_mode: 'Markdown' });
}

async function handleTextInput(c: Context) {
  const userId = c.from!.id;
  const state = states.get(userId);
  if (!state) return;

  const msg = c.message as any;
  const text: string = msg?.text ?? '';
  if (!text) return;

  const lower = text.trim().toLowerCase();
  if (lower === 'batal' || lower === 'cancel' || lower === 'hapus' || lower === 'clear') {
    // Hanya pesan bot yang dihapus; ketikan user dibiarkan.
    const { deleted, total } = await clearSessionHistory(userId);
    if (total > 0) {
      return c.reply(`Sesi dibatalkan & ${deleted}/${total} pesan bot dihapus.`);
    }
    return c.reply('Sesi telah dibatalkan.');
  }

  if (state.step === 'waiting_pay_amount' && state.paymentTargetInvoice) {
    return handleWaitingPayAmount(c, text);
  }

  if (state.step === 'waiting_pdf_invoice_no') {
    return handleWaitingPdfInvoiceNo(c, text);
  }

  if (state.step === 'kalender_selecting_villa') {
    return handleKalenderSelectVilla(c, text);
  }

  if (state.step === 'kalender_waiting_month') {
    return handleKalenderWaitingMonth(c, text);
  }

  if (state.step === 'ketersediaan_selecting_villa') {
    return handleKetersediaanSelectVilla(c, text);
  }

  if (state.step === 'ketersediaan_waiting_dates') {
    return handleKetersediaanWaitingDates(c, text);
  }

  if (state.step === 'selecting_villa') {
    return handleInvoiceSelectVilla(c, text);
  }

  if (state.step === 'waiting_booking') {
    return handleInvoiceWaitingBooking(c, text);
  }

  if (state.step === 'confirming') {
    return handleInvoiceConfirmingText(c, text);
  }
}

export function setupBot() {
  if (!bot) {
    console.log('TELEGRAM_BOT_TOKEN not set. Telegram bot disabled.');
    return;
  }
  console.log(`Telegram Bot loaded. Admin IDs: ${ADMIN_IDS.join(', ')}`);

  bot.use(async (c, next) => {
    const fromId = c.from?.id;
    // Catat SEMUA update masuk agar terlihat ada request atau tidak
    // (user admin, non-admin, command, tombol, maupun teks biasa).
    try {
      const text = ((c.message as any)?.text || '').slice(0, 80);
      const cbData = ((c.callbackQuery as any)?.data || '').slice(0, 80);
      const preview = text || (cbData ? `[tombol ${cbData}]` : '');
      console.log(`[TelegramBot] ${c.updateType} dari ${fromId} (@${c.from?.username || c.from?.first_name || '-'}) ${preview}`);
    } catch { }
    if (!fromId || !isAdmin(fromId)) {
      console.warn(`[TelegramBot] Unauthorized attempt by ID: ${fromId} (${c.from?.username || c.from?.first_name || 'unknown'})`);
      if (c.callbackQuery) {
        await c.answerCbQuery('Anda tidak berwenang.', { show_alert: true });
      }
      return c.reply('Anda tidak berwenang menggunakan bot ini.');
    }
    // ─── Lacak riwayat PESAN BOT (pesan user tidak pernah dihapus) ──
    try {
      const chatId = c.chat?.id;
      const incomingId = (c.message as any)?.message_id;
      const incomingText = ((c.message as any)?.text || '') as string;
      if (incomingId) {
        trackSessionMessage(fromId, chatId, incomingId, { createShell: true, text: incomingText });
      }
      // Bungkus reply agar semua pesan bot otomatis terlacak (walau tanpa sesi)
      const wrap = (method: string) => {
        const orig = (c as any)[method];
        if (typeof orig !== 'function' || (orig as any).__tracked) return;
        const patched = async (...args: any[]) => {
          const sent = await orig.apply(c, args);
          try {
            const mid = (sent as any)?.message_id;
            if (mid) trackBotMessage(fromId, chatId, mid);
          } catch { }
          return sent;
        };
        (patched as any).__tracked = true;
        (c as any)[method] = patched;
      };
      wrap('reply');
      wrap('replyWithDocument');
      wrap('replyWithPhoto');
      wrap('replyWithHTML');
      wrap('replyWithMarkdown');
    } catch { }
    return next();
  });

  bot.telegram
    .setMyCommands([
      { command: 'invoice', description: 'Buat invoice baru' },
      { command: 'ketersediaan', description: 'Cek jadwal & ketersediaan villa' },
      { command: 'pdf', description: 'Unduh dokumen PDF' },
      { command: 'batal', description: 'Batalkan sesi + hapus riwayat' },
      { command: 'hapus', description: 'Hapus riwayat chat sesi' },
      { command: 'lainnya', description: 'Perintah lainnya (status, bayar, dll)' },
      { command: 'help', description: 'Panduan lengkap & dokumentasi bot' },
    ])
    .catch((err) => {
      console.warn('Could not set Telegram bot commands:', err?.message || err);
    });

  bot.start(handleStart);
  bot.help(handleHelp);
  bot.command('help', handleHelp);
  bot.command('invoice', handleInvoice);
  bot.command('ketersediaan', handleKetersediaan);
  bot.command('cek', handleKetersediaan);
  bot.command('pdf', handlePdf);
  bot.command('batal', handleBatal);
  bot.command('cancel', handleBatal);
  bot.command('hapus', handleBatal);
  bot.command('clear', handleBatal);
  bot.command('lainnya', handleLainnya);
  bot.command('kalender', handleKalender);
  bot.command('status', handleStatus);
  bot.command('lunas', handleLunas);
  bot.command('bayar', handleBayar);
  bot.command('voucher', handleVoucher);
  bot.command('receipt', handleVoucher);
  registerInvoiceActions(bot);
  registerKetersediaanActions(bot);
  registerPaymentActions(bot);
  registerKalenderActions(bot);
  bot.on('text', (c) => {
    const userId = c.from!.id;
    const state = states.get(userId);
    if (!state) return;
    handleTextInput(c);
  });

  // Error Handler
  bot.catch((err: any, ctx: Context) => {
    console.error(`[TelegramBot] Error in update ${ctx.updateType}:`, err?.message || err);
  });

  // Launch Bot Polling (if not webhook mode)
  // Pastikan tidak ada webhook aktif (agar mode polling benar-benar jalan),
  // lalu luncurkan dengan retry otomatis bila socket putus.
  bot.telegram
    .deleteWebhook({ drop_pending_updates: false })
    .catch((err) => {
      console.warn('Could not delete Telegram webhook:', err?.message || err);
    });

  const launchWithRetry = () => {
    bot!
      .launch()
      .then(() => {
        console.warn('[TelegramBot] Polling stopped; restarting in 5s...');
        setTimeout(launchWithRetry, 5000);
      })
      .catch((err) => {
        console.error('[TelegramBot] Launch/polling error:', err?.message || err);
        setTimeout(launchWithRetry, 5000);
      });
  };
  launchWithRetry();
  console.log('Telegram Bot launched');

  process.on('SIGINT', () => {
    try { bot!.stop('SIGINT'); } catch { }
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    try { bot!.stop('SIGTERM'); } catch { }
    process.exit(0);
  });
}

// ─── Webhook Hono App ──────────────────────────────────
const telegramWebhookApp = new Hono();

telegramWebhookApp.post('/webhook', async (c) => {
  if (!bot) return c.json({ error: 'Bot not configured' }, 503);
  try {
    const update = await c.req.json();
    await bot.handleUpdate(update as any);
    return c.json({ ok: true });
  } catch (err: any) {
    console.error('Telegram webhook error:', err);
    return c.json({ error: err.message }, 500);
  }
});

telegramWebhookApp.get('/webhook', async (c) => {
  return c.json({ status: 'ok', webhook: 'POST /api/telegram/webhook' });
});

// Re-exports for backward compatibility
export { telegramWebhookApp, states, isAdmin, ADMIN_IDS };
export type { BotState };