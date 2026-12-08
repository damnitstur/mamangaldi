/**
 * sendConfirmationEmail — auto-send confirmation email after reservation approval.
 *
 * Mirrors WorkspaceEmailSection's 'confirmation' mode but is callable
 * programmatically (no dialog interaction required).
 *
 * Renders ReservationConfirmationEmail → HTML string → POST send-email.
 * Attaches .ics calendar invite (same as manual dialog).
 *
 * Silently no-ops (logs warning) if:
 *   - customer_email is missing
 *   - email was already sent (email_flags.confirmation_sent_at is set)
 */

import { renderToStaticMarkup } from 'react-dom/server';
import { createElement }        from 'react';
import { reservationApiClient, WorkspaceData } from '@/api/ReservationApiClient';
import { ReservationConfirmationEmail }         from '@/components/Email/ReservationConfirmationEmail';
import { buildReservationCalendarEvents }       from '@/lib/buildReservationCalendarEvents';
import { generateReservationIcs, icsToBase64 } from '@/lib/reservationCalendarIcs';

export async function sendConfirmationEmail(workspace: WorkspaceData): Promise<void> {
  const res = workspace.reservation;
  const inv = workspace.invoice;

  // Guard: no email address → skip silently
  if (!res.customer_email) {
    console.warn('[sendConfirmationEmail] No customer_email — skipping auto-confirmation');
    return;
  }

  // Guard: already sent → skip silently (idempotent)
  if (workspace.email_flags?.confirmation_sent_at) {
    console.info('[sendConfirmationEmail] Confirmation already sent — skipping');
    return;
  }

  const villaName   = res.property?.name || 'Villa';
  const bookingCode = res.booking_code;

  // Render email HTML (same as WorkspaceEmailSection confirmation mode)
  const htmlContent = renderToStaticMarkup(
    createElement(ReservationConfirmationEmail, {
      reservation: {
        booking_code:  bookingCode,
        guest_name:    res.guest_name,
        guest_count:   res.guest_count,
        checkin_date:  res.checkin_date as string,
        checkout_date: res.checkout_date as string,
        property_name: villaName,
      },
      payment: {
        total_amount:     inv?.grand_total_due ?? res.total_amount ?? 0,
        paid_amount:      inv?.paid_amount ?? 0,
        remaining_amount: inv?.due_amount ?? 0,
        due_date:         inv?.due_date ?? undefined,
      },
    })
  );

  // Build ICS calendar attachment
  const icsData    = buildReservationCalendarEvents(workspace);
  const icsContent = generateReservationIcs(icsData);
  const icsBase64  = icsToBase64(icsContent);

  await reservationApiClient.sendReservationEmail(res.id, {
    email:        res.customer_email,
    subject:      `Konfirmasi Reservasi — ${bookingCode}`,
    html_content: htmlContent,
    email_type:   'confirmation',
    attachments: [
      {
        base64:   icsBase64,
        filename: `reservasi-${bookingCode}.ics`,
        mime:     'text/calendar',
      },
    ],
  });
}
