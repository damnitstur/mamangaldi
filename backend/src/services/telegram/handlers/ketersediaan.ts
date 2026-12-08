import { Context, Markup, Telegraf } from 'telegraf';
import { db } from '../../../db';
import { properties, propertyUnavailableDates, propertyCapacity, propertySpecs, propertyOperations } from '../../../db/schema';
import { eq, and, inArray, gte, asc } from 'drizzle-orm';
import { states, setSessionState } from '../types';
import { parseDateRangeInput, formatDateDisplay, BOOKING_TEMPLATE } from '../parsers';
import { getDatesInRange } from '../../invoice-service';

export async function handleKetersediaan(c: Context) {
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
    step: 'ketersediaan_selecting_villa',
    data: {},
    villaOptions: villaList,
  });

  const buttons = villaList.map((v) => [
    Markup.button.callback(v.name, `ketersediaan:pick_villa:${v.id}`),
  ]);

  await c.reply('*Pilih Villa untuk Cek Ketersediaan:*', {
    parse_mode: 'Markdown',
    ...Markup.inlineKeyboard(buttons),
  });
}

export async function showVillaAvailabilityPrompt(c: Context, userId: number, selected: any) {
  const state = states.get(userId) || { data: {}, step: '' };
  setSessionState(userId, {
    ...state,
    step: 'ketersediaan_waiting_dates',
    selectedVilla: selected,
  });

  const today = new Date().toISOString().split('T')[0];
  const upcoming = await db
    .select({
      date: propertyUnavailableDates.date,
      notes: propertyUnavailableDates.notes,
    })
    .from(propertyUnavailableDates)
    .where(
      and(
        eq(propertyUnavailableDates.propertyId, selected.id),
        gte(propertyUnavailableDates.date, today)
      )
    )
    .orderBy(asc(propertyUnavailableDates.date))
    .limit(12);

  let bookedInfo = '_Belum ada jadwal booking terdekat (Semua tanggal kosong/tersedia)._';
  if (upcoming.length > 0) {
    bookedInfo = upcoming
      .map((e) => {
        let source = 'Booked';
        const n = (e.notes || '').toLowerCase();
        if (n.includes('airbnb')) source = 'Airbnb (iCal)';
        else if (n.includes('maintenance')) source = 'Maintenance';
        else if (n.includes('invoice')) source = e.notes || 'Invoice';
        return `• \`${formatDateDisplay(e.date)}\` : ${source}`;
      })
      .join('\n');
  }

  const now = new Date();
  const buttons = [
    [
      Markup.button.callback(
        'Lihat Poster Kalender',
        `kalender:gen:${selected.id}:${now.getMonth() + 1}:${now.getFullYear()}`
      ),
      Markup.button.callback('Pilih Villa Lain', 'ketersediaan:pick_villa'),
    ],
  ];

  return c.reply(
    `Villa: *${selected.name}*\n\n` +
    `*Jadwal Terisi Terdekat (Mulai Hari Ini):*\n${bookedInfo}\n\n` +
    `─────────────────────────\n` +
    `*Cek Rentang Tanggal:*\n` +
    `Kirimkan rentang tanggal yang ingin dicek:\n\n` +
    `Contoh cepat:\n\`25/09/2026 - 27/09/2026\`\n\n` +
    `Atau via format:\n` +
    `\`\`\`\nTanggal Check-in : 25/09/2026\nTanggal Check-out : 27/09/2026\n\`\`\`\n` +
    `_Ketik /batal jika ingin keluar._`,
    {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard(buttons),
    }
  );
}

export async function handleKetersediaanSelectVilla(c: Context, text: string) {
  const userId = c.from!.id;
  const state = states.get(userId);
  if (!state) return;

  const num = parseInt(text.trim(), 10);
  const options = state.villaOptions || [];

  if (isNaN(num) || num < 1 || num > options.length) {
    return c.reply(`Pilihan tidak valid. Masukkan angka 1 - ${options.length}.`);
  }

  const selected = options[num - 1];
  await showVillaAvailabilityPrompt(c, userId, selected);
}

export async function handleKetersediaanWaitingDates(c: Context, text: string) {
  const userId = c.from!.id;
  const state = states.get(userId);
  if (!state) return;

  const rangeResult = parseDateRangeInput(text);
  if (rangeResult.error || !rangeResult.checkIn || !rangeResult.checkOut) {
    return c.reply(`[Perhatian] ${rangeResult.error || 'Format tanggal tidak valid.'}`, {
      parse_mode: 'Markdown',
    });
  }

  const { checkIn, checkOut } = rangeResult;
  const villa = state.selectedVilla;
  const propertyId = villa?.id || 1;
  const villaName = villa?.name || 'Villa';

  const datesToCheck = getDatesInRange(checkIn, checkOut);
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
        if (n.includes('airbnb')) source = 'Airbnb (iCal)';
        else if (n.includes('maintenance')) source = 'Maintenance';
        else if (n.includes('invoice')) source = e.notes || 'Invoice';
        return `• *${formatDateDisplay(e.date)}* : ${source}`;
      })
      .join('\n');

    return c.reply(
      `*VILLA TIDAK TERSEDIA (SUDAH TERISI)*\n\n` +
      `Villa: *${villaName}*\n` +
      `Tanggal Cek: *${formatDateDisplay(checkIn)} s/d ${formatDateDisplay(checkOut)}* (${datesToCheck.length} malam)\n\n` +
      `Tanggal yang sudah diblokir:\n${conflictDetails}\n\n` +
      `Silakan kirim tanggal lain untuk dicek kembali, atau ganti villa:`,
      {
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('Pilih Villa Lain', 'ketersediaan:pick_villa')],
        ]),
      }
    );
  }

  setSessionState(userId, {
    ...state,
    checkedDates: { checkIn, checkOut },
  });

  return c.reply(
    `*VILLA TERSEDIA (KOSONG)*\n\n` +
    `Villa: *${villaName}*\n` +
    `Check-in : *${formatDateDisplay(checkIn)}*\n` +
    `Check-out : *${formatDateDisplay(checkOut)}*\n` +
    `Durasi : *${datesToCheck.length} malam*\n\n` +
    `Semua tanggal tersebut *TERSEDIA* dan belum ada reservasi (Airbnb maupun Offline).\n\n` +
    `Kirim rentang tanggal lain jika ingin mengecek lagi, atau klik tombol di bawah untuk langsung membuat invoice.`,
    {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('Buat Invoice Villa Ini', `ketersediaan:invoice:${propertyId}`)],
        [Markup.button.callback('Pilih Villa Lain', 'ketersediaan:pick_villa')],
      ]),
    }
  );
}

export function registerKetersediaanActions(bot: Telegraf) {
  bot.action(/^ketersediaan:invoice:(\d+)$/, async (c) => {
    const userId = c.from.id;
    const propertyId = parseInt(c.match[1], 10);
    const state = states.get(userId);

    let villa = state?.selectedVilla;
    if (!villa || villa.id !== propertyId) {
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
        .where(eq(properties.id, propertyId))
        .limit(1);
      if (v) {
        villa = {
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

    const villaName = villa?.name || 'Villa';

    let formTemplate = BOOKING_TEMPLATE;
    if (state?.checkedDates) {
      formTemplate = formTemplate
        .replace('Tanggal Check-in : ...', `Tanggal Check-in : ${formatDateDisplay(state.checkedDates.checkIn)}`)
        .replace('Tanggal Check-out : ...', `Tanggal Check-out : ${formatDateDisplay(state.checkedDates.checkOut)}`);
    }

    setSessionState(userId, {
      step: 'waiting_booking',
      selectedVilla: villa,
      data: {},
    });

    await c.answerCbQuery('Lanjut ke pembuatan invoice');
    try {
      await c.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch { }

    await c.reply(
      `Villa dipilih: *${villaName}*\n\nSilakan isi sisa data form berikut lalu kirim kembali:\n\n\`\`\`\n${formTemplate}\n\`\`\``,
      { parse_mode: 'Markdown' }
    );
  });

  bot.action('ketersediaan:pick_villa', async (c) => {
    await c.answerCbQuery();
    try {
      await c.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch { }
    await handleKetersediaan(c);
  });

  bot.action(/^ketersediaan:pick_villa:(\d+)$/, async (c) => {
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

    await showVillaAvailabilityPrompt(c, userId, selected);
  });
}
