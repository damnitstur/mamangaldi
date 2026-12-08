/**
 * Email Templates
 *
 * ReservationConfirmationEmail:
 *   When: After admin approves request (DP received)
 *   Purpose: "Booking Confirmed" email to guest
 *
 * InvoiceEmailTemplate (legacy):
 *   When: Invoice/payment related emails via EmailDrawer
 */

export { ReservationConfirmationEmail } from './ReservationConfirmationEmail';
export { InvoiceEmailTemplate } from './InvoiceEmailTemplate';
