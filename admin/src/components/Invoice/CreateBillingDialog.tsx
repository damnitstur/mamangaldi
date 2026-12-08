import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { reservationApiClient, WorkspaceObligation } from '@/api/ReservationApiClient';

const formatCurrency = (val: number | undefined | null) => {
  if (val === undefined || val === null) return 'Rp 0';
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
};

interface CreateBillingDialogProps {
  reservationId: number;
  obligation: WorkspaceObligation;
  onSuccess: () => void;
  trigger?: React.ReactNode;
}

export function CreateBillingDialog({ reservationId, obligation, onSuccess, trigger }: CreateBillingDialogProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const remaining = Math.max(0, obligation.target_amount - obligation.paid_amount);
  const [formData, setFormData] = useState({
    label: `pembayaran ${obligation.label || obligation.type.replace(/_/g, ' ')}`,
    amount: remaining,
    due_date: obligation.due_date || '',
    payment_method_mode: 'both',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'amount' ? parseInt(value.replace(/\D/g, '') || '0', 10) : value,
    }));
  };

  const handleSelectChange = (value: string) => {
    setFormData((prev) => ({ ...prev, payment_method_mode: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.amount > remaining) {
      toast.error('Nominal pembayaran tidak boleh melebihi sisa kewajiban.');
      return;
    }

    try {
      setIsLoading(true);
      await reservationApiClient.createBilling(reservationId, {
        obligation_id: obligation.id,
        label: formData.label,
        amount: formData.amount,
        due_date: formData.due_date || null,
        payment_method_mode: formData.payment_method_mode,
      });

      toast.success('Rincian pembayaran berhasil dibuat.');
      setOpen(false);
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Gagal membuat Rincian pembayaran');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button size="sm" variant="outline">Buat Rincian pembayaran</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Buat Rincian pembayaran Baru</DialogTitle>
            <DialogDescription>
              Buat Rincian pembayaran untuk {obligation.label || obligation.type.replace(/_/g, ' ')}.
              Sisa yang harus ditagih: <strong className="text-foreground">{formatCurrency(remaining)}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="label" className="text-right">
                Label
              </Label>
              <Input
                id="label"
                name="label"
                value={formData.label}
                onChange={handleChange}
                className="col-span-3"
                required
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="amount" className="text-right">
                Nominal
              </Label>
              <Input
                id="amount"
                name="amount"
                type="text"
                value={formData.amount}
                onChange={handleChange}
                className="col-span-3"
                required
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="due_date" className="text-right">
                Batas Pembayaran
              </Label>
              <Input
                id="due_date"
                name="due_date"
                type="date"
                value={formData.due_date}
                onChange={handleChange}
                className="col-span-3"
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="payment_method" className="text-right">
                Metode
              </Label>
              <div className="col-span-3">
                <Select value={formData.payment_method_mode} onValueChange={handleSelectChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih metode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="both">Otomatis & Manual</SelectItem>
                    <SelectItem value="midtrans">Gateway Otomatis Saja (Midtrans)</SelectItem>
                    <SelectItem value="manual">Manual Transfer Saja</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>
              Batal
            </Button>
            <Button type="submit" disabled={isLoading || remaining <= 0}>
              {isLoading ? 'Menyimpan...' : 'Buat Rincian pembayaran'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}