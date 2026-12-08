import { db } from '../db';
import {
  properties,
  propertyPricing,
  propertyCapacity,
  propertySpecs,
  propertyUnavailableDates,
  bookings,
} from '../db/schema';
import { eq, and, gte, lte } from 'drizzle-orm';
import { getDatesInRange } from './invoice-service';
import { unlink } from 'node:fs/promises';

export const INDONESIAN_MONTH_NAMES = [
  '',
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export interface CalendarPosterResult {
  buffer: Buffer;
  filename: string;
  villaName: string;
  monthName: string;
  month: number;
  year: number;
  propId: number;
}

export async function generateCalendarPosterBuffer(
  propId: number,
  targetMonth?: number,
  targetYear?: number
): Promise<CalendarPosterResult> {
  const now = new Date();
  const month = targetMonth && targetMonth >= 1 && targetMonth <= 12 ? targetMonth : now.getMonth() + 1;
  const year = targetYear && targetYear >= 2024 ? targetYear : now.getFullYear();

  const prop = await db
    .select()
    .from(properties)
    .where(eq(properties.id, propId))
    .then((r) => r[0]);

  if (!prop) {
    throw new Error(`Villa dengan ID ${propId} tidak ditemukan.`);
  }

  const pricing = await db
    .select()
    .from(propertyPricing)
    .where(eq(propertyPricing.propertyId, prop.id))
    .then((r) => r[0]);

  const capRow = await db
    .select()
    .from(propertyCapacity)
    .where(eq(propertyCapacity.propertyId, prop.id))
    .then((r) => r[0]);

  const specsRow = await db
    .select()
    .from(propertySpecs)
    .where(eq(propertySpecs.propertyId, prop.id))
    .then((r) => r[0]);

  // Fetch unavailable dates for this month
  const startDateStr = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDateStr = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const unavail = await db
    .select()
    .from(propertyUnavailableDates)
    .where(
      and(
        eq(propertyUnavailableDates.propertyId, prop.id),
        gte(propertyUnavailableDates.date, startDateStr),
        lte(propertyUnavailableDates.date, endDateStr)
      )
    );

  const bookedSet = new Set<string>();
  const maintSet = new Set<string>();

  for (const u of unavail) {
    if (u.reason === 'maintenance') {
      maintSet.add(u.date);
    } else {
      bookedSet.add(u.date);
    }
  }

  // Fetch bookings in this range
  const propBookings = await db
    .select()
    .from(bookings)
    .where(
      and(
        eq(bookings.propertyId, prop.id),
        gte(bookings.checkOut, startDateStr),
        lte(bookings.checkIn, endDateStr)
      )
    );

  for (const b of propBookings) {
    const dates = getDatesInRange(b.checkIn, b.checkOut);
    for (const d of dates) {
      if (d >= startDateStr && d <= endDateStr) {
        bookedSet.add(d);
      }
    }
  }

  const payload = {
    name: prop.name,
    slug: prop.slug,
    year,
    month,
    capacity: Number(capRow?.maxGuests || capRow?.defaultCapacity || 20),
    bedrooms: Number(specsRow?.bedroomCount || 4),
    private_pool: specsRow?.poolLength != null && Number(specsRow.poolLength) > 0,
    booked_dates: Array.from(bookedSet),
    maintenance_dates: Array.from(maintSet),
    sold_dates: [],
    pricing: {
      price_weekday: Number(pricing?.priceWeekday || 0),
      price_friday: Number(pricing?.priceFriday || 0),
      price_weekend: Number(pricing?.priceWeekend || 0),
    },
    discounts: [],
    last_update:
      now.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }) +
      ' ' +
      now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
  };

  const outFilename = `calendar-${prop.id}-${year}-${month}-${Date.now()}.png`;
  const outPath = `/tmp/${outFilename}`;

  const proc = Bun.spawn([
    '/opt/mamangaldi/backend/.venv/bin/python',
    '/opt/mamangaldi/backend/scripts/render_calendar.py',
    '--data',
    JSON.stringify(payload),
    '--output',
    outPath,
  ]);

  const exitCode = await proc.exited;
  if (exitCode !== 0) {
    const errText = await new Response(proc.stderr).text();
    console.error('Python render error:', errText);
    throw new Error(`Gagal merender kalender: ${errText}`);
  }

  const file = Bun.file(outPath);
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Clean up temporary file asynchronously
  unlink(outPath).catch(() => {});

  const monthName = INDONESIAN_MONTH_NAMES[month] || `Bulan ${month}`;
  const filename = `kalender-${prop.slug}-${year}-${String(month).padStart(2, '0')}.png`;

  return {
    buffer,
    filename,
    villaName: prop.name,
    monthName,
    month,
    year,
    propId: prop.id,
  };
}
