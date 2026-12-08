import { Hono } from 'hono';
import { db } from '../../db';
import {
  properties,
  propertyOtaChannels,
  propertyMarketing,
  propertyUnavailableDates,
  bookings,
} from '../../db/schema';
import { eq, and, sql, asc, lt } from 'drizzle-orm';
import { authMiddleware } from '../../middleware/auth';
import { JsonGeneratorService } from '../../services/json-generator';
import { resolveProperty } from './helpers';

export const otaApp = new Hono();

// Helper untuk format YYYY-MM-DD
function toDateString(d: Date | string): string {
  if (typeof d === 'string') {
    // Jika format YYYYMMDD atau ISO
    if (/^\d{8}$/.test(d)) {
      return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
    }
    return d.split('T')[0];
  }
  return d.toISOString().split('T')[0];
}

// Simple iCal VEVENT parser — hardened:
// - unfolds folded lines (RFC 5545: continuation lines start with space/tab)
// - splits property name/params from value on the FIRST ':' (values may contain ':')
interface ParsedIcsEvent {
  uid: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  summary: string;
  stamp: string; // raw DTSTAMP (mis. 20260917T152053Z) — penanda freshness feed OTA
}

function unfoldIcsLines(icsText: string): string[] {
  const raw = icsText.split(/\r?\n/);
  const out: string[] = [];
  for (const line of raw) {
    if (/^[ \t]/.test(line) && out.length > 0) {
      out[out.length - 1] += line.slice(1);
    } else {
      out.push(line);
    }
  }
  return out;
}

function icsValue(line: string): string {
  const idx = line.indexOf(':');
  return idx === -1 ? '' : line.slice(idx + 1).trim();
}

function parseIcsContent(icsText: string): ParsedIcsEvent[] {
  const events: ParsedIcsEvent[] = [];
  const veventBlocks = icsText.split(/BEGIN:VEVENT/i);

  for (let i = 1; i < veventBlocks.length; i++) {
    const block = veventBlocks[i].split(/END:VEVENT/i)[0];
    if (!block) continue;

    let uid = `event-${i}`;
    let startDate = '';
    let endDate = '';
    let summary = 'Booked (iCal)';
    let stamp = '';

    const lines = unfoldIcsLines(block);
    for (const line of lines) {
      if (/^UID:/i.test(line)) {
        uid = icsValue(line) || uid;
      } else if (/^SUMMARY:/i.test(line)) {
        summary = icsValue(line) || summary;
      } else if (/^DTSTART/i.test(line)) {
        const val = icsValue(line);
        if (val) startDate = toDateString(val);
      } else if (/^DTEND/i.test(line)) {
        const val = icsValue(line);
        if (val) endDate = toDateString(val);
      } else if (/^DTSTAMP/i.test(line)) {
        stamp = icsValue(line);
      }
    }

    if (startDate && endDate) {
      events.push({ uid, startDate, endDate, summary, stamp });
    }
  }

  return events;
}

// ─── 1. GET VILLA OTA CONNECTIONS ────────────────────────────────────────────
otaApp.get('/:idOrSlug/ota', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const channels = await db
      .select()
      .from(propertyOtaChannels)
      .where(eq(propertyOtaChannels.propertyId, prop.id))
      .orderBy(asc(propertyOtaChannels.id));

    // Ambil link airbnb lama jika ada
    const marketing = await db
      .select()
      .from(propertyMarketing)
      .where(eq(propertyMarketing.propertyId, prop.id))
      .then((r) => r[0]);

    // Dapatkan host URL dari request
    const proto = c.req.header('x-forwarded-proto') || 'https';
    const host = c.req.header('host') || 'api.mamangaldi.com';
    const icalExportUrl = `${proto}://${host}/api/v1/calendar/ical/${prop.slug}.ics`;

    return c.json({
      success: true,
      data: {
        property_id: prop.id,
        property_name: prop.name,
        slug: prop.slug,
        ical_export_url: icalExportUrl,
        airbnb_link: marketing?.airbnbLink || '',
        channels: channels.map((ch) => ({
          id: ch.id,
          channel: ch.channel,
          channel_name: ch.channelName,
          listing_url: ch.listingUrl || '',
          ical_url: ch.icalUrl || '',
          sync_enabled: ch.syncEnabled,
          sync_status: ch.syncStatus,
          last_synced_at: ch.lastSyncedAt,
          last_sync_error: ch.lastSyncError,
          api_config: ch.apiConfig || null,
        })),
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 2. SAVE / UPDATE VILLA OTA CONNECTIONS ──────────────────────────────────
otaApp.put('/:idOrSlug/ota', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const body = await c.req.json();
    const channelsInput = Array.isArray(body.channels) ? body.channels : [];

    await db.transaction(async (tx) => {
      // Hapus channels lama
      await tx.delete(propertyOtaChannels).where(eq(propertyOtaChannels.propertyId, prop.id));

      if (channelsInput.length > 0) {
        await tx.insert(propertyOtaChannels).values(
          channelsInput.map((ch: any) => ({
            propertyId: prop.id,
            channel: ch.channel || 'other',
            channelName: ch.channel_name || ch.channelName || 'OTA',
            listingUrl: ch.listing_url || ch.listingUrl || null,
            icalUrl: ch.ical_url || ch.icalUrl || null,
            syncEnabled: ch.sync_enabled ?? ch.syncEnabled ?? true,
            syncStatus: ch.sync_status || 'idle',
            lastSyncedAt: ch.last_synced_at ? new Date(ch.last_synced_at) : null,
            lastSyncError: ch.last_sync_error || null,
            apiConfig: ch.api_config || ch.apiConfig || null,
          }))
        );
      }

      // Sinkronkan airbnb_link ke property_marketing jika ada channel airbnb
      const airbnbChannel = channelsInput.find((ch: any) => ch.channel === 'airbnb');
      const airbnbUrl = airbnbChannel?.listing_url || airbnbChannel?.listingUrl || body.airbnb_link;

      if (airbnbUrl !== undefined) {
        await tx
          .insert(propertyMarketing)
          .values({
            propertyId: prop.id,
            airbnbLink: airbnbUrl || null,
          })
          .onConflictDoUpdate({
            target: propertyMarketing.propertyId,
            set: {
              airbnbLink: airbnbUrl || null,
              updatedAt: new Date(),
            },
          });
      }
    });

    // Otomatis regenerate file static JSON
    await JsonGeneratorService.generateIndexJson();
    await JsonGeneratorService.generateVillaDetailJson(prop.id);

    return c.json({
      success: true,
      message: 'Pengaturan koneksi OTA berhasil disimpan',
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── Shared OTA iCal sync logic (dipakai endpoint manual + auto-sync) ─────────
// Anti-bloat & anti-stale design:
// - Tanggal < hari ini (Asia/Jakarta) TIDAK diimpor, dan baris OTA lama yang
//   sudah lewat dibersihkan — tabel tidak membengkak oleh masa lalu.
// - Steady-state (feed tidak berubah) = NOL tulis DB untuk channel tsb.
// - Bulk insert 1 query per channel (bukan 1 query per tanggal).
// - Snapshot JSON + revalidasi Next.js hanya jika ada perubahan beneran.
export interface OtaSyncChannelResult {
  channel: string;
  name: string;
  status: 'success' | 'failed' | 'skipped';
  reason?: string;
  error?: string;
  events_found?: number;
  dates_imported?: number;
  /** true jika sync ini mengubah data (tulis DB). false = feed sama, skip tulis. */
  changed?: boolean;
  /** jumlah baris masa lalu yang dibersihkan */
  cleaned_past?: number;
  /** DTSTAMP maksimum dari feed (ISO) = "data Airbnb per ..." */
  feed_stamp?: string | null;
}

/** Tanggal hari ini dalam zona Asia/Jakarta, format YYYY-MM-DD. */
export function todayJakarta(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function nextDayStr(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + 1);
  return dt.toISOString().split('T')[0];
}

function sameStringSet(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

/** Ubah DTSTAMP mentah (20260917T152053Z) jadi ISO agar mudah dibaca. */
function stampToIso(stamp: string): string | null {
  const m = stamp.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z?$/);
  if (!m) return null;
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`;
}

export async function syncVillaOtaChannels(
  propertyId: number
): Promise<{ results: OtaSyncChannelResult[]; conflicts: any[]; totalImportedDates: number; changed: boolean; skippedLocked?: boolean }> {
  // P3: lock per-villa — auto-sync + manual sync untuk villa yang sama tidak
  // bertabrakan; villa berbeda tetap boleh jalan paralel.
  if (!tryAcquireOtaLock(propertyId)) {
    return {
      results: [
        {
          channel: '*',
          name: 'OTA',
          status: 'skipped',
          reason: 'Sync already running for this villa',
          changed: false,
        },
      ],
      conflicts: [],
      totalImportedDates: 0,
      changed: false,
      skippedLocked: true,
    };
  }
  try {
    return await syncVillaOtaChannelsInner(propertyId);
  } finally {
    releaseOtaLock(propertyId);
  }
}

// ─── Lock per-villa untuk sync OTA (P3: cegah run bertumpuk) ────────────────
const otaSyncLocks = new Set<number>();

export function tryAcquireOtaLock(propertyId: number): boolean {
  if (otaSyncLocks.has(propertyId)) return false;
  otaSyncLocks.add(propertyId);
  return true;
}

export function releaseOtaLock(propertyId: number): void {
  otaSyncLocks.delete(propertyId);
}

async function syncVillaOtaChannelsInner(
  propertyId: number
): Promise<{ results: OtaSyncChannelResult[]; conflicts: any[]; totalImportedDates: number; changed: boolean }> {
  const todayStr = todayJakarta();
  const channels = await db
    .select()
    .from(propertyOtaChannels)
    .where(and(eq(propertyOtaChannels.propertyId, propertyId), eq(propertyOtaChannels.syncEnabled, true)));

  // SATU query snapshot untuk seluruh villa (bukan 1 query per tanggal).
  const existingRows = await db
    .select({ date: propertyUnavailableDates.date, notes: propertyUnavailableDates.notes })
    .from(propertyUnavailableDates)
    .where(eq(propertyUnavailableDates.propertyId, propertyId));
  const existingByDate = new Map(existingRows.map((r) => [r.date, r.notes ?? '']));

  const results: OtaSyncChannelResult[] = [];
  const detectedConflicts: any[] = [];
  let totalImportedDates = 0;
  let villaChanged = false;

  for (const ch of channels) {
    const tag = `OTA_SYNC:${ch.channel}`;
    if (!ch.icalUrl || !ch.icalUrl.trim().startsWith('http')) {
      results.push({
        channel: ch.channel,
        name: ch.channelName,
        status: 'skipped',
        reason: 'Link iCal tidak valid atau kosong',
        changed: false,
      });
      continue;
    }

    try {
      const res = await fetch(ch.icalUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; MamangAldi-ChannelManager/1.0)',
          Accept: 'text/calendar, text/plain, */*',
        },
        signal: AbortSignal.timeout(15000),
      });

      if (!res.ok) {
        throw new Error(`HTTP Error ${res.status}: ${res.statusText}`);
      }

      const icsText = await res.text();
      const parsedEvents = parseIcsContent(icsText);

      // Kumpulkan tanggal feed, HANYA hari ini & masa depan.
      const feedDates = new Set<string>();
      let maxStamp = '';
      for (const ev of parsedEvents) {
        if (ev.stamp && ev.stamp > maxStamp) maxStamp = ev.stamp;
        if (!ev.startDate || !ev.endDate) continue;
        for (let d = ev.startDate; d < ev.endDate; d = nextDayStr(d)) {
          if (d >= todayStr) feedDates.add(d);
          if (d > '2035-01-01') break; // guard: event korup dengan rentang raksasa
        }
      }
      const feedStampIso = maxStamp ? stampToIso(maxStamp) : null;

      // Set lama channel ini (hanya yang masih relevan >= hari ini).
      const oldDates = new Set(
        existingRows.filter((r) => r.notes === tag && r.date >= todayStr).map((r) => r.date)
      );

      // Tanggal feed yang sudah diblokir pihak lain (booking/manual) BUKAN milik
      // channel ini — kecualikan dari perbandingan & insert agar steady-state
      // tidak rewrite terus-menerus.
      const blockedByOthers = new Set(
        [...feedDates].filter((d) => {
          const ex = existingByDate.get(d);
          return ex !== undefined && ex !== tag;
        })
      );
      const insertable = new Set([...feedDates].filter((d) => !blockedByOthers.has(d)));
      const changed = !sameStringSet(oldDates, insertable);

      // Deteksi konflik terhadap blokir non-OTA channel ini (booking/manual).
      for (const d of blockedByOthers) {
        const evSummary = parsedEvents.find((e) => e.startDate <= d && d < e.endDate)?.summary ?? 'Booked (iCal)';
        detectedConflicts.push({
          date: d,
          channelA: existingByDate.get(d) || 'manual',
          channelB: ch.channelName,
          event: evSummary,
        });
      }

      let channelImported = 0;
      if (changed) {
        // Full refresh channel ini: hapus semua baris lamanya, insert bulk yang baru.
        await db
          .delete(propertyUnavailableDates)
          .where(and(eq(propertyUnavailableDates.propertyId, propertyId), eq(propertyUnavailableDates.notes, tag)));

        // Perbarui snapshot: buang entri tag lama.
        for (const [d, n] of [...existingByDate]) if (n === tag) existingByDate.delete(d);

        // Hanya insert tanggal yang TIDAK diblokir pihak lain (konflik = milik pihak lain).
        const rows = [...insertable]
          .filter((d) => !existingByDate.has(d))
          .map((d) => ({ propertyId, date: d, reason: 'booked', notes: tag }));
        if (rows.length > 0) {
          await db.insert(propertyUnavailableDates).values(rows);
          for (const r of rows) existingByDate.set(r.date, tag);
        }
        channelImported = rows.length;
        totalImportedDates += rows.length;
        villaChanged = true;
      }

      // Cleanup: hapus baris OTA channel ini yang sudah lewat (anti-bloat masa lalu).
      let cleanedPast = 0;
      const hasPast = existingRows.some((r) => r.notes === tag && r.date < todayStr);
      if (hasPast) {
        await db
          .delete(propertyUnavailableDates)
          .where(
            and(
              eq(propertyUnavailableDates.propertyId, propertyId),
              eq(propertyUnavailableDates.notes, tag),
              lt(propertyUnavailableDates.date, todayStr)
            )
          );
        cleanedPast = existingRows.filter((r) => r.notes === tag && r.date < todayStr).length;
        if (cleanedPast > 0) villaChanged = true;
      }

      // Simpan status + freshness feed ke channel (admin bisa lihat "data Airbnb per ...").
      const prevConfig = (ch.apiConfig as Record<string, any> | null) || {};
      await db
        .update(propertyOtaChannels)
        .set({
          syncStatus: 'healthy',
          lastSyncedAt: new Date(),
          lastSyncError: null,
          apiConfig: {
            ...prevConfig,
            ota_last_feed_stamp: feedStampIso,
            ota_events_found: parsedEvents.length,
            ota_last_dates: feedDates.size,
          } as any,
          updatedAt: new Date(),
        })
        .where(eq(propertyOtaChannels.id, ch.id));

      results.push({
        channel: ch.channel,
        name: ch.channelName,
        status: 'success',
        events_found: parsedEvents.length,
        dates_imported: channelImported,
        changed,
        cleaned_past: cleanedPast,
        feed_stamp: feedStampIso,
      });
    } catch (err: any) {
      await db
        .update(propertyOtaChannels)
        .set({
          syncStatus: 'failed',
          lastSyncError: err.message,
          updatedAt: new Date(),
        })
        .where(eq(propertyOtaChannels.id, ch.id));

      results.push({
        channel: ch.channel,
        name: ch.channelName,
        status: 'failed',
        error: err.message,
        changed: false,
      });
    }
  }

  return { results, conflicts: detectedConflicts, totalImportedDates, changed: villaChanged };
}

/** Sync semua villa yang punya channel OTA aktif. Dipakai auto-sync background. */
export async function syncAllVillasOta(): Promise<{ villas: number; dates: number; changedVillas: number; details: any[] }> {
  const allChannels = await db.select().from(propertyOtaChannels).where(eq(propertyOtaChannels.syncEnabled, true));
  const propertyIds = [...new Set(allChannels.map((c) => c.propertyId))];
  const details: any[] = [];
  let dates = 0;
  let changedVillas = 0;
  for (const pid of propertyIds) {
    try {
      const r = await syncVillaOtaChannels(pid);
      dates += r.totalImportedDates;
      // Jalur tanggal P1: availability + calendar + revalidate (tanpa rebuild detail/index).
      if (r.changed) {
        changedVillas++;
        await JsonGeneratorService.publishAvailabilityChange(pid);
      }
      details.push({ property_id: pid, ...r });
    } catch (err: any) {
      details.push({ property_id: pid, error: err.message });
    }
  }
  // P1-full: TIDAK regen index.json untuk mutasi tanggal — /villas & /booking
  // membaca tanggal via /api/availability. publishAvailabilityChange per villa
  // di atas sudah mencakup revalidate.
  return { villas: propertyIds.length, dates, changedVillas, details };
}

// ─── SYNC ALL VILLAS (harus didaftarkan SEBELUM route param `/:idOrSlug`) ──────
otaApp.post('/ota/sync-all', authMiddleware, async (c) => {
  try {
    const summary = await syncAllVillasOta();
    return c.json({
      success: true,
      message: `Sinkronisasi semua villa selesai. ${summary.dates} tanggal diamankan dari ${summary.villas} villa.`,
      ...summary,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});
// ─── 3. SYNC ICAL FROM ALL OTA CHANNELS FOR THIS VILLA ───────────────────────
otaApp.post('/:idOrSlug/ota/sync', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const channels = await db
      .select()
      .from(propertyOtaChannels)
      .where(and(eq(propertyOtaChannels.propertyId, prop.id), eq(propertyOtaChannels.syncEnabled, true)));

    if (channels.length === 0) {
      return c.json({
        success: false,
        message: 'Belum ada saluran OTA aktif yang memiliki link iCal untuk villa ini',
      }, 400);
    }

    const { results, conflicts: detectedConflicts, totalImportedDates, changed, skippedLocked } =
      await syncVillaOtaChannels(prop.id);

    if (skippedLocked) {
      return c.json({
        success: false,
        message: 'Sync sedang berjalan untuk villa ini (auto-sync). Coba lagi beberapa saat.',
      }, 409);
    }

    // Jalur tanggal P1: availability + calendar + revalidate.
    // Endpoint manual (admin menekan tombol sync) → publish selalu revalidate.
    if (changed) {
      await JsonGeneratorService.publishAvailabilityChange(prop.id);
    }

    return c.json({
      success: true,
      message: changed
        ? `Sinkronisasi selesai. ${totalImportedDates} tanggal berhasil diamankan.`
        : 'Sinkronisasi selesai. Tidak ada perubahan dari feed OTA.',
      results,
      conflicts: detectedConflicts,
      changed,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4. DEVELOPER SANDBOX API TESTING ENDPOINT ────────────────────────────────
otaApp.post('/:idOrSlug/ota/test-api', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const body = await c.req.json();
    const { apiKey, clientId, webhookUrl, platform = 'Airbnb Direct API' } = body;

    // Simulasi handshake developer sandbox
    const simulatedResponse = {
      status: 'sandbox_connected',
      timestamp: new Date().toISOString(),
      platform,
      client_id: clientId || 'DEV-SANDBOX-CLIENT-01',
      property_mapped: {
        id: prop.id,
        name: prop.name,
        slug: prop.slug,
      },
      capabilities: [
        'two_way_instant_inventory',
        'rate_distribution',
        'real_time_reservation_push',
      ],
      developer_notes:
        'Koneksi API Sandbox Developer berhasil disimulasikan. Mode ini siap dihubungkan saat akun developer resmi/Channex API siap diaktifkan.',
    };

    return c.json({
      success: true,
      message: 'Simulasi koneksi API Developer Sandbox berhasil!',
      data: simulatedResponse,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});
