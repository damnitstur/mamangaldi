import React, { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorkspaceBilling, WorkspaceData } from '@/api/ReservationApiClient';
import { reservationApiClient } from '@/api/ReservationApiClient';
import { BillingInvoiceEmail } from '@/components/Email/BillingInvoiceEmail';
import { InvoiceData } from '@/types/invoice';
import { InvoicePdfService } from '@/modules/pdf-export/InvoicePdfService';

import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, Send, Paperclip } from 'lucide-react';

interface SendBillingInvoiceDialogProps {
  reservationId: number;
  workspace: WorkspaceData;
  billing: WorkspaceBilling;
  onSuccess: () => void;
  onClose: () => void;
}

const fmtCurrency = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

export const SendBillingInvoiceDialog: React.FC<SendBillingInvoiceDialogProps> = ({
  reservationId, workspace, billing, onSuccess, onClose,
}) => {
  const { reservation, invoice, obligations, bank_account } = workspace;

  const customerEmail = reservation.customer_email || (reservation as any).guest?.email || '';
  const [cc, setCc]                 = useState('');
  const [loading, setLoading]       = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [error, setError]           = useState<string | null>(null);

  const villaName    = reservation.property?.name || (reservation as any).villa_name || 'Villa';
  const bookingCode  = reservation.booking_code;
  const toDateStr    = (d: string | Date | null | undefined): string =>
    !d ? '' : typeof d === 'string' ? d.slice(0, 10) : (d as Date).toISOString().slice(0, 10);
  const checkinDate  = toDateStr(reservation.checkin_date);
  const checkoutDate = toDateStr(reservation.checkout_date);
  const guestName    = reservation.guest_name;
  const isFullyPaid  = invoice?.is_paid ?? false;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerEmail) return;
    setLoading(true);
    setError(null);

    try {
      const emailHtml = renderToStaticMarkup(
        <BillingInvoiceEmail
          guestName={guestName}
          villaName={villaName}
          bookingCode={bookingCode}
          checkinDate={checkinDate}
          checkoutDate={checkoutDate}
          billing={{
            id:                billing.id,
            label:             billing.label,
            billingType:       billing.billing_type,
            amount:            billing.amount,
            dueDate:           billing.due_date,
            paymentMethodMode: billing.payment_method_mode as 'manual' | 'midtrans' | 'both',
            paymentUrl:        billing.payment_url,
          }}
          bankAccount={bank_account}
        />
      );

      setGeneratingPdf(true);
      const invoiceData: InvoiceData = {
        id:             invoice?.id ?? billing.id,
        invoice_no:     invoice?.invoice_no ?? billing.label,
        invoice_date:   billing.issued_at ?? new Date().toISOString().slice(0, 10),
        due_date:       billing.due_date ?? undefined,
        status:         isFullyPaid ? 'paid' : 'unpaid',
        booking_code:   bookingCode,
        guest_name:     guestName,
        villa_name:     villaName,
        checkin_date:   checkinDate,
        checkout_date:  checkoutDate,
        paid_amount:    invoice?.paid_amount ?? 0,
        due_amount:     invoice?.due_amount ?? billing.amount,
        sub_total:      billing.amount,
      };

      let pdfBase64 = '';
      try {
        const invId = invoiceData?.id;
        if (invId) {
          pdfBase64 = await InvoicePdfService.getPdfBase64FromBackend(invId);
        }
      } catch (pdfErr) {
        console.warn('Could not fetch PDF from backend for billing invoice:', pdfErr);
      }
      setGeneratingPdf(false);

      const subject = `Rincian pembayaran: ${billing.label} — ${villaName}`;
      const res = await reservationApiClient.sendBillingInvoice(reservationId, billing.id, {
        email: customerEmail,
        subject,
        html_content: `<!DOCTYPE html>${emailHtml}`,
        cc: cc || undefined,
        attachments: [
          { base64: pdfBase64, filename: `Rincian pembayaran-${bookingCode}-${billing.id}.pdf`, mime: 'application/pdf' },
        ],
      });

      if (res.success) {
        onSuccess();
      } else {
        setError(res.message || 'Gagal mengirim email.');
      }
    } catch (err: any) {
      setGeneratingPdf(false);
      setError(err?.response?.data?.message || err?.message || 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
    }
  };

  const isWorking = loading || generatingPdf;
  const btnLabel  = generatingPdf ? 'Generating PDF...' : loading ? 'Mengirim...' : 'Kirim Invoice';

  if (!customerEmail) {
    return (
      <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Kirim Invoice</DialogTitle>
          </DialogHeader>
          <Alert variant="destructive">
            <AlertDescription>Email customer tidak tersedia. Pastikan data reservasi sudah lengkap.</AlertDescription>
          </Alert>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Kirim Invoice</DialogTitle>
          <DialogDescription>PDF invoice akan dikirim ke customer</DialogDescription>
        </DialogHeader>

        <div className="rounded-md bg-muted px-4 py-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{billing.label}</span>
            <Badge variant="outline">{billing.billing_type.replace(/_/g, ' ')}</Badge>
          </div>
          <p className="text-xl font-bold text-primary">{fmtCurrency(billing.amount)}</p>
          {billing.due_date && (
            <p className="text-xs text-muted-foreground">Batas pembayaran: {billing.due_date}</p>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2">
          <Paperclip className="w-3.5 h-3.5 shrink-0" />
          <span>
            Lampiran: <strong>Rincian pembayaran-{bookingCode}-{billing.id}.pdf</strong>
          </span>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Separator />

        <form onSubmit={handleSend} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="inv-email">Kepada</Label>
            <Input
              id="inv-email"
              type="email"
              value={customerEmail}
              readOnly
              disabled
              className="bg-muted text-muted-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-cc">CC <span className="text-muted-foreground font-normal">(opsional)</span></Label>
            <Input
              id="inv-cc"
              type="text"
              value={cc}
              onChange={(e) => setCc(e.target.value)}
              placeholder="email1@co.id, email2@co.id"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isWorking}>
              Batal
            </Button>
            <Button type="submit" disabled={isWorking}>
              {isWorking
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />{btnLabel}</>
                : <><Send className="w-4 h-4 mr-2" />{btnLabel}</>
              }
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SendBillingInvoiceDialog;
