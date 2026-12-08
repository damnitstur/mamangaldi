import { Hono } from 'hono';
import { db } from '../db';
import { propertyUnavailableDates, properties, bookings, propertyPricing, propertyCapacity, propertySpecs } from '../db/schema';
import { eq, and, inArray, gte, lte, desc, asc, isNotNull } from 'drizzle-orm';
import { JsonGeneratorService } from '../services/json-generator';
import { GoogleCalendarService } from '../services/google-calendar';
import { authMiddleware } from '../middleware/auth';
import { unlink } from 'fs/promises';

const calendarApp = new Hono();

function getDatesInRange(startDateStr: string, endDateStr: string): string[] {
  if (!startDateStr) return [];
  if (!endDateStr || startDateStr === endDateStr) return [startDateStr];

  const dates: string[] = [];
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);

  const cur = new Date(start);
  while (cur < end) {
    dates.push(cur.toISOString().split('T')[0]);
    cur.setDate(cur.getDate() + 1);
  }
  return dates.length > 0 ? dates : [startDateStr];
}

// ─── HANDLER: GET MONTHLY CALENDAR EVENTS ────────────────────────────────────
async function handleGetEvents(c: any) {
  try {
    const monthQuery = c.req.query('month');
    const yearQuery = c.req.query('year');
    const now = new Date();
    const month = monthQuery ? parseInt(monthQuery, 10) : now.getMonth() + 1; // 1-12
    const year = yearQuery ? parseInt(yearQuery, 10) : now.getFullYear();

    // Range for the requested month (+/- buffer)
    const startDateStr = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const endDateStr = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    const allVillas = await db.select().from(properties);
    const villaMap = new Map(allVillas.map((v) => [v.id, v.name]));

    // 1. Fetch bookings
    const bookingList = await db
      .select()
      .from(bookings)
      .where(
        and(
          gte(bookings.checkOut, startDateStr),
          lte(bookings.checkIn, endDateStr)
        )
      );

    // 2. Fetch unavailable dates (blocks / maintenance)
    const unavailList = await db
      .select()
      .from(propertyUnavailableDates)
      .where(
        and(
          gte(propertyUnavailableDates.date, startDateStr),
          lte(propertyUnavailableDates.date, endDateStr)
        )
      );

    const events: any[] = [];

    // Map bookings
    for (const b of bookingList) {
      const checkInDate = new Date(b.checkIn);
      const checkOutDate = new Date(b.checkOut);
      const diffTime = Math.abs(checkOutDate.getTime() - checkInDate.getTime());
      const nights = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

      events.push({
        id: `booking-${b.id}`,
        booking_code: b.bookingCode,
        title: `${b.customerName} (${nights} mlm)`,
        villa_name: villaMap.get(b.propertyId) || 'Villa',
        property_id: b.propertyId,
        unit_id: b.propertyId,
        start: b.checkIn,
        end: b.checkOut,
        nights,
        is_calendar_block: false,
        status: b.status === 'confirmed' ? 'approved' : b.status,
        phone: b.customerPhone,
        color: {
          bg: '#e0f2fe',
          border: '#38bdf8',
          text: '#0369a1',
        },
      });
    }

    // Group consecutive unavail dates by property & reason & notes
    const blockGroups = new Map<string, { propertyId: number; reason: string; notes: string; dates: string[] }>();
    for (const u of unavailList) {
      if (u.bookingId) continue; // already represented by booking
      const key = `${u.propertyId}-${u.reason}-${u.notes || ''}`;
      if (!blockGroups.has(key)) {
        blockGroups.set(key, {
          propertyId: u.propertyId,
          reason: u.reason,
          notes: (u as any).notes || '',
          dates: [],
        });
      }
      blockGroups.get(key)!.dates.push(u.date);
    }

    for (const group of blockGroups.values()) {
      group.dates.sort();
      const ranges: { start: string; end: string; count: number }[] = [];
      let curStart = group.dates[0];
      let curPrev = new Date(group.dates[0]);
      let count = 1;

      for (let i = 1; i < group.dates.length; i++) {
        const nextDate = new Date(group.dates[i]);
        const diffDays = Math.round((nextDate.getTime() - curPrev.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          count++;
          curPrev = nextDate;
        } else {
          const nextDay = new Date(curPrev);
          nextDay.setDate(nextDay.getDate() + 1);
          ranges.push({ start: curStart, end: nextDay.toISOString().split('T')[0], count });
          curStart = group.dates[i];
          curPrev = nextDate;
          count = 1;
        }
      }
      const nextDay = new Date(curPrev);
      nextDay.setDate(nextDay.getDate() + 1);
      ranges.push({ start: curStart, end: nextDay.toISOString().split('T')[0], count });

      for (let idx = 0; idx < ranges.length; idx++) {
        const r = ranges[idx];
        const isMaint = group.reason === 'maintenance';
        events.push({
          id: `block-${group.propertyId}-${group.reason}-${r.start}`,
          booking_code: `BLK-${group.propertyId}-${r.start}`,
          title: group.notes || (isMaint ? 'Maintenance / Pemeliharaan' : 'Blocked / Terisi'),
          villa_name: villaMap.get(group.propertyId) || 'Villa',
          property_id: group.propertyId,
          unit_id: group.propertyId,
          start: r.start,
          end: r.end,
          nights: r.count,
          is_calendar_block: true,
          status: isMaint ? 'maintenance' : 'block',
          color: isMaint
            ? { bg: '#fef3c7', border: '#f59e0b', text: '#b45309' }
            : { bg: '#fee2e2', border: '#f87171', text: '#b91c1c' },
        });
      }
    }

    return c.json({ success: true, events });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
}

// Support both GET / and GET /events
calendarApp.get('/', authMiddleware, handleGetEvents);
calendarApp.get('/events', authMiddleware, handleGetEvents);

// ─── HANDLER: GET VILLAS WITH PRICING & CALENDAR DATA ────────────────────────
calendarApp.get('/villas', authMiddleware, async (c) => {
  try {
    const allVillas = await db.select().from(properties);
    const allPrices = await db.select().from(propertyPricing);
    const priceMap = new Map(allPrices.map((p) => [p.propertyId, p]));

    const villas = allVillas.map((v) => {
      const pr = priceMap.get(v.id);
      return {
        ...v,
        nama_villa: v.name,
        prices: {
          prices_minggu_kamis: Number(pr?.priceWeekday || 0),
          prices_jumat: Number(pr?.priceFriday || 0),
          prices_sabtu: Number(pr?.priceWeekend || 0),
          price_weekday: Number(pr?.priceWeekday || 0),
          price_friday: Number(pr?.priceFriday || 0),
          price_weekend: Number(pr?.priceWeekend || 0),
        },
        units: [
          {
            id: v.id,
            name: 'Unit Utama',
            max_guests: (v as any).capacity || 2,
            is_primary: true,
          },
        ],
      };
    });

    return c.json({ success: true, villas });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── HANDLER: EXPORT CALENDAR IMAGE (HIGH-PRECISION PYTHON PLAYWRIGHT) ────────
calendarApp.get('/export', authMiddleware, async (c) => {
  try {
    const propIdParam = c.req.query('property_id') || c.req.query('propertyId');
    const monthParam = c.req.query('month');
    const yearParam = c.req.query('year');

    const now = new Date();
    const month = monthParam ? parseInt(monthParam, 10) : now.getMonth() + 1;
    const year = yearParam ? parseInt(yearParam, 10) : now.getFullYear();

    const propId = parseInt(propIdParam || '0', 10);
    if (!propId) {
      return c.json({ success: false, message: 'property_id wajib diisi' }, 400);
    }

    const prop = await db
      .select()
      .from(properties)
      .where(eq(properties.id, propId))
      .then((r) => r[0]);

    if (!prop) {
      return c.json({ success: false, message: 'Property tidak ditemukan' }, 404);
    }

    const pricing = await db
      .select()
      .from(propertyPricing)
      .where(eq(propertyPricing.propertyId, prop.id))
      .then((r) => r[0]);

    // Fetch capacity and specs for specs line in the calendar poster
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

    // Fetch unavail dates for this month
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

    // Also fetch bookings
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
      // Villa specs for the specs subtitle line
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
      last_update: now.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }) + ' ' + now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };

    const outFilename = `calendar-${prop.id}-${year}-${month}-${Date.now()}.png`;
    const outPath = `/tmp/${outFilename}`;

    // Run Python Playwright renderer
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
      return c.json({ success: false, message: 'Gagal merender kalender', error: errText }, 500);
    }

    const file = Bun.file(outPath);
    const arrayBuffer = await file.arrayBuffer();

    // Async cleanup
    unlink(outPath).catch(() => {});

    return new Response(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="kalender-${prop.slug}-${year}-${String(month).padStart(2, '0')}.png"`,
        'Cache-Control': 'no-cache',
      },
    });
  } catch (err: any) {
    console.error('Calendar export error:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── HANDLER: BLOCK DATES ───────────────────────────────────────────────────
async function handleBlock(c: any, propertyIdParam?: number) {
  try {
    const body = await c.req.json().catch(() => ({}));
    const propertyId = propertyIdParam || parseInt(body.property_id || body.propertyId || '0', 10);

    if (!propertyId) {
      return c.json({ success: false, message: 'property_id wajib diisi' }, 400);
    }

    const type = body.type === 'booked' ? 'booked' : (body.type === 'maintenance' ? 'maintenance' : (body.reason === 'maintenance' ? 'maintenance' : (body.type || 'maintenance')));
    const reasonNotes = body.reason || body.notes || body.guest_name || (type === 'maintenance' ? 'Pemeliharaan Fasilitas' : 'Reservasi Tamu');

    let datesToBlock: string[] = [];
    if (Array.isArray(body.dates) && body.dates.length > 0) {
      datesToBlock = body.dates;
    } else {
      const start = body.start_date || body.checkin_date || body.startDate || body.checkIn;
      const end = body.end_date || body.checkout_date || body.endDate || body.checkOut;
      datesToBlock = getDatesInRange(start, end);
    }

    if (datesToBlock.length === 0) {
      return c.json({ success: false, message: 'Rentang tanggal tidak valid' }, 400);
    }

    await db
      .delete(propertyUnavailableDates)
      .where(
        and(
          eq(propertyUnavailableDates.propertyId, propertyId),
          inArray(propertyUnavailableDates.date, datesToBlock)
        )
      );

    for (const d of datesToBlock) {
      await db.insert(propertyUnavailableDates).values({
        propertyId,
        date: d,
        reason: type,
        notes: reasonNotes,
      });
    }

    // 2-Way Sync: Otomatis push block/maintenance ke Google Calendar admin
    try {
      const sortedDates = [...datesToBlock].sort();
      const startDate = sortedDates[0];
      const lastDate = new Date(sortedDates[sortedDates.length - 1]);
      lastDate.setDate(lastDate.getDate() + 1);
      const endDate = lastDate.toISOString().split('T')[0];

      const googleEventId = await GoogleCalendarService.pushBlockEvent(propertyId, {
        type,
        reason: reasonNotes,
        startDate,
        endDate,
      });

      if (googleEventId) {
        await db
          .update(propertyUnavailableDates)
          .set({ googleEventId })
          .where(
            and(
              eq(propertyUnavailableDates.propertyId, propertyId),
              inArray(propertyUnavailableDates.date, datesToBlock)
            )
          );
      }
    } catch (pushErr: any) {
      console.warn('Gagal auto-push Google Calendar saat block:', pushErr.message);
    }

    await JsonGeneratorService.publishAvailabilityChange(propertyId);

    return c.json({
      success: true,
      message: `${datesToBlock.length} tanggal berhasil diblokir (${type === 'maintenance' ? 'Maintenance' : 'Booked'})`,
      dates: datesToBlock,
      type,
    });
  } catch (err: any) {
    console.error('Error blocking calendar dates:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
}

calendarApp.post('/block', authMiddleware, async (c) => handleBlock(c));
calendarApp.post('/:propertyId/block', authMiddleware, async (c) => {
  const propId = parseInt(c.req.param('propertyId') || '0', 10);
  return handleBlock(c, propId);
});

// ─── HANDLER: UNBLOCK DATES ─────────────────────────────────────────────────
async function handleUnblock(c: any, propertyIdParam?: number) {
  try {
    const body = await c.req.json().catch(() => ({}));
    const propertyId = propertyIdParam || parseInt(body.property_id || body.propertyId || '0', 10);

    if (!propertyId) {
      return c.json({ success: false, message: 'property_id wajib diisi' }, 400);
    }

    let datesToUnblock: string[] = [];
    if (Array.isArray(body.dates) && body.dates.length > 0) {
      datesToUnblock = body.dates;
    } else {
      const start = body.start_date || body.checkin_date || body.startDate;
      const end = body.end_date || body.checkout_date || body.endDate;
      datesToUnblock = getDatesInRange(start, end);
    }

    if (datesToUnblock.length === 0) {
      return c.json({ success: false, message: 'Rentang tanggal tidak valid' }, 400);
    }

    // 2-Way Sync: Ambil googleEventId sebelum dihapus untuk dihapus juga dari Google Calendar
    try {
      const targetDates = await db
        .select({ googleEventId: propertyUnavailableDates.googleEventId })
        .from(propertyUnavailableDates)
        .where(
          and(
            eq(propertyUnavailableDates.propertyId, propertyId),
            inArray(propertyUnavailableDates.date, datesToUnblock),
            isNotNull(propertyUnavailableDates.googleEventId)
          )
        );

      const uniqueEventIds = new Set(targetDates.map((t) => t.googleEventId).filter(Boolean) as string[]);
      for (const evId of uniqueEventIds) {
        await GoogleCalendarService.deleteCalendarEvent(propertyId, evId);
      }
    } catch (delErr: any) {
      console.warn('Gagal auto-delete Google Calendar saat unblock:', delErr.message);
    }

    await db
      .delete(propertyUnavailableDates)
      .where(
        and(
          eq(propertyUnavailableDates.propertyId, propertyId),
          inArray(propertyUnavailableDates.date, datesToUnblock)
        )
      );

    await JsonGeneratorService.publishAvailabilityChange(propertyId);

    return c.json({
      success: true,
      message: `${datesToUnblock.length} tanggal berhasil dibuka kembali`,
    });
  } catch (err: any) {
    console.error('Error unblocking calendar dates:', err);
    return c.json({ success: false, message: err.message }, 500);
  }
}

calendarApp.post('/unblock', authMiddleware, async (c) => handleUnblock(c));
calendarApp.post('/:propertyId/unblock', authMiddleware, async (c) => {
  const propId = parseInt(c.req.param('propertyId') || '0', 10);
  return handleUnblock(c, propId);
});

// ─── HANDLER: UPDATE PRICE / DISCOUNTS ───────────────────────────────────────
calendarApp.post('/update-price', authMiddleware, async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const propertyId = parseInt(body.property_id || body.propertyId || '0', 10);

    if (!propertyId) {
      return c.json({ success: false, message: 'property_id wajib diisi' }, 400);
    }

    // Update pricing in DB if provided
    const updateValues: any = {};
    if (body.harga_minggu_kamis !== undefined) updateValues.priceWeekday = String(body.harga_minggu_kamis);
    if (body.harga_jumat !== undefined) updateValues.priceFriday = String(body.harga_jumat);
    if (body.harga_sabtu !== undefined) updateValues.priceWeekend = String(body.harga_sabtu);

    if (Object.keys(updateValues).length > 0) {
      updateValues.updatedAt = new Date();
      await db
        .update(propertyPricing)
        .set(updateValues)
        .where(eq(propertyPricing.propertyId, propertyId));
    }

    await JsonGeneratorService.publishAvailabilityChange(propertyId);

    return c.json({ success: true, message: 'Harga berhasil diperbarui' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── PUBLIC iCAL FEED EXPORT (.ICS) ──────────────────────────────────────────
calendarApp.get('/ical/:idOrSlug', async (c) => {
  try {
    const rawParam = c.req.param('idOrSlug');
    const param = rawParam.replace(/\.ics$/i, '');

    const prop = !isNaN(Number(param))
      ? await db.select().from(properties).where(eq(properties.id, Number(param))).then((r) => r[0])
      : await db.select().from(properties).where(eq(properties.slug, param)).then((r) => r[0]);

    if (!prop) {
      return c.text('404 Not Found: Villa does not exist', 404);
    }

    // Ambil tanggal unavailable (block / maintenance / OTA)
    const unavailList = await db
      .select()
      .from(propertyUnavailableDates)
      .where(eq(propertyUnavailableDates.propertyId, prop.id))
      .orderBy(asc(propertyUnavailableDates.date));

    // Ambil booking aktif
    const bookingList = await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.propertyId, prop.id),
          inArray(bookings.status, ['confirmed', 'paid', 'active'])
        )
      );

    const nowIso = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    const formatDateIcs = (d: string | Date) => {
      const str = typeof d === 'string' ? d.split('T')[0] : d.toISOString().split('T')[0];
      return str.replace(/-/g, '');
    };

    const addOneDayIcs = (d: string | Date) => {
      const date = new Date(d);
      date.setDate(date.getDate() + 1);
      const str = date.toISOString().split('T')[0];
      return str.replace(/-/g, '');
    };

    let icsEvents = '';

    // Events dari bookings
    for (const b of bookingList) {
      const dtStart = formatDateIcs(b.checkIn);
      const dtEnd = formatDateIcs(b.checkOut);
      icsEvents += [
        'BEGIN:VEVENT',
        `UID:booking-${b.id}-${prop.id}@mamangaldi.com`,
        `DTSTAMP:${nowIso}`,
        `DTSTART;VALUE=DATE:${dtStart}`,
        `DTEND;VALUE=DATE:${dtEnd}`,
        'SUMMARY:Reserved (Mamang Aldi)',
        'DESCRIPTION:Reservasi Tamu Mamang Aldi',
        'STATUS:CONFIRMED',
        'TRANSP:OPAQUE',
        'END:VEVENT',
        '',
      ].join('\r\n');
    }

    // Events dari unavailable dates
    for (const u of unavailList) {
      const dtStart = formatDateIcs(u.date);
      const dtEnd = addOneDayIcs(u.date);
      icsEvents += [
        'BEGIN:VEVENT',
        `UID:block-${u.id}-${prop.id}@mamangaldi.com`,
        `DTSTAMP:${nowIso}`,
        `DTSTART;VALUE=DATE:${dtStart}`,
        `DTEND;VALUE=DATE:${dtEnd}`,
        `SUMMARY:Unavailable / ${u.reason || 'Blocked'}`,
        'STATUS:CONFIRMED',
        'TRANSP:OPAQUE',
        'END:VEVENT',
        '',
      ].join('\r\n');
    }

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Mamang Aldi//Channel Manager Calendar 1.0//ID',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:Mamang Aldi - ${prop.name}`,
      'X-WR-TIMEZONE:Asia/Jakarta',
      icsEvents,
      'END:VCALENDAR',
    ].join('\r\n');

    c.header('Content-Type', 'text/calendar; charset=utf-8');
    c.header('Content-Disposition', `inline; filename="${prop.slug}.ics"`);
    c.header('Cache-Control', 'no-cache, no-store, must-revalidate');
    return c.body(icsContent);
  } catch (err: any) {
    return c.text(`Error generating iCal: ${err.message}`, 500);
  }
});

// ─── PARAMETER ROUTE: GET BLOCKED DATES (PLACED AT THE BOTTOM) ───────────────
calendarApp.get('/:propertyId', authMiddleware, async (c) => {
  try {
    const propertyId = parseInt(c.req.param('propertyId') || '0', 10);
    if (!propertyId) {
      return c.json({ success: false, message: 'Invalid property ID' }, 400);
    }

    const list = await db
      .select()
      .from(propertyUnavailableDates)
      .where(eq(propertyUnavailableDates.propertyId, propertyId))
      .orderBy(desc(propertyUnavailableDates.date));

    return c.json({ success: true, data: list });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

export default calendarApp;
