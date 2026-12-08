import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CreditCard, Loader2, AlertCircle } from 'lucide-react';
import { reservationApiClient, CustomerCredit, WorkspaceBilling } from '@/api/ReservationApiClient';
import { formatCurrency } from './WorkspaceUtils';
import { toast } from 'sonner';

interface ApplyCreditDialogProps {
  reservationId: number;
  credit: CustomerCredit;
  billings: WorkspaceBilling[]; // hanya unpaid/partial billings akan ditampilkan
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ApplyCreditDialog({
  reservationId,
  credit,
  billings,
  open,
  onClose,
  onSuccess,
}: ApplyCreditDialogProps) {
  // Hanya billings yang belum lunas
  const pendingBillings = billings.filter((b) =>
    !['paid', 'cancelled', 'failed'].includes(b.status)
  );

  const [sourcePaymentId, setSourcePaymentId] = useState<string>(
    credit.payments_with_credit.length === 1
      ? String(credit.payments_with_credit[0].id)
      : ''
  );
  const [billingId, setBillingId] = useState<string>(
    pendingBillings.length === 1 ? String(pendingBillings[0].id) : ''
  );
  const [amount, setAmount] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Derived: selected credit source and billing
  const selectedSource = credit.payments_with_credit.find((p) => String(p.id) === sourcePaymentId);
  const selectedBilling = pendingBillings.find((b) => String(b.id) === billingId);

  // Auto-fill max applicable amount when source and billing are selected
  const maxApplicable = selectedSource && selectedBilling
    ? Math.min(selectedSource.credit_remaining, selectedBilling.amount)
    : 0;

  const handleApply = async () => {
    if (!sourcePaymentId || !billingId || !amount) {
      setError('Semua field wajib diisi.');
      return;
    }
    const applyAmount = parseInt(amount.replace(/\D/g, ''), 10);
    if (isNaN(applyAmount) || applyAmount <= 0) {
      setError('Jumlah tidak valid.');
      return;
    }
    if (selectedSource && applyAmount > selectedSource.credit_remaining) {
      setError(`Jumlah melebihi kredit tersedia (${formatCurrency(selectedSource.credit_remaining)}).`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await reservationApiClient.applyCreditToBilling(reservationId, {
        source_payment_id: parseInt(sourcePaymentId),
        billing_id: parseInt(billingId),
        amount: applyAmount,
      });
      toast.success(`Kredit ${formatCurrency(applyAmount)} berhasil diterapkan ke tagihan.`);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Gagal menerapkan kredit.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-amber-500" />
            Gunakan Kredit ke Tagihan
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Total available credit */}
          <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
            <span className="font-semibold">Total Kredit Tersedia:</span>{' '}
            {formatCurrency(credit.available)}
          </div>

          {/* Source credit payment */}
          <div className="space-y-1.5">
            <Label>Sumber Kredit</Label>
            <Select value={sourcePaymentId} onValueChange={setSourcePaymentId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih sumber kredit…" />
              </SelectTrigger>
              <SelectContent>
                {credit.payments_with_credit.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    Payment #{p.id} — {p.method.replace(/_/g, ' ')} —{' '}
                    Kredit: {formatCurrency(p.credit_remaining)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Target billing */}
          <div className="space-y-1.5">
            <Label>Target Tagihan</Label>
            {pendingBillings.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Tidak ada tagihan yang perlu dilunasi.
              </p>
            ) : (
              <Select value={billingId} onValueChange={setBillingId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih tagihan…" />
                </SelectTrigger>
                <SelectContent>
                  {pendingBillings.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.label} — {formatCurrency(b.amount)}{' '}
                      <span className="text-muted-foreground">({b.status})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Amount */}
          <div className="space-y-1.5">
            <Label>
              Jumlah Kredit Digunakan
              {maxApplicable > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(String(maxApplicable))}
                  className="ml-2 text-xs text-primary underline"
                >
                  Gunakan maks ({formatCurrency(maxApplicable)})
                </button>
              )}
            </Label>
            <Input
              type="number"
              min={1}
              max={selectedSource?.credit_remaining}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Rp 0"
            />
            {selectedSource && (
              <p className="text-xs text-muted-foreground">
                Kredit tersedia dari sumber ini: {formatCurrency(selectedSource.credit_remaining)}
              </p>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2 rounded-md bg-destructive/10 border border-destructive/30 p-3 text-sm text-destructive">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Batal
          </Button>
          <Button
            onClick={handleApply}
            disabled={loading || !sourcePaymentId || !billingId || !amount || pendingBillings.length === 0}
          >
            {loading ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Memproses…</>
            ) : (
              <><CreditCard className="w-4 h-4 mr-2" />Terapkan Kredit</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
