/**
 * Reservation Calendar ICS Generator
 *
 * Architecture rules:
 * - UIDs are STABLE per event (not random). Same reservation always gets same UID.
 *   This prevents calendar apps (Gmail, Apple, Outlook) from creating duplicates.
 * - Timezone: Asia/Jakarta (WIB, UTC+7)
 * - Check-in: 14:00
 * - Check-out: 12:00
 * - Payment reminders: all-day events based on financial obligations (NOT billing entities)
 *
 * Fully paid → checkin + checkout only (no payment reminders)
 * Partial/unpaid → payment reminder events + checkin + checkout
 *
 * UID Pattern (LOCKED — do not change):
 *   checkin:  reservation-{reservationId}-checkin@villapuncak.store
 *   checkout: reservation-{reservationId}-checkout@villapuncak.store
 *   payment:  reservation-{reservationId}-obligation-{obligationId}@villapuncak.store
 */

export interface IcsPaymentReminder {
  obligationId: number;
  label: string;       // e.g. "Pelunasan DP" | "Pelunasan Reservasi"
  dueDate: string;     // 'YYYY-MM-DD'
  amount: number;
}

export interface IcsData {
  reservationId: number;
  villaName: string;
  checkinDate: string;    // 'YYYY-MM-DD'
  checkoutDate: string;   // 'YYYY-MM-DD'
  bookingCode: string;
  guestName?: string;
  isFullyPaid: boolean;
  paymentReminderEvents?: IcsPaymentReminder[];
  calendarDownloadUrl?: string; // CTA link in description
}

// ─── Helpers ─────────────────────────────────────────────────

const DOMAIN = 'villapuncak.store';
const TIMEZONE = 'Asia/Jakarta';

function escapeIcs(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

/**
 * Format date-time for timed events in local time (no UTC conversion).
 * ICS format: YYYYMMDDTHHMMSS
 */
function formatDateTime(date: string, time: string): string {
  // date = 'YYYY-MM-DD', time = 'HH:MM'
  const [year, month, day] = date.split('-');
  const [hour, minute] = time.split(':');
  return `${year}${month}${day}T${hour}${minute}00`;
}

/**
 * Format all-day date for VALUE=DATE events.
 * ICS format: YYYYMMDD
 */
function formatDate(date: string): string {
  return date.replace(/-/g, '');
}

function nowUtcStamp(): string {
  return new Date().toISOString().replace(/[-:.]/g, '').slice(0, 15) + 'Z';
}

function fmtAmount(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

// ─── Event builders ───────────────────────────────────────────

function checkinEvent(data: IcsData, dtstamp: string): string {
  const uid = `reservation-${data.reservationId}-checkin@${DOMAIN}`;
  const dtstart = formatDateTime(data.checkinDate, '14:00');
  const dtend   = formatDateTime(data.checkinDate, '15:00');
  const desc = data.calendarDownloadUrl
    ? `Kode Booking: ${data.bookingCode}\\nDownload kalender: ${data.calendarDownloadUrl}`
    : `Kode Booking: ${data.bookingCode}`;

  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;TZID=${TIMEZONE}:${dtstart}`,
    `DTEND;TZID=${TIMEZONE}:${dtend}`,
    `SUMMARY:Check-in — ${escapeIcs(data.villaName)}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
  ].join('\r\n');
}

function checkoutEvent(data: IcsData, dtstamp: string): string {
  const uid = `reservation-${data.reservationId}-checkout@${DOMAIN}`;
  const dtstart = formatDateTime(data.checkoutDate, '12:00');
  const dtend   = formatDateTime(data.checkoutDate, '13:00');
  const desc = `Kode Booking: ${data.bookingCode}`;

  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;TZID=${TIMEZONE}:${dtstart}`,
    `DTEND;TZID=${TIMEZONE}:${dtend}`,
    `SUMMARY:Check-out — ${escapeIcs(data.villaName)}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
  ].join('\r\n');
}

function paymentReminderEvent(
  data: IcsData,
  reminder: IcsPaymentReminder,
  dtstamp: string
): string {
  const uid = `reservation-${data.reservationId}-obligation-${reminder.obligationId}@${DOMAIN}`;
  const dtdate = formatDate(reminder.dueDate);
  const summary = `${escapeIcs(reminder.label)} — ${escapeIcs(data.villaName)}`;
  const desc = [
    `Kode Booking: ${data.bookingCode}`,
    `Jumlah: ${fmtAmount(reminder.amount)}`,
    `Batas Pembayaran: ${reminder.dueDate}`,
    data.calendarDownloadUrl ? `Info: ${data.calendarDownloadUrl}` : '',
  ].filter(Boolean).join('\\n');

  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;VALUE=DATE:${dtdate}`,
    `DTEND;VALUE=DATE:${dtdate}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
  ].join('\r\n');
}

// ─── VTIMEZONE block ──────────────────────────────────────────

const VTIMEZONE_WIB = [
  'BEGIN:VTIMEZONE',
  `TZID:${TIMEZONE}`,
  'BEGIN:STANDARD',
  'DTSTART:19700101T000000',
  'TZOFFSETFROM:+0700',
  'TZOFFSETTO:+0700',
  'TZNAME:WIB',
  'END:STANDARD',
  'END:VTIMEZONE',
].join('\r\n');

// ─── Main export ──────────────────────────────────────────────

/**
 * Generate a complete .ics file content string for a reservation.
 *
 * This function is a DUMB/PURE renderer.
 * Business logic for mapping workspace data → IcsData lives in
 * buildReservationCalendarEvents.ts.
 *
 * @returns ICS string — can be directly set as a Blob with type 'text/calendar'
 */
export function generateReservationIcs(data: IcsData): string {
  const dtstamp = nowUtcStamp();

  const events: string[] = [];

  // Payment reminders — only if NOT fully paid
  if (!data.isFullyPaid && data.paymentReminderEvents?.length) {
    for (const reminder of data.paymentReminderEvents) {
      events.push(paymentReminderEvent(data, reminder, dtstamp));
    }
  }

  // Always include checkin and checkout
  events.push(checkinEvent(data, dtstamp));
  events.push(checkoutEvent(data, dtstamp));

  const calendar = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//Kuy Village//ReservationCalendar//ID`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    VTIMEZONE_WIB,
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');

  return calendar;
}

/**
 * Convert ICS string to base64 for email attachment.
 */
export function icsToBase64(icsContent: string): string {
  // btoa only works with Latin1; encode to avoid Unicode issues
  const bytes = new TextEncoder().encode(icsContent);
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

/**
 * Trigger browser download of .ics file (for "Download Calendar" button).
 */
export function downloadIcsFile(icsContent: string, filename: string = 'reservasi.ics'): void {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
