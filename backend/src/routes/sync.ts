import { Hono } from 'hono';
import { JsonGeneratorService } from '../services/json-generator';
import { authMiddleware } from '../middleware/auth';

const syncApp = new Hono();

// Status endpoint
syncApp.get('/', authMiddleware, async (c) => {
  return c.json({
    success: true,
    message: 'JSON Sync service siap digunakan',
    endpoints: [
      'POST /all - Sinkronkan seluruh data (katalog, kalender, galeri, cafe, diskon)',
      'POST /index (atau /villas) - Sinkronkan daftar villa (index.json)',
      'POST /calendar - Sinkronkan jadwal & tarif kalender (calendar.json)',
      'POST /discounts - Sinkronkan daftar promosi & diskon (discounts.json)',
      'POST /gallery - Sinkronkan galeri foto villa (gallery.json)',
      'POST /cafe - Sinkronkan menu cafe & produk (cafe.json)',
      'POST /purge - Hapus semua cache JSON statis',
    ],
  });
});

// 1. Sync All
syncApp.post('/all', authMiddleware, async (c) => {
  const startTime = Date.now();
  const result = await JsonGeneratorService.syncAll();
  const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(2));

  const villaCount = Object.keys(result.details).filter((k) => k.endsWith('.json') && !['index.json', 'property-types.json', 'admins.json', 'gallery.json', 'calendar.json', 'cafe.json', 'discounts.json', 'reviews.json'].includes(k)).length;

  const steps = [
    {
      step: 'Tipe Properti (property-types.json)',
      status: result.details['property-types.json'] ? 'ok' : 'error',
      detail: result.details['property-types.json'] ? 'Berhasil disimpan' : 'Gagal',
    },
    {
      step: 'Daftar Villa (index.json)',
      status: result.details['index.json'] ? 'ok' : 'error',
      detail: result.details['index.json'] ? 'Berhasil disimpan' : 'Gagal',
    },
    {
      step: 'Kontak Admin (admins.json)',
      status: result.details['admins.json'] ? 'ok' : 'error',
      detail: result.details['admins.json'] ? 'Berhasil disimpan' : 'Gagal',
    },
    {
      step: 'Galeri Foto (gallery.json)',
      status: result.details['gallery.json'] ? 'ok' : 'error',
      detail: result.details['gallery.json'] ? 'Berhasil disimpan' : 'Gagal',
    },
    {
      step: 'Kalender & Tarif (calendar.json)',
      status: result.details['calendar.json'] ? 'ok' : 'error',
      detail: result.details['calendar.json'] ? 'Berhasil disimpan' : 'Gagal',
    },
    {
      step: 'Menu Cafe (cafe.json)',
      status: result.details['cafe.json'] ? 'ok' : 'error',
      detail: result.details['cafe.json'] ? 'Berhasil disimpan' : 'Gagal',
    },
    {
      step: 'Promosi & Diskon (discounts.json)',
      status: result.details['discounts.json'] ? 'ok' : 'error',
      detail: result.details['discounts.json'] ? 'Berhasil disimpan' : 'Gagal',
    },
    {
      step: 'Detail Villa Lengkap (*.json)',
      status: 'ok',
      detail: `${villaCount} villa berhasil digenerate`,
    },
    {
      step: 'Cache Revalidation (Next.js)',
      status: 'ok',
      detail: 'Webhook on-demand dipicu',
    },
  ];

  return c.json({
    success: result.success,
    message: result.success
      ? `Semua JSON berhasil disinkronkan ke Cloudflare R2 dalam ${elapsed}s`
      : 'Beberapa JSON gagal disinkronkan. Periksa log proses.',
    elapsed,
    steps,
    details: result.details,
  });
});

// 2. Sync Index / Villas
const handleIndexSync = async (c: any) => {
  const startTime = Date.now();
  const ok = await JsonGeneratorService.generateIndexJson();
  await JsonGeneratorService.triggerNextjsRevalidation('index', undefined, { force: true });
  const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(2));

  return c.json({
    success: ok,
    message: ok ? 'index.json (Daftar Villa) berhasil disinkronkan' : 'Gagal sinkronisasi index.json',
    elapsed,
    steps: [
      { step: 'Generate index.json', status: ok ? 'ok' : 'error', detail: 'Daftar katalog villa aktif' },
      { step: 'Upload Cloudflare R2', status: ok ? 'ok' : 'error', detail: 'json/index.json tersimpan' },
      { step: 'Next.js Revalidation', status: 'ok', detail: 'Cache publik diperbarui' },
    ],
  });
};

syncApp.post('/index', authMiddleware, handleIndexSync);
syncApp.post('/villas', authMiddleware, handleIndexSync);

// 3. Sync Calendar
syncApp.post('/calendar', authMiddleware, async (c) => {
  const startTime = Date.now();
  const ok = await JsonGeneratorService.generateCalendarJson();
  await JsonGeneratorService.triggerNextjsRevalidation('calendar', undefined, { force: true });
  const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(2));

  return c.json({
    success: ok,
    message: ok ? 'calendar.json berhasil disinkronkan' : 'Gagal sinkronisasi calendar.json',
    elapsed,
    steps: [
      { step: 'Generate calendar.json', status: ok ? 'ok' : 'error', detail: 'Tarif & ketersediaan tanggal' },
      { step: 'Upload Cloudflare R2', status: ok ? 'ok' : 'error', detail: 'json/calendar.json tersimpan' },
      { step: 'Next.js Revalidation', status: 'ok', detail: 'Cache publik diperbarui' },
    ],
  });
});

// 4. Sync Discounts
syncApp.post('/discounts', authMiddleware, async (c) => {
  const startTime = Date.now();
  const ok = await JsonGeneratorService.generateDiscountsJson();
  await JsonGeneratorService.triggerNextjsRevalidation('discounts', undefined, { force: true });
  const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(2));

  return c.json({
    success: ok,
    message: ok ? 'discounts.json berhasil disinkronkan' : 'Gagal sinkronisasi discounts.json',
    elapsed,
    steps: [
      { step: 'Generate discounts.json', status: ok ? 'ok' : 'error', detail: 'Data promosi & diskon villa' },
      { step: 'Upload Cloudflare R2', status: ok ? 'ok' : 'error', detail: 'json/discounts.json tersimpan' },
      { step: 'Next.js Revalidation', status: 'ok', detail: 'Cache publik diperbarui' },
    ],
  });
});

// 5. Sync Gallery
syncApp.post('/gallery', authMiddleware, async (c) => {
  const startTime = Date.now();
  const ok = await JsonGeneratorService.generateGalleryJson();
  await JsonGeneratorService.triggerNextjsRevalidation('gallery', undefined, { force: true });
  const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(2));

  return c.json({
    success: ok,
    message: ok ? 'gallery.json berhasil disinkronkan' : 'Gagal sinkronisasi gallery.json',
    elapsed,
    steps: [
      { step: 'Generate gallery.json', status: ok ? 'ok' : 'error', detail: 'Koleksi media & foto galeri' },
      { step: 'Upload Cloudflare R2', status: ok ? 'ok' : 'error', detail: 'json/gallery.json tersimpan' },
      { step: 'Next.js Revalidation', status: 'ok', detail: 'Cache publik diperbarui' },
    ],
  });
});

// 6. Sync Cafe
syncApp.post('/cafe', authMiddleware, async (c) => {
  const startTime = Date.now();
  const ok = await JsonGeneratorService.generateCafeJson();
  await JsonGeneratorService.triggerNextjsRevalidation('cafe', undefined, { force: true });
  const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(2));

  return c.json({
    success: ok,
    message: ok ? 'cafe.json berhasil disinkronkan' : 'Gagal sinkronisasi cafe.json',
    elapsed,
    steps: [
      { step: 'Generate cafe.json', status: ok ? 'ok' : 'error', detail: 'Produk & kategori cafe' },
      { step: 'Upload Cloudflare R2', status: ok ? 'ok' : 'error', detail: 'json/cafe.json tersimpan' },
      { step: 'Next.js Revalidation', status: 'ok', detail: 'Cache publik diperbarui' },
    ],
  });
});

// 7. Purge All JSON
syncApp.post('/purge', authMiddleware, async (c) => {
  const startTime = Date.now();
  const result = await JsonGeneratorService.purgeAllJson();
  const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(2));

  return c.json({
    success: result.success,
    message: result.success
      ? `Semua file JSON data statis (${result.purged.length} file) berhasil dibersihkan dari server & Cloudflare R2`
      : 'Gagal membersihkan beberapa file JSON',
    elapsed,
    steps: [
      {
        step: 'Hapus Snapshot JSON R2 & Lokal',
        status: result.success ? 'ok' : 'error',
        detail: `${result.purged.length} file dibersihkan`,
      },
      {
        step: 'Next.js Revalidation',
        status: 'ok',
        detail: 'Cache publik di-reset',
      },
    ],
  });
});

// 8. Sync Algolia Search
syncApp.post('/algolia', authMiddleware, async (c) => {
  const startTime = Date.now();
  const secret = process.env.REVALIDATE_SECRET || '459c8e75876fc9dad887f8069b7aa4ddfac82b0fde4d1d8c';
  const nextjsHost = process.env.NEXTJS_LOCAL_URL || 'http://127.0.0.1:3007';

  let indexOk = false;
  let indexDetail = 'Pending';
  let galleryOk = false;
  let galleryDetail = 'Pending';

  // 1. Sync villas index
  try {
    const res = await fetch(`${nextjsHost}/api/algolia/index`, {
      method: 'POST',
      headers: {
        'x-revalidate-secret': secret,
      },
    });
    const data: any = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      indexOk = true;
      indexDetail = data.message || `Indexed ${data.indexed || 0} villas`;
    } else {
      indexDetail = data.error || `HTTP ${res.status}`;
    }
  } catch (err: any) {
    indexDetail = err.message;
  }

  // 2. Sync gallery index
  try {
    const res = await fetch(`${nextjsHost}/api/algolia/index-gallery`, {
      method: 'POST',
      headers: {
        'x-revalidate-secret': secret,
      },
    });
    const data: any = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      galleryOk = true;
      galleryDetail = data.message || `Indexed ${data.indexed || 0} gallery images`;
    } else {
      galleryDetail = data.error || `HTTP ${res.status}`;
    }
  } catch (err: any) {
    galleryDetail = err.message;
  }

  const ok = indexOk && galleryOk;
  const elapsed = Number(((Date.now() - startTime) / 1000).toFixed(2));

  return c.json({
    success: ok,
    message: ok ? 'Algolia search index synced successfully.' : 'Some Algolia indexing steps failed.',
    elapsed,
    steps: [
      { step: 'Index Villas', status: indexOk ? 'ok' : 'error', detail: indexDetail },
      { step: 'Index Gallery', status: galleryOk ? 'ok' : 'error', detail: galleryDetail },
    ],
  });
});

export default syncApp;
