/**
 * RefundPaymentDialog — Refund a settled payment
 *
 * Opens from WorkspacePaymentHistoryCard when admin clicks refund
 * on a settled payment row. Calls PaymentService::refund() via API.
 *
 * Guards (backend-enforced):
 *   - Payment must be 'settled'
 *   - refund_amount <= payment.amount
 *   - Invoice not void/closed
 */

import { useState } from 'react';
import { reservationApiClient, WorkspacePayment } from '@/api/ReservationApiClient';
import { Loader2, Undo2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface RefundPaymentDialogProps {
  reservationId: number;
  payment: WorkspacePayment;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

export function RefundPaymentDialog({
  reservationId,
  payment,
  open,
  onClose,
  onSuccess,
}: RefundPaymentDialogProps) {
  const maxRefundable = payment.refundable_remaining ?? payment.amount;
  const [refundAmount, setRefundAmount] = useState(maxRefundable);
  const [reason, setReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const isFullRefund = refundAmount === maxRefundable;
  const isOverAmount = refundAmount > maxRefundable;
  const isValid = refundAmount > 0 && !isOverAmount && reason.trim().length > 0;

  const handleSubmit = async () => {
    if (!isValid) return;

    try {
      setProcessing(true);
      await reservationApiClient.refundPayment(reservationId, {
        payment_id: payment.id,
        refund_amount: refundAmount,
        reason: reason.trim(),
      });

      toast.success(`Refund ${formatCurrency(refundAmount)} berhasil diproses`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Gagal memproses refund');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Undo2 className="w-5 h-5" />
            Refund Pembayaran
          </DialogTitle>
          <DialogDescription>
            Refund pembayaran yang sudah dikonfirmasi. Saldo invoice akan diperbarui otomatis.
          </DialogDescription>
        </DialogHeader>

        {/* Warning banner */}
        <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-800 dark:text-amber-200">
            <p className="font-medium">Perhatian</p>
            <p className="mt-1">Refund bersifat permanen. Status pembayaran akan berubah menjadi &quot;refunded&quot; dan tidak dapat dibatalkan.</p>
          </div>
        </div>

        {/* Payment info */}
          <div className="rounded-lg border p-3 space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Pembayaran #</span>
            <span className="font-mono">{payment.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Metode</span>
            <span className="capitalize">{payment.method?.replace(/_/g, ' ')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Jumlah Asli</span>
            <span className="font-medium">{formatCurrency(payment.amount)}</span>
          </div>
          {maxRefundable < payment.amount && (
            <div className="flex justify-between text-orange-600">
              <span>Sisa Refundable</span>
              <span className="font-medium">{formatCurrency(maxRefundable)}</span>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* Refund amount */}
          <div className="space-y-2">
            <Label htmlFor="refund-amount">Jumlah Refund</Label>
            <Input
              id="refund-amount"
              type="number"
              min={1}
              max={maxRefundable}
              value={refundAmount}
              onChange={(e) => setRefundAmount(Number(e.target.value))}
              disabled={processing}
            />
            {isOverAmount && (
              <p className="text-xs text-destructive">
                Jumlah refund tidak boleh melebihi {formatCurrency(maxRefundable)}
              </p>
            )}
            {!isFullRefund && refundAmount > 0 && !isOverAmount && (
              <p className="text-xs text-muted-foreground">
                Refund parsial: {formatCurrency(refundAmount)} dari {formatCurrency(maxRefundable)}
              </p>
            )}
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="refund-reason">Alasan Refund <span className="text-destructive">*</span></Label>
            <Textarea
              id="refund-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Pembatalan oleh tamu, Force majeure, Kesalahan sistem..."
              rows={3}
              disabled={processing}
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right">
              {reason.length}/500
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={processing}>
            Batal
          </Button>
          <Button
            variant="destructive"
            onClick={handleSubmit}
            disabled={processing || !isValid}
          >
            {processing
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Memproses...</>
              : <><Undo2 className="w-4 h-4 mr-2" /> Refund {formatCurrency(refundAmount)}</>
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
