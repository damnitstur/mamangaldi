import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { Wallet, ArrowLeft, Loader2, X } from 'lucide-react';
import { propertyApiClient, Property } from '@/api/PropertyApiClient';
import { calendarApiClient } from '@/api/CalendarApiClient';
import { toast } from 'sonner';

interface DiscountEntry {
  start_date: string;
  end_date: string;
  date: string;
  discount_type: 'percentage' | 'fixed';
  discount: string;
}

interface PriceFormState {
  property_id: string;
  harga_minggu_kamis: string;
  harga_jumat: string;
  harga_sabtu: string;
  diskon: DiscountEntry[];
}

interface VillaPriceState {
  harga_minggu_kamis: number;
  harga_jumat: number;
  harga_sabtu: number;
}

interface DiscountPreviewProps {
  discount: DiscountEntry;
  villaPrice: VillaPriceState;
}

interface DiscountCalculation {
  dayType: string;
  basePrice: number;
  discountAmount: number;
  finalPrice: number;
  formattedDiscount: string;
}

const DiscountCalculationPreview: React.FC<DiscountPreviewProps> = ({ discount, villaPrice }) => {
  const calculateDiscount = (): DiscountCalculation | null => {
    try {
      const dateStr = discount.start_date || discount.date;
      if (!dateStr) return null;

      const date = new Date(dateStr);
      const dayOfWeek = date.getDay();

      let basePrice = villaPrice.harga_minggu_kamis;
      let dayType = 'Minggu-Kamis';

      if (dayOfWeek === 5) {
        basePrice = villaPrice.harga_jumat || villaPrice.harga_minggu_kamis;
        dayType = 'Jumat';
      } else if (dayOfWeek === 6) {
        basePrice = villaPrice.harga_sabtu || villaPrice.harga_minggu_kamis;
        dayType = 'Sabtu';
      }

      const discountValue = parseFloat(discount.discount) || 0;
      if (discountValue === 0 || !basePrice) return null;

      let finalPrice: number;
      let discountAmount: number;
      let formattedDiscount: string;

      if (discount.discount_type === 'percentage') {
        finalPrice = basePrice * (1 - discountValue / 100);
        discountAmount = basePrice - finalPrice;
        formattedDiscount = `${discountValue}%`;
      } else {
        finalPrice = basePrice - discountValue;
        discountAmount = discountValue;
        formattedDiscount = `Rp ${discountValue.toLocaleString('id-ID')}`;
      }

      return {
        dayType,
        basePrice,
        discountAmount,
        finalPrice,
        formattedDiscount,
      };
    } catch (error) {
      console.error('Error calculating discount:', error);
      return null;
    }
  };

  const calculation = calculateDiscount();
  if (!calculation) return null;

  return (
    <div className='space-y-2 text-sm p-3 rounded-lg border border-border bg-muted/50 text-card-foreground'>
      <div className='flex justify-between'>
        <span className='text-muted-foreground'>{calculation.dayType}:</span>
        <span className='font-semibold text-foreground'>
          Rp {calculation.basePrice.toLocaleString('id-ID')}
        </span>
      </div>
      <div className='flex justify-between text-emerald-600 dark:text-emerald-400'>
        <span>Diskon:</span>
        <span className='font-semibold'>{calculation.formattedDiscount}</span>
      </div>
      <div className='flex justify-between text-emerald-600 dark:text-emerald-400'>
        <span>Potongan:</span>
        <span className='font-semibold'>
          Rp {calculation.discountAmount.toLocaleString('id-ID')}
        </span>
      </div>
      <div className='border-t border-border pt-2 flex justify-between font-bold text-foreground'>
        <span>Harga Final:</span>
        <span>Rp {calculation.finalPrice.toLocaleString('id-ID')}</span>
      </div>
    </div>
  );
};

export default function CalendarPricePage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();

  // Lists & Loadings
  const [properties, setProperties] = useState<Property[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [priceForm, setPriceForm] = useState<PriceFormState>({
    property_id: '',
    harga_minggu_kamis: '',
    harga_jumat: '',
    harga_sabtu: '',
    diskon: [
      {
        start_date: '',
        end_date: '',
        date: '',
        discount_type: 'percentage',
        discount: '',
      },
    ],
  });

  // Keep track of active base prices for calculations
  const [villaPrice, setVillaPrice] = useState<VillaPriceState>({
    harga_minggu_kamis: 0,
    harga_jumat: 0,
    harga_sabtu: 0,
  });

  // Auth Guard
  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [user, authLoading, navigate]);

  // Load properties on mount
  useEffect(() => {
    const loadProperties = async () => {
      setLoadingProperties(true);
      try {
        const data = await propertyApiClient.getProperties();
        setProperties(data.villas || []);
      } catch (error) {
        console.error('Error loading properties:', error);
        toast.error('Gagal memuat daftar properti');
      } finally {
        setLoadingProperties(false);
      }
    };
    loadProperties();
  }, []);

  const fetchVillaPrice = async (id: string) => {
    try {
      const response = await fetch(`/api/villa-price/${id}`, {
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'same-origin',
      });

      if (response.ok) {
        const data = await response.json();
        setVillaPrice({
          harga_minggu_kamis: data.harga_minggu_kamis || 0,
          harga_jumat: data.harga_jumat || 0,
          harga_sabtu: data.harga_sabtu || 0,
        });
        setPriceForm((prev) => ({
          ...prev,
          harga_minggu_kamis: data.harga_minggu_kamis || '',
          harga_jumat: data.harga_jumat || '',
          harga_sabtu: data.harga_sabtu || '',
        }));
      }
    } catch (error) {
      console.error('Error fetching villa price:', error);
      toast.error('Gagal memuat harga dasar properti');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!priceForm.property_id) {
      toast.error('Mohon pilih properti');
      return;
    }

    const hasPriceChanges =
      priceForm.harga_minggu_kamis || priceForm.harga_jumat || priceForm.harga_sabtu;
    const hasDiscounts = priceForm.diskon && priceForm.diskon.some((d) => d.discount);

    if (!hasPriceChanges && !hasDiscounts) {
      toast.error('Mohon update setidaknya satu harga atau tambah diskon');
      return;
    }

    setSubmitting(true);
    try {
      await calendarApiClient.updatePrice({
        property_id: priceForm.property_id,
        harga_minggu_kamis: priceForm.harga_minggu_kamis
          ? parseInt(priceForm.harga_minggu_kamis, 10)
          : undefined,
        harga_jumat: priceForm.harga_jumat ? parseInt(priceForm.harga_jumat, 10) : undefined,
        harga_sabtu: priceForm.harga_sabtu ? parseInt(priceForm.harga_sabtu, 10) : undefined,
        diskon: priceForm.diskon.filter((d) => d.discount),
      });
      toast.success('Harga dasar & diskon berhasil disimpan');
      navigate('/calendar');
    } catch (error: any) {
      console.error('Error updating prices:', error);
      toast.error(error.response?.data?.message || error.message || 'Gagal menyimpan perubahan');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout
        title="Update Harga & Diskon"
        rightContent={
          <Button variant="outline" size="sm" onClick={() => navigate('/calendar')} className="gap-1">
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Button>
        }
      >
        <div className="flex justify-center py-6 px-4">
          <Card className="w-full max-w-2xl shadow-lg border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl font-bold">
                <Wallet className="h-5 w-5 text-primary" />
                Update Harga & Diskon
              </CardTitle>
              <CardDescription>
                Kelola harga dasar harian (Minggu-Kamis, Jumat, Sabtu) dan buat potongan harga listing secara terintegrasi.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingProperties ? (
                <div className="flex flex-col items-center justify-center py-10 gap-2">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground animate-pulse">Memuat daftar properti...</span>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Property Selector */}
                  <div className="grid gap-2">
                    <Label htmlFor="villa-select" className="font-semibold text-sm">Nama Properti *</Label>
                    <Select
                      value={priceForm.property_id}
                      onValueChange={(v) => {
                        setPriceForm({ ...priceForm, property_id: v });
                        fetchVillaPrice(v);
                      }}
                    >
                      <SelectTrigger className="w-full border-border bg-background">
                        <SelectValue placeholder="Pilih properti" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Daftar Properti</SelectLabel>
                          {properties.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              {p.nama_villa}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Pricing Inputs */}
                  {priceForm.property_id && (
                    <div className="grid gap-4 p-4 border border-border rounded-xl bg-muted/10">
                      <h3 className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Harga Dasar Harian</h3>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="grid gap-1.5">
                          <Label htmlFor="harga-minggu-kamis" className="text-[10px] uppercase font-bold text-muted-foreground">Min - Kam</Label>
                          <Input
                            id="harga-minggu-kamis"
                            type="number"
                            value={priceForm.harga_minggu_kamis}
                            onChange={(e) => {
                              setPriceForm({ ...priceForm, harga_minggu_kamis: e.target.value });
                              setVillaPrice((prev) => ({ ...prev, harga_minggu_kamis: Number(e.target.value) }));
                            }}
                            placeholder="0"
                            className="text-sm border-border bg-background"
                          />
                        </div>
                        <div className="grid gap-1.5">
                          <Label htmlFor="harga-jumat" className="text-[10px] uppercase font-bold text-muted-foreground">Jumat</Label>
                          <Input
                            id="harga-jumat"
                            type="number"
                            value={priceForm.harga_jumat}
                            onChange={(e) => {
                              setPriceForm({ ...priceForm, harga_jumat: e.target.value });
                              setVillaPrice((prev) => ({ ...prev, harga_jumat: Number(e.target.value) }));
                            }}
                            placeholder="0"
                            className="text-sm border-border bg-background"
                          />
                        </div>
                        <div className="grid gap-1.5">
                          <Label htmlFor="harga-sabtu" className="text-[10px] uppercase font-bold text-muted-foreground">Sabtu</Label>
                          <Input
                            id="harga-sabtu"
                            type="number"
                            value={priceForm.harga_sabtu}
                            onChange={(e) => {
                              setPriceForm({ ...priceForm, harga_sabtu: e.target.value });
                              setVillaPrice((prev) => ({ ...prev, harga_sabtu: Number(e.target.value) }));
                            }}
                            placeholder="0"
                            className="text-sm border-border bg-background"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Discounts Section */}
                  {priceForm.property_id && (
                    <div className="grid gap-4">
                      <h3 className="font-bold text-xs tracking-wider uppercase text-muted-foreground">Daftar Diskon Baru</h3>
                      
                      <div className="space-y-4">
                        {priceForm.diskon.map((discount, idx) => (
                          <div key={idx} className="space-y-3 p-4 border border-border rounded-xl bg-muted/5 relative">
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-bold text-primary uppercase tracking-wide">Diskon #{idx + 1}</span>
                              {priceForm.diskon.length > 1 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    const newDiskon = priceForm.diskon.filter((_, i) => i !== idx);
                                    setPriceForm({ ...priceForm, diskon: newDiskon });
                                  }}
                                  className="h-6 w-6 p-0 hover:bg-muted text-muted-foreground"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                            </div>

                            {/* Date Inputs */}
                            <div className="grid grid-cols-3 gap-2">
                              <div className="grid gap-1">
                                <Label className="text-[10px] text-muted-foreground uppercase font-semibold">Mulai</Label>
                                <Input
                                  type="date"
                                  value={discount.start_date}
                                  onChange={(e) => {
                                    const newDiskon = [...priceForm.diskon];
                                    newDiskon[idx].start_date = e.target.value;
                                    if (e.target.value) {
                                      newDiskon[idx].date = '';
                                    }
                                    setPriceForm({ ...priceForm, diskon: newDiskon });
                                  }}
                                  className="text-sm bg-background border-border h-9"
                                />
                              </div>
                              <div className="grid gap-1">
                                <Label className="text-[10px] text-muted-foreground uppercase font-semibold">Selesai</Label>
                                <Input
                                  type="date"
                                  value={discount.end_date}
                                  onChange={(e) => {
                                    const newDiskon = [...priceForm.diskon];
                                    newDiskon[idx].end_date = e.target.value;
                                    setPriceForm({ ...priceForm, diskon: newDiskon });
                                  }}
                                  disabled={!discount.start_date}
                                  className="text-sm bg-background border-border h-9"
                                />
                              </div>
                              <div className="grid gap-1">
                                <Label className="text-[10px] text-muted-foreground uppercase font-semibold">Tanggal Tunggal</Label>
                                <Input
                                  type="date"
                                  value={discount.date}
                                  onChange={(e) => {
                                    const newDiskon = [...priceForm.diskon];
                                    newDiskon[idx].date = e.target.value;
                                    if (e.target.value) {
                                      newDiskon[idx].start_date = '';
                                      newDiskon[idx].end_date = '';
                                    }
                                    setPriceForm({ ...priceForm, diskon: newDiskon });
                                  }}
                                  disabled={discount.start_date !== ''}
                                  className="text-sm bg-background border-border h-9"
                                />
                              </div>
                            </div>

                            {/* Type & Value */}
                            <div className="grid grid-cols-2 gap-3 pt-2">
                              <div className="grid gap-1">
                                <Label className="text-[10px] text-muted-foreground uppercase font-semibold">Tipe</Label>
                                <Select
                                  value={discount.discount_type}
                                  onValueChange={(v: 'percentage' | 'fixed') => {
                                    const newDiskon = [...priceForm.diskon];
                                    newDiskon[idx].discount_type = v;
                                    setPriceForm({ ...priceForm, diskon: newDiskon });
                                  }}
                                >
                                  <SelectTrigger className="w-full text-xs h-9 bg-background border-border">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="percentage">Persentase (%)</SelectItem>
                                    <SelectItem value="fixed">Nominal (Rp)</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="grid gap-1">
                                <Label className="text-[10px] text-muted-foreground uppercase font-semibold">Diskon</Label>
                                <Input
                                  type="number"
                                  value={discount.discount}
                                  onChange={(e) => {
                                    const newDiskon = [...priceForm.diskon];
                                    newDiskon[idx].discount = e.target.value;
                                    setPriceForm({ ...priceForm, diskon: newDiskon });
                                  }}
                                  placeholder={discount.discount_type === 'percentage' ? '10%' : 'Rp'}
                                  className="text-sm bg-background border-border h-9"
                                />
                              </div>
                            </div>

                            {/* Calculation preview */}
                            {discount.discount && (discount.start_date || discount.date) && (
                              <DiscountCalculationPreview discount={discount} villaPrice={villaPrice} />
                            )}
                          </div>
                        ))}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full border-dashed shadow-sm"
                          onClick={() => {
                            setPriceForm({
                              ...priceForm,
                              diskon: [
                                ...priceForm.diskon,
                                {
                                  start_date: '',
                                  end_date: '',
                                  date: '',
                                  discount_type: 'percentage',
                                  discount: '',
                                },
                              ],
                            });
                          }}
                        >
                          + Tambah Diskon Baru
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Submit Actions */}
                  <div className="flex justify-end gap-3 pt-4 border-t border-border">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/calendar')}
                      disabled={submitting}
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={submitting || !priceForm.property_id}
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Menyimpan...
                        </>
                      ) : (
                        'Simpan Perubahan'
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
