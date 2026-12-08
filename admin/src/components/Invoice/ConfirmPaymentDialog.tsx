/**
 * ConfirmPaymentDialog
 *
 * Admin confirms that a customer has transferred money for a specific billing.
 * Uses shadcn Dialog + Form components.
 */

import { useState } from 'react';
import { WorkspaceBilling } from '@/api/ReservationApiClient';
import { reservationApiClient } from '@/api/ReservationApiClient';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle } from 'lucide-react';

interface ConfirmPaymentDialogProps {
  reservationId: number;
  billing: WorkspaceBilling;
  onSuccess: () => void;
  onClose: () => void;
}

const fmtCurrency = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const METHODS = [
  { value: 'bank_transfer', label: 'Transfer Bank' },
  { value: 'cash',          label: 'Tunai' },
  { value: 'qris',          label: 'QRIS' },
  { value: 'other',         label: 'Lainnya' },
];

export const ConfirmPaymentDialog: React.FC<ConfirmPaymentDialogProps> = ({
  reservationId, billing, onSuccess, onClose,
}) => {
  const [amount, setAmount]       = useState(billing.amount.toString());
  const [method, setMethod]       = useState<'bank_transfer' | 'cash' | 'qris' | 'other'>('bank_transfer');
  const [payerName, setPayerName] = useState('');
  const [payerBank, setPayerBank] = useState('');
  const [notes, setNotes]         = useState('');
  const [payDate, setPayDate]     = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const amtNum = parseFloat(amount);
    if (isNaN(amtNum) || amtNum <= 0) {
      setError('Nominal harus berupa angka yang valid.');
      setLoading(false);
      return;
    }

    try {
      const res = await reservationApiClient.confirmBillingPayment(reservationId, billing.id, {
        amount:       amtNum,
        method,
        payer_name:   payerName || undefined,
        payer_bank:   payerBank || undefined,
        notes:        notes || undefined,
        payment_date: payDate,
      });

      if (res.success) {
        onSuccess();
      } else {
        setError(res.message || 'Gagal mengkonfirmasi pembayaran.');
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Terjadi kesalahan server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Konfirmasi Pembayaran</DialogTitle>
          <DialogDescription>{billing.label}</DialogDescription>
        </DialogHeader>

        {/* Billing info */}
        <div className="rounded-md bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          <span className="font-semibold">Jumlah:</span> {fmtCurrency(billing.amount)}
          {billing.due_date && (
            <span className="ml-3 text-green-700">· Batas pembayaran: {billing.due_date}</span>
          )}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount */}
          <div className="space-y-1.5">
            <Label htmlFor="pay-amount">Nominal Pembayaran *</Label>
            <Input
              id="pay-amount"
              type="number"
              value={amount}
              min={1}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          {/* Method */}
          <div className="space-y-1.5">
            <Label htmlFor="pay-method">Metode Pembayaran *</Label>
            <Select value={method} onValueChange={(v) => setMethod(v as typeof method)}>
              <SelectTrigger id="pay-method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {METHODS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Payer name */}
          <div className="space-y-1.5">
            <Label htmlFor="pay-name">Nama Pengirim</Label>
            <Input
              id="pay-name"
              type="text"
              placeholder="Nama pemilik rekening"
              value={payerName}
              onChange={(e) => setPayerName(e.target.value)}
            />
          </div>

          {/* Payer bank — only for bank transfer */}
          {method === 'bank_transfer' && (
            <div className="space-y-1.5">
              <Label htmlFor="pay-bank">Bank Pengirim</Label>
              <Input
                id="pay-bank"
                type="text"
                placeholder="e.g. BCA, Mandiri, BNI"
                value={payerBank}
                onChange={(e) => setPayerBank(e.target.value)}
              />
            </div>
          )}

          {/* Payment date */}
          <div className="space-y-1.5">
            <Label htmlFor="pay-date">Tanggal Transfer *</Label>
            <Input
              id="pay-date"
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              required
            />
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="pay-notes">Catatan</Label>
            <Textarea
              id="pay-notes"
              placeholder="Nomor referensi, catatan transfer..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Batal
            </Button>
            <Button type="submit" disabled={loading}>
              {loading
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Memproses...</>
                : <><CheckCircle className="w-4 h-4 mr-2" />Konfirmasi</>
              }
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmPaymentDialog;
