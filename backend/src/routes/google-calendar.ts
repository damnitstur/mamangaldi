import { Hono } from 'hono';
import { db } from '../db';
import { properties, propertyGoogleCalendars, propertyUnavailableDates } from '../db/schema';
import { eq } from 'drizzle-orm';
import { authMiddleware } from '../middleware/auth';
import { resolveProperty } from './villas/helpers';
import { GoogleCalendarService } from '../services/google-calendar';
import { JsonGeneratorService } from '../services/json-generator';

export const googleCalendarApp = new Hono();

// Helper URL redirect
function getRedirectUri(c?: any): string {
  return process.env.GOOGLE_REDIRECT_URI || 'https://api.mamangaldi.com/api/v1/google-calendar/callback';
}

// ─── 1. GET STATUS KONEKSI GOOGLE CALENDAR VILLA ─────────────────────────────
googleCalendarApp.get('/status/:idOrSlug', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const conn = await db
      .select()
      .from(propertyGoogleCalendars)
      .where(eq(propertyGoogleCalendars.propertyId, prop.id))
      .then((r) => r[0]);

    const redirectUri = getRedirectUri(c);
    const authUrl = GoogleCalendarService.getAuthUrl(
      prop.id,
      redirectUri,
      conn?.apiClientId || undefined
    );

    return c.json({
      success: true,
      data: {
        property_id: prop.id,
        property_name: prop.name,
        connected: Boolean(conn && conn.refreshToken),
        email: conn?.googleAccountEmail || null,
        calendar_id: conn?.calendarId || 'primary',
        calendar_name: conn?.calendarName || 'Primary Calendar',
        is_active: conn?.isActive ?? false,
        last_synced_at: conn?.lastSyncedAt || null,
        last_sync_error: conn?.lastSyncError || null,
        watch_active: Boolean(conn?.channelId && conn?.channelExpiration && new Date(conn.channelExpiration) > new Date()),
        watch_expires_at: conn?.channelExpiration ? conn.channelExpiration.toISOString() : null,
        auth_url: authUrl,
        api_client_id: conn?.apiClientId || process.env.GOOGLE_CLIENT_ID || '',
        redirect_uri: redirectUri,
        webhook_url: `${redirectUri.replace('/callback', '/webhook')}`,
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 2. SAVE DEVELOPER CLIENT ID & SECRET ─────────────────────────────────────
googleCalendarApp.put('/config/:idOrSlug', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const body = await c.req.json();
    const { apiClientId, apiClientSecret, calendarId } = body;

    await db
      .insert(propertyGoogleCalendars)
      .values({
        propertyId: prop.id,
        apiClientId: apiClientId || null,
        apiClientSecret: apiClientSecret || null,
        calendarId: calendarId || 'primary',
      })
      .onConflictDoUpdate({
        target: propertyGoogleCalendars.propertyId,
        set: {
          apiClientId: apiClientId || null,
          apiClientSecret: apiClientSecret || null,
          calendarId: calendarId || 'primary',
          updatedAt: new Date(),
        },
      });

    return c.json({
      success: true,
      message: 'Konfigurasi Google Cloud API berhasil disimpan',
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 3. GET GOOGLE OAUTH URL ──────────────────────────────────────────────────
googleCalendarApp.get('/auth-url/:idOrSlug', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const conn = await db
      .select()
      .from(propertyGoogleCalendars)
      .where(eq(propertyGoogleCalendars.propertyId, prop.id))
      .then((r) => r[0]);

    const redirectUri = getRedirectUri(c);
    const url = GoogleCalendarService.getAuthUrl(
      prop.id,
      redirectUri,
      conn?.apiClientId || undefined
    );

    return c.json({ success: true, url, redirect_uri: redirectUri });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4. GOOGLE OAUTH CALLBACK ────────────────────────────────────────────────
googleCalendarApp.get('/callback', async (c) => {
  try {
    const code = c.req.query('code');
    const propertyIdStr = c.req.query('state') || 'all';
    const error = c.req.query('error');

    const host = c.req.header('host') || '';
    const adminUrl = host.includes('localhost') || host.includes('127.0.0.1')
      ? 'http://localhost:3006'
      : 'https://admin.mamangaldi.com';

    if (error) {
      return c.redirect(`${adminUrl}/ota/google-calendar?gcal_error=${encodeURIComponent(error)}`);
    }

    if (!code) {
      return c.redirect(`${adminUrl}/ota/google-calendar?gcal_error=Invalid_OAuth_Parameters`);
    }

    const redirectUri = getRedirectUri(c);
    const tokenResult = await GoogleCalendarService.exchangeCode(code, redirectUri);

    // Otomatis hubungkan SELURUH VILLA sekaligus & push block DB ke masing-masing kalender khusus
    const connectResult = await GoogleCalendarService.connectAllVillas(tokenResult);

    return c.redirect(`${adminUrl}/ota/google-calendar?gcal_success=all&connected=${connectResult.totalConnected}`);
  } catch (err: any) {
    console.error('OAuth callback error:', err);
    return c.text(`OAuth error: ${err.message}`, 500);
  }
});

// ─── 4b. GET MASTER AUTH URL (ALL VILLAS) ────────────────────────────────────
googleCalendarApp.get('/auth-url-all', authMiddleware, async (c) => {
  try {
    const redirectUri = getRedirectUri(c);
    const url = GoogleCalendarService.getAuthUrl('all', redirectUri);
    return c.json({ success: true, url, redirect_uri: redirectUri });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4c. GET SUMMARY STATUS GOOGLE CALENDAR SEMUA VILLA ───────────────────────
googleCalendarApp.get('/summary-all', authMiddleware, async (c) => {
  try {
    const allProps = await db.select().from(properties).where(eq(properties.status, 'published'));
    const allConns = await db.select().from(propertyGoogleCalendars);
    const redirectUri = getRedirectUri(c);
    const authUrlAll = GoogleCalendarService.getAuthUrl('all', redirectUri);

    const data = await Promise.all(
      allProps.map(async (p) => {
        const conn = allConns.find((c) => c.propertyId === p.id);
        const unavailCount = await db
          .select()
          .from(propertyUnavailableDates)
          .where(eq(propertyUnavailableDates.propertyId, p.id))
          .then((r) => r.length);

        return {
          property_id: p.id,
          property_name: p.name,
          property_slug: p.slug,
          connected: Boolean(conn && conn.refreshToken),
          email: conn?.googleAccountEmail || null,
          calendar_id: conn?.calendarId || 'primary',
          calendar_name: conn?.calendarName || 'Primary Calendar',
          is_active: conn?.isActive ?? false,
          last_synced_at: conn?.lastSyncedAt || null,
          last_sync_error: conn?.lastSyncError || null,
          blocked_dates_count: unavailCount,
        };
      })
    );

    return c.json({
      success: true,
      data,
      auth_url_all: authUrlAll,
      redirect_uri: redirectUri,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4d. PUSH BLOCKS KE GOOGLE PER VILLA ──────────────────────────────────────
googleCalendarApp.post('/push-blocks/:idOrSlug', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }
    const res = await GoogleCalendarService.pushExistingBlocksToGoogle(prop.id);
    return c.json(res);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4e. PUSH BLOCKS KE GOOGLE UNTUK SEMUA VILLA ──────────────────────────────
googleCalendarApp.post('/push-all-blocks', authMiddleware, async (c) => {
  try {
    const res = await GoogleCalendarService.pushAllVillasBlocks();
    return c.json({
      success: true,
      totalPushed: res.totalPushed,
      message: `Berhasil mengekspor ${res.totalPushed} blokir jadwal ke Google Calendar seluruh villa.`,
      details: res.details,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4f. SYNC ALL VILLAS ──────────────────────────────────────────────────────
googleCalendarApp.post('/sync-all', authMiddleware, async (c) => {
  try {
    const res = await GoogleCalendarService.syncAllVillas();
    if (res.totalImported > 0) {
      await JsonGeneratorService.triggerNextjsRevalidation('all', undefined, { force: true });
    }
    return c.json({
      success: true,
      totalImported: res.totalImported,
      message: `Sinkronisasi selesai. Total ${res.totalImported} jadwal diimpor dari Google Calendar.`,
      details: res.details,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4b. GET LIST KALENDER PENGGUNA ──────────────────────────────────────────
googleCalendarApp.get('/calendars/:idOrSlug', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const list = await GoogleCalendarService.listUserCalendars(prop.id);
    return c.json({ success: true, data: list });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4c. CREATE OR LINK DEDICATED CALENDAR ON DEMAND ─────────────────────────
googleCalendarApp.post('/create-dedicated/:idOrSlug', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const token = await GoogleCalendarService.getValidToken(prop.id);
    const dedicated = await GoogleCalendarService.ensureDedicatedVillaCalendar(
      prop.id,
      token,
      prop.name
    );

    await db
      .update(propertyGoogleCalendars)
      .set({
        calendarId: dedicated.calendarId,
        calendarName: dedicated.calendarName,
        updatedAt: new Date(),
      })
      .where(eq(propertyGoogleCalendars.propertyId, prop.id));

    return c.json({
      success: true,
      data: dedicated,
      message: `Kalender khusus "${dedicated.calendarName}" berhasil dihubungkan.`,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4d. SELECT CALENDAR MANUALLY ────────────────────────────────────────────
googleCalendarApp.put('/select-calendar/:idOrSlug', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const { calendarId, calendarName } = await c.req.json();
    await db
      .update(propertyGoogleCalendars)
      .set({
        calendarId: calendarId || 'primary',
        calendarName: calendarName || 'Primary Calendar',
        updatedAt: new Date(),
      })
      .where(eq(propertyGoogleCalendars.propertyId, prop.id));

    return c.json({
      success: true,
      message: `Kalender "${calendarName}" berhasil dipilih.`,
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 5. PULL SYNC DARI GOOGLE CALENDAR MANUAL ────────────────────────────────
googleCalendarApp.post('/sync/:idOrSlug', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const result = await GoogleCalendarService.syncEventsFromGoogle(prop.id);
    if (result.importedCount > 0 || result.deletedCount > 0) {
      await JsonGeneratorService.triggerNextjsRevalidation('all', undefined, { force: true });
    }
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 6. WEBHOOK RECEIVER GOOGLE PUSH NOTIFICATIONS ───────────────────────────
// Google POST ke sini setiap ada perubahan kalender yang di-watch.
// Verifikasi via x-goog-channel-token (GOOGLE_WEBHOOK_TOKEN). Jawab 200 segera
// lalu jalankan syncEventsFromGoogle di background agar Google tidak timeout.
googleCalendarApp.post('/webhook', async (c) => {
  try {
    const channelId = c.req.header('x-goog-channel-id') || '';
    const resourceState = c.req.header('x-goog-resource-state') || '';
    const channelToken = c.req.header('x-goog-channel-token') || '';
    const messageNumber = c.req.header('x-goog-message-number') || '';

    console.log(`📩 [GCalWebhook] Incoming: state=${resourceState} channel=${channelId} msg=${messageNumber}`);

    // Notifikasi sync awal saat watch baru didaftarkan — cukup ack.
    if (resourceState === 'sync') {
      return c.text('OK', 200);
    }

    const expectedToken = GoogleCalendarService.getWebhookToken();
    if (expectedToken && channelToken !== expectedToken) {
      console.warn(`[GCalWebhook] Token tidak valid untuk channel ${channelId}`);
      return c.text('Forbidden', 403);
    }

    if (channelId) {
      const conn = await db
        .select()
        .from(propertyGoogleCalendars)
        .where(eq(propertyGoogleCalendars.channelId, channelId))
        .then((r) => r[0]);

      if (conn) {
        // Jalankan sync di background agar Google langsung menerima 200 OK (< 100ms)
        void GoogleCalendarService.syncEventsFromGoogle(conn.propertyId)
          .then((res) => {
            console.log(
              `🔔 [GCalWebhook] Sync dari push villa ${conn.propertyId} selesai (state=${resourceState}, +${res.importedCount}/-${res.deletedCount})`
            );
          })
          .catch((syncErr: any) => {
            console.warn(`[GCalWebhook] Sync villa ${conn.propertyId} gagal:`, syncErr?.message || syncErr);
          });
      } else {
        console.warn(`[GCalWebhook] Channel tidak dikenal: ${channelId} (state=${resourceState})`);
      }
    }

    return c.text('OK', 200);
  } catch (err: any) {
    console.error('Webhook error:', err);
    return c.text('Error', 500);
  }
});

// ─── 7. DISCONNECT GOOGLE CALENDAR ───────────────────────────────────────────
googleCalendarApp.post('/disconnect/:idOrSlug', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    // Hentikan push webhook Google (best-effort) sebelum memutus token.
    await GoogleCalendarService.stopWatch(prop.id).catch(() => {});

    await db
      .update(propertyGoogleCalendars)
      .set({
        accessToken: null,
        refreshToken: null,
        isActive: false,
        googleAccountEmail: null,
        updatedAt: new Date(),
      })
      .where(eq(propertyGoogleCalendars.propertyId, prop.id));

    return c.json({
      success: true,
      message: 'Koneksi Google Calendar berhasil diputus',
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 8. DEVELOPER SANDBOX SIMULATOR ──────────────────────────────────────────
googleCalendarApp.post('/simulate/:idOrSlug', authMiddleware, async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));
    if (!prop) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    const body = await c.req.json();
    const result = await GoogleCalendarService.simulateAdminEvent(prop.id, body);
    return c.json(result);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});
