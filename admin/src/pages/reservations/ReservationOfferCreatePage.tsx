import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { ReservationOfferApiClient, ReservationOfferFormData, OfferPaymentMode } from '@/api/ReservationOfferApiClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Loader2, User, Building2, DollarSign, CreditCard, Calendar, StickyNote } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

interface Property { id: number; name: string; }

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  withCredentials: true,
});
api.interceptors.request.use((c) => {
  const t = localStorage.getItem('auth_token');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

const EMPTY: ReservationOfferFormData = {
  property_id: 0,
  guest_name: '',
  guest_email: '',
  guest_phone: '',
  guest_whatsapp: '',
  checkin_date: '',
  checkout_date: '',
  guest_count: 2,
  fixed_total_price: 0,
  initial_payment_amount: 0,
  dp_target_amount: null,
  dp_due_date: null,
  settlement_due_date: null,
  payment_method_mode: 'both',
  notes: '',
};

export default function ReservationOfferCreatePage() {
  const navigate = useNavigate();
  const [form, setForm]         = useState<ReservationOfferFormData>(EMPTY);
  const [properties, setProps]  = useState<Property[]>([]);
  const [saving, setSaving]     = useState(false);
  const [errors, setErrors]     = useState<Record<string, string>>({});

  useEffect(() => {
    api.get('/v1/ota/properties?per_page=100').then((r) => {
      setProps(r.data?.data?.data ?? r.data?.data ?? []);
    }).catch(() => {});
  }, []);

  const set = (key: keyof ReservationOfferFormData, value: any) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => { const n = { ...e }; delete n[key]; return n; });
  };

  const nightCount = () => {
    if (!form.checkin_date || !form.checkout_date) return 0;
    const d = Math.ceil((new Date(form.checkout_date).getTime() - new Date(form.checkin_date).getTime()) / 86400000);
    return d > 0 ? d : 0;
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.property_id)         e.property_id = 'Properti wajib dipilih';
    if (!form.guest_name.trim())   e.guest_name  = 'Nama tamu wajib diisi';
    if (!form.guest_email.trim())  e.guest_email = 'Email wajib diisi';
    if (!form.checkin_date)        e.checkin_date = 'Tanggal check-in wajib';
    if (!form.checkout_date)       e.checkout_date = 'Tanggal check-out wajib';
    if (form.guest_count < 1)      e.guest_count = 'Min 1 tamu';
    if (form.fixed_total_price <= 0) e.fixed_total_price = 'Total harga wajib > 0';
    if (form.initial_payment_amount <= 0) e.initial_payment_amount = 'Pembayaran awal wajib > 0';
    if (form.initial_payment_amount > form.fixed_total_price)
      e.initial_payment_amount = 'Tidak boleh melebihi total harga';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    try {
      setSaving(true);
      const offer = await ReservationOfferApiClient.create(form);
      toast.success('Offer berhasil dibuat sebagai Draft');
      navigate(`/admin/reservation-offers/${offer.id}`);
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.errors) {
        const mapped: Record<string, string> = {};
        for (const [k, v] of Object.entries(data.errors)) {
          mapped[k] = Array.isArray(v) ? (v as string[])[0] : String(v);
        }
        setErrors(mapped);
      } else {
        toast.error(data?.message || 'Gagal membuat offer');
      }
    } finally {
      setSaving(false);
    }
  };

  const err = (k: keyof ReservationOfferFormData) =>
    errors[k] ? <p className="text-xs text-destructive mt-1">{errors[k]}</p> : null;

  return (
    <AdminLayout title="Buat Reservation Offer">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <Button variant="ghost" size="sm" className="mb-4 -ml-2" onClick={() => navigate('/admin/reservation-offers')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Kembali
          </Button>
          <h1 className="text-2xl font-bold">Buat Reservation Offer</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Admin-assisted flow — harga sudah disepakati via WA/Instagram sebelum offer dibuat.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* ── Section 1: Guest ── */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="w-4 h-4" /> Informasi Tamu
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="guest_name">Nama Tamu *</Label>
                <Input id="guest_name" value={form.guest_name}
                  onChange={(e) => set('guest_name', e.target.value)}
                  placeholder="John Doe" className="mt-1" />
                {err('guest_name')}
              </div>
              <div>
                <Label htmlFor="guest_email">Email *</Label>
                <Input id="guest_email" type="email" value={form.guest_email}
                  onChange={(e) => set('guest_email', e.target.value)}
                  placeholder="john@email.com" className="mt-1" />
                {err('guest_email')}
              </div>
              <div>
                <Label htmlFor="guest_phone">No. HP</Label>
                <Input id="guest_phone" value={form.guest_phone ?? ''}
                  onChange={(e) => set('guest_phone', e.target.value)}
                  placeholder="+6281234567890" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="guest_whatsapp">WhatsApp</Label>
                <Input id="guest_whatsapp" value={form.guest_whatsapp ?? ''}
                  onChange={(e) => set('guest_whatsapp', e.target.value)}
                  placeholder="+6281234567890" className="mt-1" />
              </div>
            </CardContent>
          </Card>

          {/* ── Section 2: Reservasi ── */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="w-4 h-4" /> Detail Reservasi
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label htmlFor="property_id">Properti *</Label>
                <Select
                  value={form.property_id ? String(form.property_id) : ''}
                  onValueChange={(v) => set('property_id', Number(v))}
                >
                  <SelectTrigger className="mt-1" id="property_id">
                    <SelectValue placeholder="Pilih properti..." />
                  </SelectTrigger>
                  <SelectContent>
                    {properties.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {err('property_id')}
              </div>
              <div>
                <Label htmlFor="checkin_date">Check-in *</Label>
                <Input id="checkin_date" type="date" value={form.checkin_date}
                  onChange={(e) => set('checkin_date', e.target.value)} className="mt-1" />
                {err('checkin_date')}
              </div>
              <div>
                <Label htmlFor="checkout_date">Check-out *</Label>
                <Input id="checkout_date" type="date" value={form.checkout_date}
                  onChange={(e) => set('checkout_date', e.target.value)} className="mt-1" />
                {err('checkout_date')}
              </div>
              <div>
                <Label htmlFor="guest_count">Jumlah Tamu *</Label>
                <Input id="guest_count" type="number" min={1} value={form.guest_count}
                  onChange={(e) => set('guest_count', Number(e.target.value))} className="mt-1" />
                {err('guest_count')}
              </div>
              {nightCount() > 0 && (
                <div className="flex items-center">
                  <div className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
                    <Calendar className="inline w-3.5 h-3.5 mr-1" />
                    {nightCount()} malam
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ── Section 3: Pricing ── */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <DollarSign className="w-4 h-4" /> Harga (Admin-Set)
              </CardTitle>
              <CardDescription className="text-xs">
                Harga sudah disepakati sebelumnya — tidak dihitung otomatis dari kalender.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="fixed_total_price">Total Harga *</Label>
                <Input id="fixed_total_price" type="number" min={0} value={form.fixed_total_price || ''}
                  onChange={(e) => set('fixed_total_price', Number(e.target.value))}
                  placeholder="3500000" className="mt-1" />
                {err('fixed_total_price')}
              </div>
            </CardContent>
          </Card>

          {/* ── Section 4: Payment Plan ── */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="w-4 h-4" /> Rencana Pembayaran
              </CardTitle>
              <CardDescription className="text-xs">
                initial_payment_amount = pembayaran pertama customer (DP, securing, atau full). Tidak harus 50%.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="initial_payment_amount">Pembayaran Pertama *</Label>
                <Input id="initial_payment_amount" type="number" min={0} value={form.initial_payment_amount || ''}
                  onChange={(e) => set('initial_payment_amount', Number(e.target.value))}
                  placeholder="1500000" className="mt-1" />
                {err('initial_payment_amount')}
                {form.fixed_total_price > 0 && form.initial_payment_amount > 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Sisa: Rp {(form.fixed_total_price - form.initial_payment_amount).toLocaleString('id-ID')}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="dp_target_amount">DP Target (opsional)</Label>
                <Input id="dp_target_amount" type="number" min={0} value={form.dp_target_amount ?? ''}
                  onChange={(e) => set('dp_target_amount', e.target.value ? Number(e.target.value) : null)}
                  placeholder="Kosongkan jika tidak ada" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="dp_due_date">Batas Waktu DP</Label>
                <Input id="dp_due_date" type="date" value={form.dp_due_date ?? ''}
                  onChange={(e) => set('dp_due_date', e.target.value || null)} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="settlement_due_date">Batas Waktu Pelunasan</Label>
                <Input id="settlement_due_date" type="date" value={form.settlement_due_date ?? ''}
                  onChange={(e) => set('settlement_due_date', e.target.value || null)} className="mt-1" />
              </div>
            </CardContent>
          </Card>

          {/* ── Section 5: Payment Method ── */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="w-4 h-4" /> Metode Pembayaran
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-3">
                {(['manual', 'midtrans', 'both'] as OfferPaymentMode[]).map((m) => (
                  <button
                    key={m} type="button"
                    onClick={() => set('payment_method_mode', m)}
                    className={`rounded-lg border-2 px-4 py-3 text-sm font-medium transition-all ${
                      form.payment_method_mode === m
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-muted hover:border-muted-foreground/30'
                    }`}
                  >
                    {m === 'manual'   && '🏦 Transfer Manual'}
                    {m === 'midtrans' && '💳 Midtrans'}
                    {m === 'both'     && '⚡ Keduanya'}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* ── Section 6: Notes ── */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <StickyNote className="w-4 h-4" /> Catatan Internal
              </CardTitle>
              <CardDescription className="text-xs">
                Tidak ditampilkan ke customer — hanya untuk referensi admin.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                id="notes"
                value={form.notes ?? ''}
                onChange={(e) => set('notes', e.target.value)}
                placeholder="Catatan dari percakapan WA, permintaan khusus, dll..."
                rows={4}
              />
            </CardContent>
          </Card>

          <Separator />

          <div className="flex gap-3 justify-end pb-8">
            <Button type="button" variant="outline" onClick={() => navigate('/admin/reservation-offers')}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Buat Offer (Draft)
            </Button>
          </div>

        </form>
      </div>
    </AdminLayout>
  );
}
