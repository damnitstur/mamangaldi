import { db } from '../db';
import { invoices, bookings, propertyUnavailableDates } from '../db/schema';
import { desc } from 'drizzle-orm';

async function run() {
  const invs = await db.select().from(invoices).orderBy(desc(invoices.id));
  console.log('--- INVOICES (' + invs.length + ') ---');
  for (const i of invs) {
    console.log(`[Invoice #${i.id}] No: ${i.invoiceNo}, Customer: ${i.customerName}, BookingCode: ${i.bookingCode}, Created: ${i.createdAt}`);
  }

  const bkgs = await db.select().from(bookings).orderBy(desc(bookings.id));
  console.log('\n--- BOOKINGS (' + bkgs.length + ') ---');
  for (const b of bkgs) {
    console.log(`[Booking #${b.id}] Code: ${b.bookingCode}, Customer: ${b.customerName}, CheckIn: ${b.checkIn}, CheckOut: ${b.checkOut}, Created: ${b.createdAt}`);
  }

  const unavail = await db.select().from(propertyUnavailableDates).orderBy(desc(propertyUnavailableDates.id)).limit(20);
  console.log('\n--- RECENT UNAVAILABLE DATES (showing latest 20 of 319) ---');
  for (const u of unavail) {
    console.log(`[Date #${u.id}] Date: ${u.date}, Reason: ${u.reason}, BookingId: ${u.bookingId}, Notes: ${u.notes}`);
  }

  process.exit(0);
}

run().catch(console.error);
