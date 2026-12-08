import { useState, useEffect } from 'react';
import { reservationApiClient } from '@/api/ReservationApiClient';
import { ArrowRightLeft, Loader2, AlertTriangle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent,SelectGroup, SelectItem, SelectTrigger, SelectValue, SelectLabel
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';

interface Property {
  id: number;
  name: string;
}

interface ChangePropertyDialogProps {
  reservationId: number;
  currentPropertyId: number;
  currentPropertyName: string;
  currentTotalPrice: number;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', minimumFractionDigits: 0,
  }).format(amount);
}

export function ChangePropertyDialog({
  reservationId,
  currentPropertyId,
  currentPropertyName,
  currentTotalPrice,
  open,
  onClose,
  onSuccess,
}: ChangePropertyDialogProps) {
  const [properties, setProperties]         = useState<{ id: number; name: string }[]>([]);
  const [loadingProps, setLoadingProps]     = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [useCustomPrice, setUseCustomPrice] = useState(false);
  const [newPrice, setNewPrice]             = useState(currentTotalPrice);
  const [reason, setReason]                 = useState('');
  const [processing, setProcessing]         = useState(false);

  // Reset on open
  useEffect(() => {
    if (open) {
      setSelectedPropertyId('');
      setUseCustomPrice(false);
      setNewPrice(currentTotalPrice);
      setReason('');
    }
  }, [open, currentTotalPrice]);

  // Load properties on open
  useEffect(() => {
    if (!open) return;
    setLoadingProps(true);
    reservationApiClient.getDomainProperties()
      .then((list) => {
        // Exclude current property
        setProperties(list.filter((p) => p.id !== currentPropertyId));
      })
      .catch((err) => {
        console.error('[ChangePropertyDialog] Failed to load properties:', err);
        toast.error('Gagal memuat daftar villa');
      })
      .finally(() => setLoadingProps(false));
  }, [open, currentPropertyId]);



  const selectedProperty = properties.find(p => p.id === Number(selectedPropertyId));
  const priceChanged     = useCustomPrice && newPrice !== currentTotalPrice;

  const isValid =
    selectedPropertyId !== '' &&
    reason.trim().length > 0 &&
    (!useCustomPrice || (newPrice > 0 && !isNaN(newPrice)));

  const handleSubmit = async () => {
    if (!isValid) return;
    try {
      setProcessing(true);
      await reservationApiClient.changeProperty(reservationId, {
        new_property_id: Number(selectedPropertyId),
        ...(useCustomPrice && newPrice !== currentTotalPrice
          ? { new_total_price: newPrice }
          : {}),
        reason: reason.trim(),
      });
      toast.success(`Villa berhasil dipindahkan ke ${selectedProperty?.name}`);
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Gagal memindahkan villa');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5" />
            Pindah Villa
          </DialogTitle>
          <DialogDescription>
            Pindahkan reservasi ini ke villa lain dengan tanggal yang sama.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-lg border p-3 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Villa saat ini</span>
            <span className="font-medium">{currentPropertyName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Harga saat ini</span>
            <span className="font-medium">{formatCurrency(currentTotalPrice)}</span>
          </div>
        </div>
        <Alert variant="default" className="border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-800 dark:text-amber-200 text-sm">
            Kalender/ICS customer <strong>tidak dikirim otomatis</strong>. Kirim ulang secara manual jika customer membutuhkan update jadwal.
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new-property">Villa Tujuan <span className="text-destructive">*</span></Label>
            {loadingProps ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground h-10">
                <Loader2 className="w-4 h-4 animate-spin" />
                Memuat daftar villa...
              </div>
            ) : (
              <Select value={selectedPropertyId} onValueChange={setSelectedPropertyId} disabled={processing}>
                <SelectTrigger id="new-property" className="w-full">
                  <SelectValue placeholder="Pilih villa tujuan..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Villa Tujuan</SelectLabel>
                  {properties.length === 0 ? (
                    <SelectItem value="__none__" disabled>
                      Tidak ada villa lain tersedia
                    </SelectItem>
                  ) : (
                    properties.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}
                      </SelectItem>
                    ))
                  )}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Info className="w-3 h-3" />
              Ketersediaan tanggal diverifikasi oleh server saat submit.
            </p>
          </div>

          {/* Price override */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                id="custom-price-toggle"
                type="checkbox"
                checked={useCustomPrice}
                onChange={(e) => setUseCustomPrice(e.target.checked)}
                disabled={processing}
                className="rounded"
              />
              <Label htmlFor="custom-price-toggle" className="cursor-pointer font-normal">
                Ubah harga total
              </Label>
            </div>
            {useCustomPrice && (
              <div className="space-y-1">
                <Input
                  id="new-price"
                  type="number"
                  min={0}
                  value={newPrice}
                  onChange={(e) => setNewPrice(Number(e.target.value))}
                  disabled={processing}
                />
                {priceChanged && (
                  <p className="text-xs text-muted-foreground">
                    Perubahan: {formatCurrency(currentTotalPrice)} → {formatCurrency(newPrice)}.
                    Invoice dan kewajiban pembayaran akan diperbarui.
                  </p>
                )}
              </div>
            )}
            {!useCustomPrice && (
              <p className="text-xs text-muted-foreground">
                Harga tetap {formatCurrency(currentTotalPrice)} — tidak ada perubahan invoice.
              </p>
            )}
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="change-reason">
              Alasan Pemindahan <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="change-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Permintaan tamu, villa utama sedang maintenance..."
              rows={3}
              disabled={processing}
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground text-right">{reason.length}/500</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={processing}>
            Batal
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={processing || !isValid}
          >
            {processing
              ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Memindahkan...</>
              : <><ArrowRightLeft className="w-4 h-4 mr-2" /> Pindahkan Villa</>
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
