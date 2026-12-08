/**
 * WorkspaceEmailSection — Lifecycle-Aware Email Dialog
 *
 * Two modes based on invoice payment state:
 *
 *   1. CONFIRMATION mode (invoice not paid):
 *      - Template: ReservationConfirmationEmail
 *      - Attachment: ICS calendar
 *      - email_type: 'confirmation'
 *
 *   2. RECEIPT mode (invoice fully paid):
 *      - Template: InvoiceEmailTemplate (paid variant)
 *      - Attachment: Invoice PDF (2 pages — reuses existing InvoicePdfDocument)
 *      - email_type: 'receipt'
 *
 * PDF generation reuses existing InvoicePdfService.generatePdfBase64
 * (same lazy-load pattern as EmailDrawer).
 */

import { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { reservationApiClient } from '@/api/ReservationApiClient';
import { ReservationConfirmationEmail } from '@/components/Email/ReservationConfirmationEmail';
import { InvoiceEmailTemplate } from '@/components/Email/InvoiceEmailTemplate';
import { buildReservationCalendarEvents } from '@/lib/buildReservationCalendarEvents';
import { generateReservationIcs, icsToBase64 } from '@/lib/reservationCalendarIcs';
import { InvoicePdfService } from '@/modules/pdf-export/InvoicePdfService';
import type { WorkspaceData } from '@/api/ReservationApiClient';
import { Send, Loader2, Paperclip, FileText, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

type EmailMode = 'confirmation' | 'receipt';

interface WorkspaceEmailSectionProps {
  workspace: WorkspaceData;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  t: any;
}

export function WorkspaceEmailSection({ workspace, open, onClose, onSuccess, t }: WorkspaceEmailSectionProps) {
  const res = workspace.reservation;
  const inv = workspace.invoice;
  const te  = t.email;

  // ── Mode determination (mirrors WorkspaceSidebar ordering) ──────────────
  // RULE: confirmation MUST always be sent first, regardless of payment status.
  //   - No confirmation yet              → confirmation mode (even if fully paid)
  //   - Confirmation sent + fully paid   → receipt mode
  //   - Confirmation sent + not fully paid → should not open (sidebar button is disabled)
  const confirmationSent = !!workspace.email_flags?.confirmation_sent_at;
  const isFullyPaid      = inv?.is_paid === true;

  const mode: EmailMode = (confirmationSent && isFullyPaid) ? 'receipt' : 'confirmation';


  const villaName   = res.property?.name || 'Villa';
  const bookingCode = res.booking_code;

  const defaultSubject = mode === 'confirmation'
    ? te.defaultSubject.replace('{booking_code}', bookingCode)
    : `Bukti Pembayaran — ${bookingCode}`;

  const [emailTo,      setEmailTo]      = useState(res.customer_email || '');
  const [emailSubject, setEmailSubject] = useState(defaultSubject);
  const [sending, setSending]           = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  // ── Render confirmation email ──
  const renderConfirmationHtml = (): string =>
    renderToStaticMarkup(
      <ReservationConfirmationEmail
        reservation={{
          booking_code:  bookingCode,
          guest_name:    res.guest_name,
          guest_count:   res.guest_count,
          checkin_date:  res.checkin_date as string,
          checkout_date: res.checkout_date as string,
          property_name: villaName,
        }}
        payment={{
          total_amount:     inv?.grand_total_due ?? res.total_amount ?? 0,
          paid_amount:      inv?.paid_amount ?? 0,
          remaining_amount: inv?.due_amount ?? 0,
          due_date:         inv?.due_date ?? undefined,
        }}
      />
    );

  // ── Render receipt/paid email ──
  const renderReceiptHtml = (): string =>
    renderToStaticMarkup(
      <InvoiceEmailTemplate
        invoice={{
          invoice_no:     inv?.invoice_no,
          villa_name:     villaName,
          checkin_date:   res.checkin_date as string,
          checkout_date:  res.checkout_date as string,
          customer_email: res.customer_email,
          guest_name:     res.guest_name,
          status:         'paid',
          total_price:    inv?.grand_total_due ?? res.total_amount ?? 0,
          paid_amount:    inv?.paid_amount ?? 0,
          due_amount:     0,
        }}
        customMessage="Terima kasih atas pembayaran Anda. Reservasi Anda telah lunas."
      />
    );

  // ── Build invoice object for PDF generation (same shape as EmailDrawer) ──
  const buildInvoiceForPdf = () => ({
    id:             inv?.id,
    invoice_no:     inv?.invoice_no,
    villa_name:     villaName,
    checkin_date:   res.checkin_date as string,
    checkout_date:  res.checkout_date as string,
    customer_email: res.customer_email,
    customer_name:  res.guest_name,
    guest_name:     res.guest_name,
    status:         'paid' as const,
    total_price:    inv?.grand_total_due ?? res.total_amount ?? 0,
    paid_amount:    inv?.paid_amount ?? 0,
    due_amount:     0,
  });

  const handleSend = async () => {
    if (!emailTo) return;
    try {
      setSending(true);

      if (mode === 'confirmation') {
        // ── Confirmation mode: email + ICS attachment ──
        const htmlContent = renderConfirmationHtml();
        const icsData     = buildReservationCalendarEvents(workspace);
        const icsContent  = generateReservationIcs(icsData);
        const icsBase64   = icsToBase64(icsContent);

        await reservationApiClient.sendReservationEmail(res.id, {
          email:        emailTo,
          subject:      emailSubject,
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
      } else {
        // ── Receipt mode: email + PDF attachment (reuses InvoicePdfService) ──
        const htmlContent   = renderReceiptHtml();
        const invoiceForPdf = buildInvoiceForPdf();

        setGeneratingPdf(true);
        let pdfBase64: string = '';
        try {
          const invId = inv?.id || invoiceForPdf?.id;
          if (invId) {
            pdfBase64 = await InvoicePdfService.getPdfBase64FromBackend(invId);
          }
        } catch (pdfErr) {
          console.error('PDF fetch failed:', pdfErr);
          toast.error('Gagal mengambil PDF invoice dari server. Email dibatalkan.');
          return;
        } finally {
          setGeneratingPdf(false);
        }

        await reservationApiClient.sendReservationEmail(res.id, {
          email:        emailTo,
          subject:      emailSubject,
          html_content: htmlContent,
          email_type:   'receipt',
          attachments: [
            {
              base64:   pdfBase64,
              filename: `invoice-${inv?.invoice_no || bookingCode}.pdf`,
              mime:     'application/pdf',
            },
          ],
        });
      }

      toast.success(
        mode === 'confirmation'
          ? te.successMessage
          : 'Email bukti pembayaran berhasil dikirim'
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || te.errorFallback);
    } finally {
      setSending(false);
      setGeneratingPdf(false);
    }
  };

  const isProcessing = sending || generatingPdf;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === 'confirmation' ? te.dialogTitle : 'Kirim Bukti Pembayaran'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'confirmation'
              ? te.dialogDescription
              : 'Kirim email bukti pembayaran lunas beserta PDF invoice ke tamu.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ws-email-to">{te.toLabel}</Label>
            <Input
              id="ws-email-to"
              type="email"
              value={emailTo}
              onChange={(e) => setEmailTo(e.target.value)}
              placeholder={te.toPlaceholder}
              disabled={isProcessing}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ws-email-subject">{te.subjectLabel}</Label>
            <Input
              id="ws-email-subject"
              value={emailSubject}
              onChange={(e) => setEmailSubject(e.target.value)}
              disabled={isProcessing}
            />
          </div>
        </div>

        {/* Attachment indicator */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2">
          <Paperclip className="w-3.5 h-3.5 shrink-0" />
          {mode === 'confirmation' ? (
            <span className="flex items-center gap-1.5">
              <CalendarDays className="w-3 h-3" />
              <strong>reservasi-{bookingCode}.ics</strong> (Undangan Kalender)
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <FileText className="w-3 h-3" />
              <strong>invoice-{inv?.invoice_no || bookingCode}.pdf</strong> (Invoice Lunas — 2 halaman)
            </span>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isProcessing}>
            {te.cancelButton}
          </Button>
          <Button onClick={handleSend} disabled={isProcessing || !emailTo}>
            {generatingPdf
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Membuat PDF...</>
              : sending
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Mengirim...</>
              : <><Send className="w-4 h-4 mr-2" /> {te.sendButton}</>
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
