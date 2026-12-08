/**
 * buildReservationCalendarEvents
 *
 * Centralized business logic for mapping workspace data → IcsData.
 *
 * Architecture:
 * - This module owns the BUSINESS RULES for what goes into the ICS.
 * - reservationCalendarIcs.ts is a DUMB RENDERER — it only formats ICS strings.
 * - This separation ensures ICS business logic stays centralized even when
 *   the same events are used for Google Calendar integration, Apple Wallet,
 *   OTA sync, or reminder automation in the future.
 *
 * Rules:
 * - Fully paid → checkin + checkout only (no payment reminders)
 * - Partial/unpaid → checkin + checkout + unfulfilled obligation reminders
 * - Only obligations with a due_date are included as reminders
 * - Obligation IDs (not billing IDs) are used for stable UIDs
 */

import type { WorkspaceData, WorkspaceObligation } from '@/api/ReservationApiClient';
import type { IcsData, IcsPaymentReminder } from '@/lib/reservationCalendarIcs';

/**
 * Extract a YYYY-MM-DD date string from various date shapes.
 */
function toDateStr(d: string | Date | null | undefined): string {
  if (!d) return '';
  if (typeof d === 'string') return d.slice(0, 10);
  return d.toISOString().slice(0, 10);
}

/**
 * Map unfulfilled obligations → ICS payment reminder events.
 *
 * Only obligations that are NOT fulfilled and HAVE a due_date
 * become calendar reminders. The reminder amount is the remaining
 * balance (target - paid), not the full obligation amount.
 */
function buildPaymentReminders(obligations: WorkspaceObligation[]): IcsPaymentReminder[] {
  return obligations
    .filter(o => o.status !== 'fulfilled' && o.due_date)
    .map(o => ({
      obligationId: o.id,
      label:        o.label,
      dueDate:      o.due_date!,
      amount:       o.target_amount - o.paid_amount,
    }));
}

/**
 * Build the complete IcsData object from workspace snapshot.
 *
 * This is the ONLY place where workspace data is mapped to ICS data.
 * All consumers (WorkspaceEmailSection, future calendar integrations)
 * should call this function instead of constructing IcsData manually.
 */
export function buildReservationCalendarEvents(workspace: WorkspaceData): IcsData {
  const { reservation, invoice, obligations } = workspace;

  const isFullyPaid = invoice?.is_paid ?? false;
  const paymentReminderEvents = isFullyPaid ? [] : buildPaymentReminders(obligations);

  return {
    reservationId: reservation.id,
    villaName:     reservation.property?.name || 'Villa',
    checkinDate:   toDateStr(reservation.checkin_date),
    checkoutDate:  toDateStr(reservation.checkout_date),
    bookingCode:   reservation.booking_code,
    guestName:     reservation.guest_name,
    isFullyPaid,
    paymentReminderEvents,
  };
}
