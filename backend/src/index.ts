import * as dotenv from 'dotenv';
dotenv.config();

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { serveStatic } from 'hono/bun';

import authApp from './routes/auth';
import villasApp from './routes/villas';
import propertyTypesApp from './routes/property-types';
import cafeApp from './routes/cafe';
import bookingsApp from './routes/bookings';
import calendarApp from './routes/calendar';
import syncApp from './routes/sync';
import dashboardApp from './routes/dashboard';
import { googleCalendarApp } from './routes/google-calendar';
import { tasksApp } from './routes/tasks';
import invoicesApp from './routes/invoices';
import { telegramWebhookApp, setupBot } from './services/telegram-bot';

const app = new Hono();

// Global Middlewares
app.use('*', logger());
app.use(
  '*',
  cors({
    origin: (origin) => origin || '*',
    allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    exposeHeaders: ['Content-Length'],
    maxAge: 600,
    credentials: true,
  })
);

// Serve local storage files for development mirror (http://localhost:4000/storage/...)
app.use('/storage/*', serveStatic({ root: './' }));

// Health Check
app.get('/', (c) => {
  return c.json({
    status: 'ok',
    service: 'Mamang Aldi Hono Backend API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      dashboard: '/api/dashboard',
      villas: '/api/villas',
      cafe: '/api/cafe',
      bookings: '/api/bookings',
      calendar: '/api/calendar',
      sync: '/api/sync',
    },
  });
});

app.get('/health', (c) => {
  return c.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

import { db } from './db';
import { properties, propertyPricing } from './db/schema';
import { eq } from 'drizzle-orm';

// Legacy / convenience endpoint for CalendarPricePage: /api/villa-price/:id
app.get('/api/villa-price/:id', async (c) => {
  const idOrSlug = c.req.param('id');
  const numId = parseInt(idOrSlug);
  let prop;
  if (!isNaN(numId) && String(numId) === idOrSlug) {
    prop = await db.select().from(properties).where(eq(properties.id, numId)).then((r) => r[0]);
  }
  if (!prop) {
    prop = await db.select().from(properties).where(eq(properties.slug, idOrSlug)).then((r) => r[0]);
  }
  if (!prop) {
    return c.json({ success: false, message: 'Not found' }, 404);
  }
  const pricing = await db
    .select()
    .from(propertyPricing)
    .where(eq(propertyPricing.propertyId, prop.id))
    .then((r) => r[0]);
  const weekday = Number(pricing?.priceWeekday || 0);
  const friday = Number(pricing?.priceFriday || 0);
  const weekend = Number(pricing?.priceWeekend || 0);
  return c.json({
    harga_minggu_kamis: weekday,
    harga_jumat: friday,
    harga_sabtu: weekend,
    price_weekday: weekday,
    price_friday: friday,
    price_weekend: weekend,
  });
});

const villaBasePricesApp = new Hono();
villaBasePricesApp.get('/', async (c) => {
  const allProps = await db.select().from(properties);
  const allPrices = await db.select().from(propertyPricing);
  const priceMap = new Map(allPrices.map((p) => [p.propertyId, p]));

  const data = allProps.map((p) => {
    const pr = priceMap.get(p.id);
    return {
      id: p.id,
      property_id: p.id,
      admin_id: null,
      weekday_price: Number(pr?.priceWeekday || 0),
      friday_price: Number(pr?.priceFriday || 0),
      weekend_price: Number(pr?.priceWeekend || 0),
      special_price_dates: [],
      created_at: pr?.createdAt ? pr.createdAt.toISOString() : new Date().toISOString(),
      updated_at: pr?.updatedAt ? pr.updatedAt.toISOString() : new Date().toISOString(),
      villa: {
        id: p.id,
        nama_villa: p.name,
      },
    };
  });

  return c.json({
    data,
    current_page: 1,
    last_page: 1,
    total: data.length,
    per_page: 50,
  });
});

// Route Mounts
app.route('/api/auth', authApp);
app.route('/api/dashboard', dashboardApp);
app.route('/api/villas', villasApp);
app.route('/api/property-types', propertyTypesApp);
app.route('/api/cafe', cafeApp);
app.route('/api/bookings', bookingsApp);
app.route('/api/calendar', calendarApp);
app.route('/api/sync', syncApp);
app.route('/api/invoices', invoicesApp);

// Compatibility Mounts for Admin UI
app.route('/api/v1/admin/dashboard', dashboardApp);
app.route('/api/v1/admin/villas', villasApp);
app.route('/api/v1/admin/property-types', propertyTypesApp);
app.route('/api/v1/admin/villa-base-prices', villaBasePricesApp);
app.route('/api/v1/admin/calendar', calendarApp);
app.route('/api/v1/calendar', calendarApp);
app.route('/api/v1/google-calendar', googleCalendarApp);
app.route('/api/v1/admin/google-calendar', googleCalendarApp);
app.route('/api/v1/admin/json-sync', syncApp);
app.route('/api/v1/admin/auth', authApp);
app.route('/api/v1/admin/invoices', invoicesApp);
app.route('/api/v1/admin/bookings', bookingsApp);
app.route('/api/v1/admin/booking-requests', bookingsApp);
app.get('/api/v1/ota/properties', async (c) => {
  const allProps = await db.select().from(properties);
  return c.json({ data: allProps.map((p) => ({ id: p.id, name: p.name })) });
});
app.route('/api/tasks', tasksApp);
app.route('/api/v1/admin/tasks', tasksApp);
app.route('/api/telegram', telegramWebhookApp);
setupBot();

// ─── GOOGLE CALENDAR PUSH WEBHOOK + FALLBACK AUTO-SYNC ───────────────────────
// Perubahan kalender didorong Google via watch channel ke
// POST /api/v1/google-calendar/webhook. ensureWatches() mendaftarkan watch
// baru + memperbarui yang kedaluwarsa (< 3 hari).
// Sebagai jaring pengaman (karena Google kadang menjatuhkan push notification
// atau Cloudflare men-challenge POST webhook), jalankan fallback sync ringan
// tiap 1 menit (single-flight; hanya tulis DB/R2 bila ada perubahan).
import { GoogleCalendarService } from './services/google-calendar';

let gcalAutoSyncRunning = false;
async function runGcalFallbackSync() {
  if (gcalAutoSyncRunning) return;
  gcalAutoSyncRunning = true;
  try {
    const res = await GoogleCalendarService.syncAllVillas();
    if (res.totalImported > 0 || res.details.some((d: any) => (d.deletedCount || 0) > 0)) {
      console.log(`🔄 [GCalAutoSync] Perubahan terdeteksi & disinkronkan (imported=${res.totalImported})`);
    }
  } catch (err: any) {
    console.warn('⚠️ [GCalAutoSync] gagal:', err?.message || err);
  } finally {
    gcalAutoSyncRunning = false;
  }
}

setTimeout(async () => {
  try {
    await GoogleCalendarService.ensureWatches();
    await runGcalFallbackSync();
  } catch {
    // silent catch in background
  }
}, 10000);

setInterval(() => {
  void runGcalFallbackSync();
}, 60 * 1000);

setInterval(async () => {
  try {
    await GoogleCalendarService.ensureWatches();
  } catch {
    // silent catch in background
  }
}, 6 * 60 * 60 * 1000);

// ─── BACKGROUND OTA iCAL AUTO-SYNC (Setiap 30 Menit + sekali saat startup) ────
// Menarik kalender Airbnb/Booking/Agoda (iCal) agar blokir tanggal OTA selalu
// terbaru tanpa harus menekan "Sync iCal Sekarang" manual di halaman admin.
// Interval 30 menit (bukan lebih rapat): feed iCal Airbnb sendiri di-cache
// berjam-jam di sisi mereka, jadi polling lebih sering hanya membakar resource
// tanpa data lebih segar. Sync juga no-op (tanpa tulis DB/regen JSON) jika
// feed tidak berubah sejak sync sebelumnya.
import { syncAllVillasOta } from './routes/villas/ota';

setTimeout(async () => {
  try {
    await syncAllVillasOta();
  } catch {
    // silent catch in background
  }
}, 10000);

setInterval(async () => {
  try {
    await syncAllVillasOta();
  } catch {
    // silent catch in background
  }
}, 30 * 60 * 1000);

const PORT = parseInt(process.env.PORT || '4000');

console.log(`🚀 Mamang Aldi Hono Backend running on port ${PORT}`);

export default {
  port: PORT,
  fetch: app.fetch,
  idleTimeout: 120, // 120 detik agar scraping Apify / sinkronisasi ulasan tidak timeout
};
