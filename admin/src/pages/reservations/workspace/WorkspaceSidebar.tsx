/**
 * WorkspaceSidebar
 *
 * Sticky right column: financial summary + reservation-level actions.
 * Billing actions (invoice/payment) are handled per-billing in WorkspaceBillingsCard.
 *
 * Email button lifecycle:
 *   1. Not paid + no confirmation sent → "Kirim Email Konfirmasi" (active)
 *   2. Not paid + confirmation sent    → "Konfirmasi Terkirim ✓" (disabled)
 *   3. Paid + no receipt sent          → "Kirim Bukti Pembayaran" (active)
 *   4. Paid + receipt sent             → "Bukti Terkirim ✓" (disabled)
 */

import { WorkspaceInvoice } from '@/api/ReservationApiClient';
import { Reservation } from '@/types/booking';
import { Landmark, CheckCircle, Ban, FilePlus, XCircle, Eye, Send, MailCheck, ArrowRightLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  formatCurrency,
  getLifecycleVariant, getPaymentStatusVariant,
} from './WorkspaceUtils';

interface WorkspaceSidebarProps {
  reservation: Reservation;
  invoice: WorkspaceInvoice | null;
  available_actions: string[];
  email_flags: {
    confirmation_sent_at: string | null;
    receipt_sent_at: string | null;
  };
  t: any;
  onAction: (action: string) => void;
}

export function WorkspaceSidebar({
  reservation,
  invoice,
  available_actions,
  email_flags,
  t,
  onAction,
}: WorkspaceSidebarProps) {
  // ── Email button lifecycle (strict ordering) ─────────────────────────────
  //
  // RULE: Confirmation email MUST always go first.
  //   Step 1 — Kirim Email Konfirmasi  (if not yet sent)
  //   Step 2 — Kirim Bukti Pembayaran  (only after: confirmation sent + fully paid)
  //   Done   — disabled states per step
  //
  // Previously: isFullyPaid → jump straight to receipt. BUG.
  // Now: confirmationSent gates everything.
  const isFullyPaid      = invoice?.is_paid === true;
  const confirmationSent = !!email_flags?.confirmation_sent_at;
  const receiptSent      = !!email_flags?.receipt_sent_at;

  let emailButtonLabel: string;
  let emailButtonDisabled: boolean;
  let emailButtonIcon: React.ReactNode;

  if (!confirmationSent) {
    // Step 1: confirmation has not been sent yet — always show this first,
    // even if the customer has already paid in full.
    emailButtonLabel    = t.email.sendEmailAction;   // "Kirim Email Konfirmasi"
    emailButtonDisabled = false;
    emailButtonIcon     = <Send className="w-4 h-4 mr-2" />;
  } else if (isFullyPaid && !receiptSent) {
    // Step 2: confirmation done, payment complete → offer receipt
    emailButtonLabel    = 'Kirim Bukti Pembayaran';
    emailButtonDisabled = false;
    emailButtonIcon     = <Send className="w-4 h-4 mr-2" />;
  } else if (isFullyPaid && receiptSent) {
    // All done
    emailButtonLabel    = 'Bukti Terkirim ✓';
    emailButtonDisabled = true;
    emailButtonIcon     = <MailCheck className="w-4 h-4 mr-2 text-green-600" />;
  } else {
    // Confirmation sent, not yet fully paid
    emailButtonLabel    = 'Konfirmasi Terkirim ✓';
    emailButtonDisabled = true;
    emailButtonIcon     = <MailCheck className="w-4 h-4 mr-2 text-green-600" />;
  }

  return (
    <div className="space-y-6">
      <div className="sticky top-6 space-y-6">

        {/* ── Financial Summary ── */}
        <Card>
          <CardHeader className="pb-4 border-b">
            <div className="flex items-center gap-2">
              <Landmark className="w-5 h-5 text-muted-foreground" />
              <CardTitle className="text-lg">{t.sections.financialSummary}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">

            {/* Totals */}
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">{t.summary.invoiceTotal}</span>
                <span className="font-medium">{formatCurrency(invoice?.invoice_total ?? reservation.total_amount)}</span>
              </div>
              {invoice && invoice.deposit_total > 0 && (
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">{t.summary.deposit}</span>
                  <span className="font-medium">{formatCurrency(invoice.deposit_total)}</span>
                </div>
              )}
              <div className="pt-3 border-t">
                <div className="flex justify-between items-center">
                  <span className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">{t.summary.grandTotal}</span>
                  <span className="text-xl font-bold">{formatCurrency(invoice?.grand_total_due ?? reservation.total_amount)}</span>
                </div>
              </div>
            </div>

            {/* Paid / Outstanding */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">{t.summary.totalPaid}</p>
                <p className="font-semibold">{formatCurrency(invoice?.paid_amount ?? (reservation as any).paid_amount ?? 0)}</p>
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">{t.summary.outstanding}</p>
                <p className="font-semibold">{formatCurrency(invoice?.due_amount ?? 0)}</p>
              </div>
            </div>

            <Separator />

            {/* Lifecycle badges */}
            <div className="space-y-3">
              <p className="text-sm font-medium">{t.summary.lifecycle}</p>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">{t.summary.invoice}</span>
                  <Badge variant={getLifecycleVariant(invoice?.lifecycle_status)}>
                    {(invoice?.lifecycle_status || 'N/A').toUpperCase()}
                  </Badge>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">{t.summary.payment}</span>
                  <Badge variant={getPaymentStatusVariant(invoice?.payment_status)}>
                    {(invoice?.payment_status || 'UNPAID').toUpperCase()}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Reservation-level actions */}
            <div className="pt-4 space-y-2">
              <p className="text-sm font-medium mb-3">{t.summary.actions}</p>

              {available_actions.includes('approve') && (
                <Button variant="outline" className="w-full justify-start" onClick={() => onAction('approve')}>
                  <CheckCircle className="w-4 h-4 mr-2" /> {t.actions.approveReservation}
                </Button>
              )}
              {available_actions.includes('cancel') && (
                <Button variant="outline" className="w-full justify-start" onClick={() => onAction('cancel')}>
                  <Ban className="w-4 h-4 mr-2" /> {t.actions.cancelReservation}
                </Button>
              )}
              {available_actions.includes('issue_invoice') && (
                <Button variant="outline" className="w-full justify-start" onClick={() => onAction('issue_invoice')}>
                  <FilePlus className="w-4 h-4 mr-2" /> {t.actions.issueInvoice}
                </Button>
              )}
              {available_actions.includes('void_invoice') && (
                <Button variant="outline" className="w-full justify-start" onClick={() => onAction('void_invoice')}>
                  <XCircle className="w-4 h-4 mr-2" /> {t.actions.voidInvoice}
                </Button>
              )}
              {available_actions.includes('preview_invoice') && (
                <Button variant="outline" className="w-full justify-start" onClick={() => onAction('preview_invoice')}>
                  <Eye className="w-4 h-4 mr-2" /> {t.actions.previewInvoice}
                </Button>
              )}

              {available_actions.includes('change_property') && (
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => onAction('change_property')}
                >
                  <ArrowRightLeft className="w-4 h-4 mr-2" /> Pindah Villa
                </Button>
              )}

              <Separator className="my-2" />

              {/* Lifecycle-aware email button */}
              <Button
                variant={emailButtonDisabled ? 'ghost' : 'outline'}
                className={`w-full justify-start ${emailButtonDisabled ? 'text-green-700 hover:text-green-700' : ''}`}
                onClick={() => onAction('send_email')}
                disabled={emailButtonDisabled}
              >
                {emailButtonIcon} {emailButtonLabel}
              </Button>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
