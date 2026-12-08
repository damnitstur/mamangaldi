import { db } from '../db';
import {
  properties,
  propertyGoogleCalendars,
  propertyUnavailableDates,
  bookings,
} from '../db/schema';
import { eq, and, isNotNull } from 'drizzle-orm';
import { JsonGeneratorService } from './json-generator';

const DEFAULT_GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const DEFAULT_GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';

export interface GoogleEventPayload {
  summary: string;
  description?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export class GoogleCalendarService {
  /**
   * 1. Generate Google OAuth Authorization URL
   */
  static getAuthUrl(
    propertyId: number | string,
    redirectUri: string,
    customClientId?: string
  ): string {
    const clientId = customClientId || DEFAULT_GOOGLE_CLIENT_ID;
    const scopes = [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events',
      'https://www.googleapis.com/auth/calendar.readonly',
      'https://www.googleapis.com/auth/userinfo.email',
    ].join(' ');

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: scopes,
      access_type: 'offline',
      prompt: 'consent', // Memaksa Google selalu mengembalikan refresh_token
      state: String(propertyId),
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  /**
   * 2. Exchange Authorization Code for Access & Refresh Token
   */
  static async exchangeCode(
    code: string,
    redirectUri: string,
    clientId?: string,
    clientSecret?: string
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    email?: string;
  }> {
    const cId = clientId || DEFAULT_GOOGLE_CLIENT_ID;
    const cSec = clientSecret || DEFAULT_GOOGLE_CLIENT_SECRET;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: cId,
        client_secret: cSec,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      throw new Error(`Gagal menukar kode Google: ${errText}`);
    }

    const tokenData: any = await tokenRes.json();

    // Dapatkan info email pengguna Google
    let email = '';
    try {
      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      if (userRes.ok) {
        const userData: any = await userRes.json();
        email = userData.email || '';
      }
    } catch (e) {
      console.warn('Gagal mengambil email Google userinfo:', e);
    }

    return {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      expiresIn: tokenData.expires_in || 3600,
      email,
    };
  }

  /**
   * 3. Ambil Access Token Valid (Auto-refresh jika kadaluarsa)
   */
  static async getValidToken(propertyId: number): Promise<string> {
    const conn = await db
      .select()
      .from(propertyGoogleCalendars)
      .where(eq(propertyGoogleCalendars.propertyId, propertyId))
      .then((r) => r[0]);

    if (!conn || !conn.refreshToken) {
      throw new Error('Google Calendar belum terhubung untuk villa ini');
    }

    const now = new Date();
    // Jika token masih valid (lebih dari 5 menit sebelum expired)
    if (conn.accessToken && conn.tokenExpiresAt && new Date(conn.tokenExpiresAt.getTime() - 5 * 60 * 1000) > now) {
      return conn.accessToken;
    }

    // Refresh Token
    const clientId = conn.apiClientId || DEFAULT_GOOGLE_CLIENT_ID;
    const clientSecret = conn.apiClientSecret || DEFAULT_GOOGLE_CLIENT_SECRET;

    const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: conn.refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    if (!refreshRes.ok) {
      const err = await refreshRes.text();
      throw new Error(`Gagal memperbarui token Google: ${err}`);
    }

    const refreshData: any = await refreshRes.json();
    const newExpiresAt = new Date(Date.now() + (refreshData.expires_in || 3600) * 1000);

    await db
      .update(propertyGoogleCalendars)
      .set({
        accessToken: refreshData.access_token,
        tokenExpiresAt: newExpiresAt,
        updatedAt: new Date(),
      })
      .where(eq(propertyGoogleCalendars.id, conn.id));

    return refreshData.access_token;
  }

  /**
   * Mengambil daftar seluruh kalender yang ada di akun Google pengguna
   */
  static async listUserCalendars(propertyId: number): Promise<any[]> {
    try {
      const token = await this.getValidToken(propertyId);
      const res = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data: any = await res.json();
        return (data.items || []).map((c: any) => ({
          id: c.id,
          summary: c.summary,
          description: c.description || '',
          primary: Boolean(c.primary),
          backgroundColor: c.backgroundColor || null,
        }));
      }
    } catch (e: any) {
      console.warn('listUserCalendars error:', e.message);
    }
    return [];
  }

  /**
   * Otomatis Mencari atau Membuat Kalender Khusus untuk Villa ini di Google Calendar
   */
  static async ensureDedicatedVillaCalendar(
    propertyId: number,
    accessToken: string,
    propertyName: string
  ): Promise<{ calendarId: string; calendarName: string }> {
    const targetCalendarName = `${propertyName} - Mamang Aldi`;

    try {
      // 1. Cek apakah sudah ada kalender dengan nama ini
      const listRes = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (listRes.ok) {
        const listData: any = await listRes.json();
        const existing = (listData.items || []).find(
          (cal: any) =>
            cal.summary?.trim().toLowerCase() === targetCalendarName.toLowerCase() ||
            cal.summary?.trim().toLowerCase() === propertyName.toLowerCase()
        );

        if (existing) {
          return { calendarId: existing.id, calendarName: existing.summary };
        }
      }

      // 2. Jika belum ada, buatkan kalender baru khusus untuk villa ini
      const createRes = await fetch('https://www.googleapis.com/calendar/v3/calendars', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: targetCalendarName,
          description: `Kalender ketersediaan, block, dan maintenance untuk ${propertyName} (Mamang Aldi).`,
          timeZone: 'Asia/Jakarta',
        }),
      });

      if (createRes.ok) {
        const newCal: any = await createRes.json();
        return { calendarId: newCal.id, calendarName: newCal.summary };
      }
    } catch (err: any) {
      console.warn('Gagal membuat kalender khusus, menggunakan primary:', err.message);
    }

    return { calendarId: 'primary', calendarName: 'Primary Calendar' };
  }

  /**
   * 4. PUSH MAMANG ALDI ➡️ GOOGLE CALENDAR (HANYA UNTUK BLOCK & MAINTENANCE)
   * Mengirim jadwal maintenance dan block ke Google Calendar admin
   */
  static async pushBlockEvent(
    propertyId: number,
    block: {
      type: 'maintenance' | 'booked';
      reason?: string | null;
      startDate: string;
      endDate: string;
      googleEventId?: string | null;
    }
  ): Promise<string | null> {
    try {
      const conn = await db
        .select()
        .from(propertyGoogleCalendars)
        .where(and(eq(propertyGoogleCalendars.propertyId, propertyId), eq(propertyGoogleCalendars.isActive, true)))
        .then((r) => r[0]);

      if (!conn) return null;

      const accessToken = await this.getValidToken(propertyId);
      const calendarId = encodeURIComponent(conn.calendarId || 'primary');

      const isMaint = block.type === 'maintenance';
      const summary = isMaint
        ? `[MAINTENANCE] Mamang Aldi: ${block.reason || 'Pemeliharaan'}`
        : `[BLOCK] Mamang Aldi: ${block.reason || 'Block Manual'}`;

      const description = `Status: ${isMaint ? 'MAINTENANCE' : 'BLOCK MANUAL'}\nCatatan: ${block.reason || '-'}\nOtomatis disinkronkan oleh Mamang Aldi Admin Panel.`;
      const colorId = isMaint ? '5' : '11'; // Kuning (Maintenance), Merah (Block)

      const eventBody = {
        summary,
        description,
        start: { date: block.startDate },
        end: { date: block.endDate },
        colorId,
      };

      let eventId = block.googleEventId;

      if (eventId) {
        const updateRes = await fetch(
          `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${eventId}`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(eventBody),
          }
        );
        if (updateRes.ok) return eventId;
      }

      const createRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(eventBody),
        }
      );

      if (!createRes.ok) {
        const err = await createRes.text();
        console.error('Gagal membuat event Google Calendar:', err);
        return null;
      }

      const createdEvent: any = await createRes.json();
      return createdEvent.id || null;
    } catch (err: any) {
      console.error('Error pushBlockEvent:', err.message);
      return null;
    }
  }

  /**
   * PUSH SELURUH DATA BLOCK & MAINTENANCE DARI DATABASE KE GOOGLE CALENDAR VILLA
   * Mengambil semua unavailability di database Mamang Aldi dan mengekspornya ke Google Calendar HP
   */
  static async pushExistingBlocksToGoogle(
    propertyId: number
  ): Promise<{ success: boolean; pushedCount: number; message: string }> {
    try {
      const conn = await db
        .select()
        .from(propertyGoogleCalendars)
        .where(and(eq(propertyGoogleCalendars.propertyId, propertyId), eq(propertyGoogleCalendars.isActive, true)))
        .then((r) => r[0]);

      if (!conn || !conn.refreshToken) {
        return { success: false, pushedCount: 0, message: 'Google Calendar belum terhubung' };
      }

      // Ambil seluruh unavailable dates villa ini
      const dates = await db
        .select()
        .from(propertyUnavailableDates)
        .where(eq(propertyUnavailableDates.propertyId, propertyId))
        .orderBy(propertyUnavailableDates.date);

      if (dates.length === 0) {
        return { success: true, pushedCount: 0, message: 'Tidak ada data block/maintenance di database' };
      }

      // Kelompokkan tanggal berurutan dengan reason yang sama
      interface DateRangeGroup {
        startDate: string; // YYYY-MM-DD
        endDate: string; // YYYY-MM-DD exclusive for Google Calendar
        reason: 'maintenance' | 'booked';
        notes: string;
        dbIds: number[];
        existingEventId?: string | null;
      }

      const groups: DateRangeGroup[] = [];
      let currentGroup: {
        startDate: string;
        lastDate: string;
        reason: 'maintenance' | 'booked';
        notes: string;
        dbIds: number[];
        existingEventId?: string | null;
      } | null = null;

      for (const item of dates) {
        const itemReason: 'maintenance' | 'booked' = item.reason === 'maintenance' ? 'maintenance' : 'booked';
        const itemDateStr = typeof item.date === 'string' ? item.date : (item.date as any).toISOString().split('T')[0];

        if (!currentGroup) {
          currentGroup = {
            startDate: itemDateStr,
            lastDate: itemDateStr,
            reason: itemReason,
            notes: item.notes || '',
            dbIds: [item.id],
            existingEventId: item.googleEventId || null,
          };
        } else {
          const lastDate = new Date(currentGroup.lastDate);
          const expectedNext = new Date(lastDate);
          expectedNext.setDate(expectedNext.getDate() + 1);
          const expectedNextStr = expectedNext.toISOString().split('T')[0];

          if (expectedNextStr === itemDateStr && currentGroup.reason === itemReason) {
            currentGroup.lastDate = itemDateStr;
            currentGroup.dbIds.push(item.id);
            if (item.notes && !currentGroup.notes.includes(item.notes)) {
              currentGroup.notes = currentGroup.notes ? `${currentGroup.notes}, ${item.notes}` : item.notes;
            }
          } else {
            const endD = new Date(currentGroup.lastDate);
            endD.setDate(endD.getDate() + 1);
            groups.push({
              startDate: currentGroup.startDate,
              endDate: endD.toISOString().split('T')[0],
              reason: currentGroup.reason,
              notes: currentGroup.notes,
              dbIds: currentGroup.dbIds,
              existingEventId: currentGroup.existingEventId,
            });

            currentGroup = {
              startDate: itemDateStr,
              lastDate: itemDateStr,
              reason: itemReason,
              notes: item.notes || '',
              dbIds: [item.id],
              existingEventId: item.googleEventId || null,
            };
          }
        }
      }

      if (currentGroup) {
        const endD = new Date(currentGroup.lastDate);
        endD.setDate(endD.getDate() + 1);
        groups.push({
          startDate: currentGroup.startDate,
          endDate: endD.toISOString().split('T')[0],
          reason: currentGroup.reason,
          notes: currentGroup.notes,
          dbIds: currentGroup.dbIds,
          existingEventId: currentGroup.existingEventId,
        });
      }

      let pushed = 0;
      for (const g of groups) {
        const eventId = await this.pushBlockEvent(propertyId, {
          type: g.reason,
          reason: g.notes || (g.reason === 'maintenance' ? 'Pemeliharaan' : 'Block Manual'),
          startDate: g.startDate,
          endDate: g.endDate,
          googleEventId: g.existingEventId,
        });

        if (eventId) {
          pushed++;
          // Simpan googleEventId ke semua tanggal terkait di DB
          for (const dbId of g.dbIds) {
            await db
              .update(propertyUnavailableDates)
              .set({ googleEventId: eventId })
              .where(eq(propertyUnavailableDates.id, dbId));
          }
        }
      }

      return {
        success: true,
        pushedCount: pushed,
        message: `Berhasil mengekspor ${pushed} blokir jadwal ke Google Calendar.`,
      };
    } catch (err: any) {
      console.error('pushExistingBlocksToGoogle error:', err);
      return { success: false, pushedCount: 0, message: err.message };
    }
  }

  /**
   * Otomatis Menghubungkan Google Calendar ke SELURUH VILLA sekaligus (One-Click Connect)
   */
  static async connectAllVillas(tokenResult: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    email?: string;
  }): Promise<{ totalConnected: number; results: any[] }> {
    const allVillas = await db
      .select()
      .from(properties)
      .where(eq(properties.status, 'published'));

    const expiresAt = new Date(Date.now() + (tokenResult.expiresIn || 3600) * 1000);
    const results = [];

    for (const villa of allVillas) {
      try {
        const dedicated = await this.ensureDedicatedVillaCalendar(
          villa.id,
          tokenResult.accessToken,
          villa.name
        );

        await db
          .insert(propertyGoogleCalendars)
          .values({
            propertyId: villa.id,
            googleAccountEmail: tokenResult.email || null,
            calendarId: dedicated.calendarId,
            calendarName: dedicated.calendarName,
            accessToken: tokenResult.accessToken,
            refreshToken: tokenResult.refreshToken,
            tokenExpiresAt: expiresAt,
            isActive: true,
          })
          .onConflictDoUpdate({
            target: propertyGoogleCalendars.propertyId,
            set: {
              googleAccountEmail: tokenResult.email || null,
              calendarId: dedicated.calendarId,
              calendarName: dedicated.calendarName,
              accessToken: tokenResult.accessToken,
              refreshToken: tokenResult.refreshToken,
              tokenExpiresAt: expiresAt,
              isActive: true,
              updatedAt: new Date(),
            },
          });

        // Push existing DB blocks ke kalender villa ini
        await this.pushExistingBlocksToGoogle(villa.id);

        // Sync initial dari Google
        await this.syncEventsFromGoogle(villa.id);

        // Daftarkan push webhook (best-effort; connect tetap sukses tanpanya)
        try {
          await this.registerWatch(villa.id);
        } catch (watchErr: any) {
          console.warn(`Watch Google villa ${villa.name} gagal didaftarkan:`, watchErr?.message || watchErr);
        }

        results.push({
          propertyId: villa.id,
          name: villa.name,
          calendarName: dedicated.calendarName,
          success: true,
        });
      } catch (err: any) {
        console.warn(`Gagal menghubungkan villa ${villa.name}:`, err.message);
        results.push({
          propertyId: villa.id,
          name: villa.name,
          success: false,
          error: err.message,
        });
      }
    }

    return { totalConnected: results.filter((r) => r.success).length, results };
  }

  /**
   * Push DB blocks ke Google Calendar untuk SELURUH VILLA
   */
  static async pushAllVillasBlocks(): Promise<{ totalPushed: number; details: any[] }> {
    const allConns = await db
      .select()
      .from(propertyGoogleCalendars)
      .where(eq(propertyGoogleCalendars.isActive, true));

    let totalPushed = 0;
    const details = [];

    for (const conn of allConns) {
      const res = await this.pushExistingBlocksToGoogle(conn.propertyId);
      totalPushed += res.pushedCount;
      details.push({ propertyId: conn.propertyId, ...res });
    }

    return { totalPushed, details };
  }

  /**
   * Sync Google Calendar untuk SELURUH VILLA
   *
   * CATATAN: Hanya dipakai manual (tombol admin) & sekali saat registrasi watch.
   * Sinkronisasi rutin memakai PUSH webhook Google (registerWatch/ensureWatches),
   * bukan polling interval — lihat setup di src/index.ts.
   */
  static async syncAllVillas(): Promise<{ totalImported: number; details: any[] }> {
    const allConns = await db
      .select()
      .from(propertyGoogleCalendars)
      .where(eq(propertyGoogleCalendars.isActive, true));

    let totalImported = 0;
    const details = [];

    for (const conn of allConns) {
      const res = await this.syncEventsFromGoogle(conn.propertyId);
      totalImported += res.importedCount || 0;
      details.push({ propertyId: conn.propertyId, ...res });
    }

    return { totalImported, details };
  }

  // ─── PUSH WEBHOOK (Google ➡️ Mamang Aldi, pengganti polling) ────────────────────
  // Alur: daftarkan watch channel per kalender via events.watch → Google POST ke
  // /api/v1/google-calendar/webhook setiap ada perubahan → kita pull sekali.
  // Watch kedaluwarsa ±7 hari, diperbarui otomatis oleh ensureWatches().

  static getWebhookUrl(): string {
    return (
      process.env.GOOGLE_WEBHOOK_URL ||
      'https://api.mamangaldi.com/api/v1/google-calendar/webhook'
    );
  }

  static getWebhookToken(): string {
    return process.env.GOOGLE_WEBHOOK_TOKEN || '';
  }

  /**
   * Daftarkan (atau perbarui) watch channel untuk 1 villa.
   * Idempoten: channel lama di-stop dulu bila ada.
   */
  static async registerWatch(propertyId: number): Promise<{
    success: boolean;
    channelId?: string;
    expiration?: string;
    message: string;
  }> {
    const conn = await db
      .select()
      .from(propertyGoogleCalendars)
      .where(
        and(
          eq(propertyGoogleCalendars.propertyId, propertyId),
          eq(propertyGoogleCalendars.isActive, true)
        )
      )
      .then((r) => r[0]);

    if (!conn || !conn.refreshToken) {
      return { success: false, message: 'Google Calendar belum terhubung untuk villa ini' };
    }

    // Stop channel lama (best-effort) agar tidak ada notifikasi ganda.
    if (conn.channelId && conn.resourceId) {
      try {
        const stopToken = await this.getValidToken(propertyId);
        await fetch('https://www.googleapis.com/calendar/v3/channels/stop', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stopToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ id: conn.channelId, resourceId: conn.resourceId }),
        });
      } catch {
        // abaikan — channel lama mungkin sudah kedaluwarsa
      }
    }

    const token = await this.getValidToken(propertyId);
    const calendarId = encodeURIComponent(conn.calendarId || 'primary');
    const channelId = `mamangaldi-${propertyId}-${crypto.randomUUID().slice(0, 8)}`;
    // Minta 7 hari; renewal otomatis jalan tiap 6 jam untuk yang < 3 hari.
    const expiration = String(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const body: Record<string, unknown> = {
      id: channelId,
      type: 'web_hook',
      address: this.getWebhookUrl(),
      expiration,
    };
    const hookToken = this.getWebhookToken();
    if (hookToken) body.token = hookToken;

    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/watch`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gagal mendaftarkan watch Google (villa ${propertyId}): ${errText}`);
    }

    const data: any = await res.json();
    const expiresAt = data.expiration ? new Date(Number(data.expiration)) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await db
      .update(propertyGoogleCalendars)
      .set({
        channelId: data.id || channelId,
        resourceId: data.resourceId || null,
        channelExpiration: expiresAt,
        lastSyncError: null,
        updatedAt: new Date(),
      })
      .where(eq(propertyGoogleCalendars.id, conn.id));

    console.log(`🔔 Watch Google Calendar aktif (villa ${propertyId}, channel ${data.id || channelId}, exp ${expiresAt.toISOString()})`);
    return {
      success: true,
      channelId: data.id || channelId,
      expiration: expiresAt.toISOString(),
      message: `Watch aktif sampai ${expiresAt.toISOString()}`,
    };
  }

  /**
   * Hentikan watch channel 1 villa (dipakai saat disconnect). Best-effort.
   */
  static async stopWatch(propertyId: number): Promise<void> {
    const conn = await db
      .select()
      .from(propertyGoogleCalendars)
      .where(eq(propertyGoogleCalendars.propertyId, propertyId))
      .then((r) => r[0]);

    if (conn?.channelId && conn?.resourceId) {
      try {
        const token = await this.getValidToken(propertyId);
        await fetch('https://www.googleapis.com/calendar/v3/channels/stop', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ id: conn.channelId, resourceId: conn.resourceId }),
        });
        console.log(`🔕 Watch Google Calendar dihentikan (villa ${propertyId})`);
      } catch (err: any) {
        console.warn(`Gagal stop watch villa ${propertyId}:`, err?.message || err);
      }
    }

    await db
      .update(propertyGoogleCalendars)
      .set({ channelId: null, resourceId: null, channelExpiration: null, updatedAt: new Date() })
      .where(eq(propertyGoogleCalendars.propertyId, propertyId));
  }

  /**
   * Pastikan semua villa aktif punya watch yang valid. Dipanggil saat startup
   * dan berkala (renewal). Setelah (re)registrasi, pull sekali untuk menutup gap.
   */
  static async ensureWatches(): Promise<{ checked: number; registered: number; errors: string[] }> {
    const allConns = await db
      .select()
      .from(propertyGoogleCalendars)
      .where(eq(propertyGoogleCalendars.isActive, true));

    const errors: string[] = [];
    let registered = 0;
    const renewThreshold = Date.now() + 3 * 24 * 60 * 60 * 1000;

    for (const conn of allConns) {
      if (!conn.refreshToken) continue;
      const expMs = conn.channelExpiration ? new Date(conn.channelExpiration).getTime() : 0;
      if (conn.channelId && expMs > renewThreshold) continue;

      try {
        await this.registerWatch(conn.propertyId);
        registered++;
        // Pull sekali setelah registrasi agar tidak ada perubahan yang terlewat.
        try {
          await this.syncEventsFromGoogle(conn.propertyId);
        } catch (syncErr: any) {
          console.warn(`Sync awal setelah watch villa ${conn.propertyId} gagal:`, syncErr?.message || syncErr);
        }
      } catch (err: any) {
        errors.push(`villa ${conn.propertyId}: ${err?.message || err}`);
        console.warn(`⚠️ ensureWatches villa ${conn.propertyId}:`, err?.message || err);
      }
    }

    if (registered > 0 || errors.length > 0) {
      console.log(`🔔 ensureWatches: ${registered} watch didaftarkan, ${errors.length} gagal dari ${allConns.length} koneksi`);
    }
    return { checked: allConns.length, registered, errors };
  }

  /**
   * 5. Hapus Event dari Google Calendar saat reservasi dibatalkan
   */
  static async deleteCalendarEvent(propertyId: number, googleEventId: string): Promise<boolean> {
    try {
      const conn = await db
        .select()
        .from(propertyGoogleCalendars)
        .where(eq(propertyGoogleCalendars.propertyId, propertyId))
        .then((r) => r[0]);

      if (!conn || !googleEventId) return false;

      const accessToken = await this.getValidToken(propertyId);
      const calendarId = encodeURIComponent(conn.calendarId || 'primary');

      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${googleEventId}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      return res.ok || res.status === 404; // 404 artinya sudah terhapus
    } catch (err: any) {
      console.error('Error deleteCalendarEvent:', err.message);
      return false;
    }
  }

  /**
   * 6. PULL GOOGLE CALENDAR ➡️ MAMANG ALDI
   * Menarik event-event yang dibuat manual oleh admin di HP (Google Calendar)
   * dan memblokir tanggal tersebut di Mamang Aldi & seluruh OTA
   */
  static async syncEventsFromGoogle(propertyId: number): Promise<{
    success: boolean;
    importedCount: number;
    deletedCount: number;
    message: string;
  }> {
    const conn = await db
      .select()
      .from(propertyGoogleCalendars)
      .where(and(eq(propertyGoogleCalendars.propertyId, propertyId), eq(propertyGoogleCalendars.isActive, true)))
      .then((r) => r[0]);

    if (!conn) {
      return { success: false, importedCount: 0, deletedCount: 0, message: 'Google Calendar belum aktif' };
    }

    try {
      const accessToken = await this.getValidToken(propertyId);
      const calendarId = encodeURIComponent(conn.calendarId || 'primary');

      // Ambil event dari 30 hari yang lalu sampai 1 tahun ke depan
      const timeMin = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const timeMax = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

      // Gunakan showDeleted=true agar Google API mengirimkan item yang dihapus/dibatalkan (status: cancelled)
      const url = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?singleEvents=true&showDeleted=true&timeMin=${encodeURIComponent(
        timeMin
      )}&timeMax=${encodeURIComponent(timeMax)}&maxResults=250`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!res.ok) {
        throw new Error(`Google Calendar API error: ${await res.text()}`);
      }

      const data: any = await res.json();
      const items = data.items || [];

      let importedCount = 0;
      let deletedCount = 0;

      // Filter event yang aktif (bukan cancelled)
      const activeEvents = items.filter((it: any) => it.status !== 'cancelled');
      const activeGoogleEventIds = new Set(activeEvents.map((it: any) => it.id).filter(Boolean));

      // Event yang secara eksplisit berstatus 'cancelled' dari Google
      const cancelledItems = items.filter((it: any) => it.status === 'cancelled');
      for (const cItem of cancelledItems) {
        if (cItem.id) {
          await db
            .delete(propertyUnavailableDates)
            .where(
              and(
                eq(propertyUnavailableDates.propertyId, propertyId),
                eq(propertyUnavailableDates.googleEventId, cItem.id)
              )
            );
          deletedCount++;
        }
      }

      // 1. Tangani Penghapusan: Jika event dihapus dari HP admin di Google Calendar,
      // hapus tanggal-tanggal terkait di tabel database Mamang Aldi
      const existingGoogleDates = await db
        .select()
        .from(propertyUnavailableDates)
        .where(
          and(
            eq(propertyUnavailableDates.propertyId, propertyId),
            isNotNull(propertyUnavailableDates.googleEventId)
          )
        );

      const timeMinDate = new Date(timeMin);
      const timeMaxDate = new Date(timeMax);

      for (const d of existingGoogleDates) {
        if (d.googleEventId && !activeGoogleEventIds.has(d.googleEventId)) {
          // Pastikan tanggal berada dalam rentang query agar tidak salah hapus event di luar rentang
          const dDate = new Date(d.date);
          if (dDate >= timeMinDate && dDate <= timeMaxDate) {
            await db.delete(propertyUnavailableDates).where(eq(propertyUnavailableDates.id, d.id));
            deletedCount++;
          }
        }
      }

      // 2. Tangani Pembuatan & Pembaruan Event dari Google Calendar HP
      for (const item of activeEvents) {
        const startStr = item.start?.date || item.start?.dateTime?.split('T')[0];
        let endStr = item.end?.date || item.end?.dateTime?.split('T')[0];

        if (!startStr) continue;

        // Jika event pada jam/hari yang sama (misal start 14:00 end 15:00 di hari yang sama)
        // pastikan setidaknya 1 hari tanggal tersebut diproses
        if (!endStr || endStr <= startStr) {
          const nextDay = new Date(startStr);
          nextDay.setDate(nextDay.getDate() + 1);
          endStr = nextDay.toISOString().split('T')[0];
        }

        const start = new Date(startStr);
        const end = new Date(endStr);
        const cur = new Date(start);

        const summary = (item.summary || '').trim();
        const lowerSummary = summary.toLowerCase();
        const isMaintenance =
          lowerSummary.includes('maintenance') ||
          lowerSummary.includes('pemeliharaan') ||
          lowerSummary.includes('perbaikan') ||
          lowerSummary.includes('kuras') ||
          lowerSummary.includes('renovasi') ||
          lowerSummary.includes('cat');

        const reason: 'maintenance' | 'booked' = isMaintenance ? 'maintenance' : 'booked';
        const notes = summary || (isMaintenance ? 'Maintenance' : 'Block Manual');

        while (cur < end) {
          const dateStr = cur.toISOString().split('T')[0];

          // Cek apakah tanggal ini sudah ada di DB
          const existing = await db
            .select()
            .from(propertyUnavailableDates)
            .where(
              and(
                eq(propertyUnavailableDates.propertyId, propertyId),
                eq(propertyUnavailableDates.date, dateStr)
              )
            )
            .then((r) => r[0]);

          if (!existing) {
            await db.insert(propertyUnavailableDates).values({
              propertyId,
              date: dateStr,
              reason,
              notes,
              googleEventId: item.id,
            });
            importedCount++;
          } else if (existing.googleEventId === item.id) {
            // Update jika status / judul di HP diedit
            if (existing.reason !== reason || existing.notes !== notes) {
              await db
                .update(propertyUnavailableDates)
                .set({ reason, notes })
                .where(eq(propertyUnavailableDates.id, existing.id));
              importedCount++;
            }
          }

          cur.setDate(cur.getDate() + 1);
        }
      }

      // Update waktu sync terakhir
      await db
        .update(propertyGoogleCalendars)
        .set({
          lastSyncedAt: new Date(),
          lastSyncError: null,
          updatedAt: new Date(),
        })
        .where(eq(propertyGoogleCalendars.id, conn.id));

      // Regenerate snapshot tanggal jika ada perubahan (jalur tanggal P1)
      if (importedCount > 0 || deletedCount > 0) {
        await JsonGeneratorService.publishAvailabilityChange(propertyId);
      }

      return {
        success: true,
        importedCount,
        deletedCount,
        message: `Sinkronisasi Google Calendar selesai. ${importedCount} diimpor/diperbarui, ${deletedCount} dihapus.`,
      };
    } catch (err: any) {
      await db
        .update(propertyGoogleCalendars)
        .set({
          lastSyncError: err.message,
          updatedAt: new Date(),
        })
        .where(eq(propertyGoogleCalendars.id, conn.id));

      throw err;
    }
  }

  /**
   * 7. DEVELOPER SANDBOX SIMULATION (HANYA UNTUK BLOCK & MAINTENANCE)
   */
  static async simulateAdminEvent(
    propertyId: number,
    payload: {
      action: 'create_event' | 'delete_event';
      summary: string;
      startDate: string; // YYYY-MM-DD
      endDate: string; // YYYY-MM-DD
      blockType?: 'maintenance' | 'booked';
    }
  ) {
    const { action, summary, startDate, endDate, blockType } = payload;
    const simulatedEventId = `gcal-dev-${Math.random().toString(36).substring(7)}`;

    const lowerSummary = (summary || '').toLowerCase();
    const isMaintenance =
      blockType === 'maintenance' ||
      lowerSummary.includes('maintenance') ||
      lowerSummary.includes('pemeliharaan') ||
      lowerSummary.includes('perbaikan') ||
      lowerSummary.includes('kuras');

    const reason: 'maintenance' | 'booked' = isMaintenance ? 'maintenance' : 'booked';

    if (action === 'create_event') {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const cur = new Date(start);
      let blockedDates = 0;

      while (cur < end) {
        const dateStr = cur.toISOString().split('T')[0];
        const existing = await db
          .select()
          .from(propertyUnavailableDates)
          .where(
            and(
              eq(propertyUnavailableDates.propertyId, propertyId),
              eq(propertyUnavailableDates.date, dateStr)
            )
          )
          .then((r) => r[0]);

        if (!existing) {
          await db.insert(propertyUnavailableDates).values({
            propertyId,
            date: dateStr,
            reason,
            notes: summary || (isMaintenance ? 'Maintenance' : 'Block Manual'),
            googleEventId: simulatedEventId,
          });
          blockedDates++;
        }
        cur.setDate(cur.getDate() + 1);
      }

      await JsonGeneratorService.publishAvailabilityChange(propertyId);

      return {
        success: true,
        action: 'create_event',
        simulatedEventId,
        blockedDates,
        message: `Simulasi ${isMaintenance ? 'Maintenance' : 'Block Manual'} "${summary}" berhasil dibuat. ${blockedDates} tanggal terpasang status "${reason}".`,
      };
    } else {
      // Hapus event
      await db
        .delete(propertyUnavailableDates)
        .where(
          and(
            eq(propertyUnavailableDates.propertyId, propertyId),
            eq(propertyUnavailableDates.notes, `SIMULATED_GOOGLE_SYNC: ${summary}`)
          )
        );

      await JsonGeneratorService.publishAvailabilityChange(propertyId);

      return {
        success: true,
        action: 'delete_event',
        message: `Simulasi penghapusan event "${summary}" berhasil. Tanggal ketersediaan dibuka kembali.`,
      };
    }
  }
}
