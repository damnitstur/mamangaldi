/**
 * ONE-TIME reconciliation (bukan cron): DB vs availability/{slug}.json vs calendar.json.
 *
 * Pemakaian: bun src/scripts/reconcile-availability.ts [--fix]
 *   tanpa --fix : hanya lapor perbedaan
 *   dengan --fix: publish ulang villa yang berbeda (jalur tanggal P1)
 */
import { db } from '../db';
import { properties, propertyUnavailableDates } from '../db/schema';
import { eq } from 'drizzle-orm';
import { storage } from '../services/storage';
import { JsonGeneratorService } from '../services/json-generator';

const FIX = process.argv.includes('--fix');

function setDiff(a: Set<string>, b: Set<string>): string[] {
  return [...a].filter((x) => !b.has(x)).sort();
}

async function main() {
  const villas = await db.select().from(properties).where(eq(properties.status, 'published'));
  const calRaw = await storage.get('json/calendar.json');
  const calJson = calRaw ? JSON.parse(calRaw) : { data: [] };
  const calBySlug = new Map<string, any>((calJson.data || []).map((v: any) => [v.slug, v]));

  let allOk = true;
  for (const prop of villas) {
    const rows = await db
      .select()
      .from(propertyUnavailableDates)
      .where(eq(propertyUnavailableDates.propertyId, prop.id));
    const dbBooked = new Set(rows.filter((r) => r.reason !== 'maintenance').map((r) => r.date));
    const dbMaint = new Set(rows.filter((r) => r.reason === 'maintenance').map((r) => r.date));

    const avRaw = await storage.get(`json/availability/${prop.slug}.json`);
    const av = avRaw ? JSON.parse(avRaw) : null;
    const fileBooked = new Set<string>(av?.booked_dates || []);
    const fileMaint = new Set<string>(av?.maintenance_dates || []);

    const calEntry = calBySlug.get(prop.slug);
    const calDates: any[] = calEntry?.dates || [];
    // Window apel-vs-apel: calendar.json hanya mencakup 180 hari [first..last].
    const winStart = calDates.length > 0 ? calDates[0].date : '0000-00-00';
    const winEnd = calDates.length > 0 ? calDates[calDates.length - 1].date : '9999-99-99';
    const inWin = (s: Set<string>) => new Set([...s].filter((d) => d >= winStart && d <= winEnd));
    const calBooked = new Set<string>(
      calDates.filter((d: any) => d.is_booked).map((d: any) => d.date)
    );
    const calMaint = new Set<string>(
      calDates.filter((d: any) => d.is_maintenance).map((d: any) => d.date)
    );

    const diffs: string[] = [];
    const b1 = setDiff(dbBooked, fileBooked);
    const b2 = setDiff(fileBooked, dbBooked);
    if (b1.length > 0) diffs.push(`DB-only vs availability: ${b1.slice(0, 5).join(',')}${b1.length > 5 ? `…(+${b1.length - 5})` : ''}`);
    if (b2.length > 0) diffs.push(`availability-only vs DB (ghost): ${b2.slice(0, 5).join(',')}${b2.length > 5 ? `…(+${b2.length - 5})` : ''}`);
    const m1 = setDiff(dbMaint, fileMaint);
    const m2 = setDiff(fileMaint, dbMaint);
    if (m1.length > 0 || m2.length > 0) diffs.push(`maintenance mismatch DB[${m1.length}] file[${m2.length}]`);
    // calendar.json: bandingkan dalam window 180-harinya (di luar itu by design tak dicakup).
    const dbBookedWin = inWin(dbBooked);
    const dbMaintWin = inWin(dbMaint);
    const c1 = setDiff(dbBookedWin, calBooked);
    const c2 = setDiff(calBooked, dbBookedWin);
    if (c1.length > 0 || c2.length > 0) {
      diffs.push(`calendar.json mismatch DB-miss[${c1.length}] ghost[${c2.length}]`);
    }
    const cm1 = setDiff(dbMaintWin, calMaint);
    const cm2 = setDiff(calMaint, dbMaintWin);
    if (cm1.length > 0 || cm2.length > 0) {
      diffs.push(`calendar.json maintenance mismatch DB-miss[${cm1.length}] ghost[${cm2.length}]`);
    }

    if (diffs.length === 0) {
      console.log(`✅ ${prop.slug}: identik (booked=${dbBooked.size}, maint=${dbMaint.size})`);
    } else {
      allOk = false;
      console.log(`❌ ${prop.slug}:`);
      for (const d of diffs) console.log(`   - ${d}`);
      if (FIX) {
        console.log(`   → publish ulang ${prop.slug}...`);
        await JsonGeneratorService.publishAvailabilityChange(prop.id);
      }
    }
  }
  console.log(allOk ? '\nSEMUA IDENTIK' : FIX ? '\nSELESAI (di-fix)' : '\nADA PERBEDAAN — jalankan dengan --fix untuk heal');
  process.exit(allOk ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
