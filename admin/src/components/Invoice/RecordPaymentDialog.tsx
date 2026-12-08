import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { PlusCircle, Loader2, Info } from 'lucide-react';
import { toast } from 'sonner';
import { WorkspaceObligation } from '@/api/ReservationApiClient';

const OBLIGATION_LABELS: Record<string, string> = {
  down_payment:     'Down Payment',
  settlement:       'Pelunasan',
  security_deposit: 'Deposito',
  penalty:          'Denda',
  additional_fee:   'Biaya Tambahan',
};

const getObligationLabel = (obl: WorkspaceObligation): string =>
  obl.label || OBLIGATION_LABELS[obl.type] || obl.type;

const formatIDR = (val: number) =>
  `Rp ${val.toLocaleString('id-ID')}`;

interface RecordPaymentDialogProps {
  invoiceId: string | number;
  billingId?: number;
  obligation: WorkspaceObligation;
  nextObligation?: WorkspaceObligation | null;
  onSuccess?: () => void;
}

export function RecordPaymentDialog({
  invoiceId,
  billingId,
  obligation,
  nextObligation,
  onSuccess,
}: RecordPaymentDialogProps) {
  const remaining = Math.max(0, obligation.target_amount - obligation.paid_amount);
  const obligationLabel = getObligationLabel(obligation);

  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [amount, setAmount] = useState<string>(String(remaining));
  const [method, setMethod] = useState('bank_transfer');
  const [payerName, setPayerName] = useState('');
  const [payerBank, setPayerBank] = useState('');
  const [notes, setNotes] = useState('');
  useEffect(() => {
    if (open) {
      setAmount(String(remaining));
      setMethod('bank_transfer');
      setPayerName('');
      setPayerBank('');
      setNotes('');
    }
  }, [open, remaining]);
  const numericAmount = Number(amount) || 0;
  const overflow = numericAmount > remaining ? numericAmount - remaining : 0;
  const nextLabel = nextObligation ? getObligationLabel(nextObligation) : null;
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!numericAmount || numericAmount < 1) {
      toast.error('Jumlah harus lebih dari 0');
      return;
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('auth_token');
      const payload: any = {
        amount: numericAmount,
        method,
        payer_name: payerName || undefined,
        payer_bank: payerBank || undefined,
        notes: notes || undefined,
      };

      if (billingId) {
        payload.billing_id = billingId;
      }

      const res = await fetch(`/api/v1/admin/invoices/${invoiceId}/record-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success('Pembayaran berhasil dicatat');
        setOpen(false);
        if (onSuccess) onSuccess();
      } else {
        toast.error(data.message || 'Gagal mencatat pembayaran');
      }
    } catch (error: any) {
      toast.error(error.message || 'Terjadi kesalahan');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
          <PlusCircle className="h-3.5 w-3.5" />
          Catat Pembayaran
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Catat Pembayaran — {obligationLabel}</DialogTitle>
        </DialogHeader>

        <div className="rounded-lg border bg-muted/50 px-4 py-3 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Target</span>
            <span className="font-medium">{formatIDR(obligation.target_amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Sudah dibayar</span>
            <span className="font-medium">{formatIDR(obligation.paid_amount)}</span>
          </div>
          <div className="flex justify-between border-t pt-1 mt-1">
            <span className="text-muted-foreground font-medium">Sisa</span>
            <span className="font-bold text-primary">{formatIDR(remaining)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">
              Jumlah (IDR) <span className="text-destructive">*</span>
            </label>
            <input
              type="number"
              required
              min="1"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 500000"
            />
            {overflow > 0 && (
              <div className="flex items-start gap-2 rounded-md bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-700">
                <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>
                  Kelebihan <strong>{formatIDR(overflow)}</strong> akan otomatis
                  dialokasikan ke{' '}
                  {nextLabel ? (
                    <strong>{nextLabel}</strong>
                  ) : (
                    'kewajiban berikutnya'
                  )}{' '}
                  oleh sistem.
                </span>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">
              Metode <span className="text-destructive">*</span>
            </label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cash">Cash</option>
              <option value="qris">QRIS</option>
              <option value="other">Lainnya</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Nama Pengirim</label>
            <input
              type="text"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
              placeholder="Opsional"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Bank Pengirim</label>
            <input
              type="text"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={payerBank}
              onChange={(e) => setPayerBank(e.target.value)}
              placeholder="e.g. BCA"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Catatan Internal</label>
            <textarea
              className="flex min-h-[70px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Opsional"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Catat Pembayaran
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}