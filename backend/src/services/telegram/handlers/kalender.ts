import { Context, Markup, Telegraf } from 'telegraf';
import { db } from '../../../db';
import { properties } from '../../../db/schema';
import { eq } from 'drizzle-orm';
import { states, setSessionState } from '../types';
import {
  generateCalendarPosterBuffer,
  INDONESIAN_MONTH_NAMES,
} from '../../calendar-poster-service';

function parseMonthYearInput(input: string): { month: number; year: number } | null {
  const now = new Date();
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return null;

  // Match e.g. "9 2026", "09 2026", "9/2026", "09-2026"
  const numMatch = trimmed.match(/^(\d{1,2})[\s\/\-](\d{2,4})$/);
  if (numMatch) {
    let month = parseInt(numMatch[1], 10);
    let year = parseInt(numMatch[2], 10);
    if (year < 100) year += 2000;
    if (month >= 1 && month <= 12 && year >= 2020 && year <= 2035) {
      return { month, year };
    }
  }

  // Match single number (month only in current year)
  const singleNum = parseInt(trimmed, 10);
  if (!isNaN(singleNum) && singleNum >= 1 && singleNum <= 12) {
    return { month: singleNum, year: now.getFullYear() };
  }

  // Match text month e.g. "oktober 2026", "september"
  for (let m = 1; m <= 12; m++) {
    const mName = INDONESIAN_MONTH_NAMES[m].toLowerCase();
    if (trimmed.includes(mName)) {
      const yearMatch = trimmed.match(/\b(20\d{2})\b/);
      const year = yearMatch ? parseInt(yearMatch[1], 10) : now.getFullYear();
      return { month: m, year };
    }
  }

  return null;
}

function getPrevNextMonth(month: number, year: number) {
  let prevMonth = month - 1;
  let prevYear = year;
  if (prevMonth < 1) {
    prevMonth = 12;
    prevYear -= 1;
  }

  let nextMonth = month + 1;
  let nextYear = year;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }

  return { prevMonth, prevYear, nextMonth, nextYear };
}

export async function handleKalender(c: Context) {
  const userId = c.from!.id;

  const villaList = await db
    .select({
      id: properties.id,
      name: properties.name,
    })
    .from(properties)
    .where(eq(properties.status, 'published'))
    .orderBy(properties.id);

  if (villaList.length === 0) {
    return c.reply('Tidak ada villa yang terdaftar.');
  }

  setSessionState(userId, {
    step: 'kalender_selecting_villa',
    data: {},
    villaOptions: villaList.map((v) => ({ id: v.id, name: v.name })),
  });

  const buttons = villaList.map((v) => [
    Markup.button.callback(v.name, `kalender:villa:${v.id}`),
  ]);

  await c.reply('*Pilih Villa untuk Melihat Kalender:*', {
    parse_mode: 'Markdown',
    ...Markup.inlineKeyboard(buttons),
  });
}

export async function handleKalenderSelectVilla(c: Context, text: string) {
  const userId = c.from!.id;
  const state = states.get(userId);
  if (!state) return;

  const num = parseInt(text.trim(), 10);
  const options = state.villaOptions || [];
  if (isNaN(num) || num < 1 || num > options.length) {
    return c.reply(`Pilihan tidak valid. Balas dengan angka 1 - ${options.length}.`);
  }

  const selected = options[num - 1];
  await promptMonthSelection(c, userId, selected.id, selected.name);
}

async function promptMonthSelection(c: Context, userId: number, propId: number, villaName: string) {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const { nextMonth, nextYear } = getPrevNextMonth(currentMonth, currentYear);

  setSessionState(userId, {
    step: 'kalender_waiting_month',
    data: {},
    selectedVilla: { id: propId, name: villaName },
  });

  const curLabel = `${INDONESIAN_MONTH_NAMES[currentMonth]} ${currentYear}`;
  const nextLabel = `${INDONESIAN_MONTH_NAMES[nextMonth]} ${nextYear}`;

  const buttons = [
    [
      Markup.button.callback(`Bulan Ini (${curLabel})`, `kalender:gen:${propId}:${currentMonth}:${currentYear}`),
      Markup.button.callback(`Bulan Depan (${nextLabel})`, `kalender:gen:${propId}:${nextMonth}:${nextYear}`),
    ],
    [Markup.button.callback('Pilih Villa Lain', 'kalender:pick_villa')],
  ];

  await c.reply(
    `Villa: *${villaName}*\n\n` +
    `Pilih bulan di bawah, atau ketik bulan dan tahun yang ingin dilihat:\n` +
    `_Contoh: \`10 2026\` atau \`Oktober 2026\`_`,
    {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard(buttons),
    }
  );
}

export async function handleKalenderWaitingMonth(c: Context, text: string) {
  const userId = c.from!.id;
  const state = states.get(userId);
  if (!state || !state.selectedVilla) return;

  const parsed = parseMonthYearInput(text);
  if (!parsed) {
    return c.reply(
      'Format bulan/tahun tidak dikenali.\n\nContoh yang benar:\n• `10 2026`\n• `Oktober 2026`\n• `11` (bulan 11 tahun ini)\n\n_Ketik /batal jika ingin keluar._',
      { parse_mode: 'Markdown' }
    );
  }

  states.delete(userId);
  await sendCalendarPoster(c, state.selectedVilla.id, parsed.month, parsed.year);
}

async function sendCalendarPoster(c: Context, propId: number, month: number, year: number) {
  await c.reply('Sedang menyiapkan gambar kalender...');

  try {
    const res = await generateCalendarPosterBuffer(propId, month, year);
    const { prevMonth, prevYear, nextMonth, nextYear } = getPrevNextMonth(month, year);

    const prevMonthName = INDONESIAN_MONTH_NAMES[prevMonth];
    const nextMonthName = INDONESIAN_MONTH_NAMES[nextMonth];

    const buttons = [
      [
        Markup.button.callback(`< ${prevMonthName}`, `kalender:nav:${propId}:${prevMonth}:${prevYear}`),
        Markup.button.callback(`${nextMonthName} >`, `kalender:nav:${propId}:${nextMonth}:${nextYear}`),
      ],
      [
        Markup.button.callback('Ganti Villa', 'kalender:pick_villa'),
        Markup.button.callback('Buat Invoice', `ketersediaan:invoice:${propId}`),
      ],
    ];

    await c.replyWithPhoto(
      { source: res.buffer, filename: res.filename },
      {
        caption: `*Kalender Ketersediaan - ${res.villaName}*\nBulan: *${res.monthName} ${res.year}*\n\n_Gunakan tombol di bawah untuk geser bulan tanpa spam chat:_`,
        parse_mode: 'Markdown',
        ...Markup.inlineKeyboard(buttons),
      }
    );
  } catch (err: any) {
    console.error('Error sendCalendarPoster:', err);
    await c.reply(`Gagal memuat kalender: ${err?.message || 'Terjadi kesalahan'}`);
  }
}

export function registerKalenderActions(bot: Telegraf) {
  // Select Villa via button
  bot.action(/^kalender:villa:(\d+)$/, async (c) => {
    const userId = c.from.id;
    const propId = parseInt(c.match[1], 10);
    await c.answerCbQuery();
    try {
      await c.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch { }

    const prop = await db
      .select({ id: properties.id, name: properties.name })
      .from(properties)
      .where(eq(properties.id, propId))
      .then((r) => r[0]);

    const villaName = prop?.name || `Villa #${propId}`;
    await promptMonthSelection(c, userId, propId, villaName);
  });

  // Pick month via quick button
  bot.action(/^kalender:gen:(\d+):(\d+):(\d+)$/, async (c) => {
    const propId = parseInt(c.match[1], 10);
    const month = parseInt(c.match[2], 10);
    const year = parseInt(c.match[3], 10);
    await c.answerCbQuery('Membuat gambar kalender...');
    try {
      await c.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch { }

    await sendCalendarPoster(c, propId, month, year);
  });

  // Navigate month in-place (editMessageMedia - ZERO SPAM)
  bot.action(/^kalender:nav:(\d+):(\d+):(\d+)$/, async (c) => {
    const propId = parseInt(c.match[1], 10);
    const month = parseInt(c.match[2], 10);
    const year = parseInt(c.match[3], 10);

    await c.answerCbQuery('Memperbarui gambar kalender...');

    try {
      const res = await generateCalendarPosterBuffer(propId, month, year);
      const { prevMonth, prevYear, nextMonth, nextYear } = getPrevNextMonth(month, year);
      const prevMonthName = INDONESIAN_MONTH_NAMES[prevMonth];
      const nextMonthName = INDONESIAN_MONTH_NAMES[nextMonth];

      const buttons = [
        [
          Markup.button.callback(`< ${prevMonthName}`, `kalender:nav:${propId}:${prevMonth}:${prevYear}`),
          Markup.button.callback(`${nextMonthName} >`, `kalender:nav:${propId}:${nextMonth}:${nextYear}`),
        ],
        [
          Markup.button.callback('Ganti Villa', 'kalender:pick_villa'),
          Markup.button.callback('Buat Invoice', `ketersediaan:invoice:${propId}`),
        ],
      ];

      // Replace photo media in-place on existing message
      await c.editMessageMedia(
        {
          type: 'photo',
          media: { source: res.buffer, filename: res.filename },
          caption: `*Kalender Ketersediaan - ${res.villaName}*\nBulan: *${res.monthName} ${res.year}*\n\n_Gunakan tombol di bawah untuk geser bulan tanpa spam chat:_`,
          parse_mode: 'Markdown',
        },
        {
          ...Markup.inlineKeyboard(buttons),
        }
      );
    } catch (err: any) {
      console.error('Error in kalender:nav action:', err);
      await c.answerCbQuery('Gagal memperbarui kalender.', { show_alert: true });
    }
  });

  // Pick another villa
  bot.action('kalender:pick_villa', async (c) => {
    await c.answerCbQuery();
    try {
      await c.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch { }
    await handleKalender(c);
  });
}
