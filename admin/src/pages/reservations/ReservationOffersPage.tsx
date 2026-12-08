import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { ReservationOfferApiClient, ReservationOffer, OfferStatus } from '@/api/ReservationOfferApiClient';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Search, Eye, Send, Ban, Loader2, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

const STATUS_LABELS: Record<OfferStatus, string> = {
  draft:           'Draft',
  sent:            'Terkirim',
  payment_pending: 'Menunggu Bayar',
  submitted:       'Sudah Submit',
  accepted:        'Diterima',
  expired:         'Kadaluarsa',
  cancelled:       'Dibatalkan',
};

const STATUS_VARIANTS: Record<OfferStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  draft:           'outline',
  sent:            'secondary',
  payment_pending: 'default',
  submitted:       'default',
  accepted:        'default',
  expired:         'destructive',
  cancelled:       'destructive',
};

function fmtCurrency(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
}

function fmtDate(d: string) {
  return format(new Date(d), 'd MMM yyyy', { locale: localeId });
}

export default function ReservationOffersPage() {
  const navigate = useNavigate();

  const [offers, setOffers]     = useState<ReservationOffer[]>([]);
  const [loading, setLoading]   = useState(true);
  const [page, setPage]         = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal]       = useState(0);

  // Filters
  const [search, setSearch]   = useState('');
  const [status, setStatus]   = useState<OfferStatus | 'all'>('all');

  const load = async (p = 1) => {
    try {
      setLoading(true);
      const res = await ReservationOfferApiClient.list({
        page: p, per_page: 20,
        status: (status === 'all' ? undefined : status),
        q: search || undefined,
      });
      setOffers(res.data);
      setPage(res.current_page);
      setLastPage(res.last_page);
      setTotal(res.total);
    } catch {
      toast.error('Gagal memuat data offers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(1); }, [status]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); load(1); };

  const handleCancel = async (offer: ReservationOffer) => {
    if (!confirm(`Batalkan offer untuk ${offer.guest_name}?`)) return;
    try {
      await ReservationOfferApiClient.cancel(offer.id);
      toast.success('Offer dibatalkan');
      load(page);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal membatalkan offer');
    }
  };

  return (
    <AdminLayout
      title="Reservation Offers"
      rightContent={
        <Button onClick={() => navigate('/admin/reservation-offers/create')}>
          <Plus className="w-4 h-4 mr-2" /> Buat Offer
        </Button>
      }
    >
      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-4">
          <form onSubmit={handleSearch} className="flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Cari nama / email / HP..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={status} onValueChange={(v) => setStatus(v as OfferStatus | 'all')}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Semua Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                {(Object.keys(STATUS_LABELS) as OfferStatus[]).map((s) => (
                  <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="submit" variant="outline">Cari</Button>
          </form>
        </CardContent>
      </Card>

      {/* Stats */}
      <p className="text-sm text-muted-foreground mb-4">{total} offer ditemukan</p>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : offers.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center text-muted-foreground">
            <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">Belum ada reservation offer</p>
            <p className="text-sm mt-1">Buat offer pertama untuk customer via WA/Instagram</p>
            <Button className="mt-4" onClick={() => navigate('/admin/reservation-offers/create')}>
              <Plus className="w-4 h-4 mr-2" /> Buat Offer
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Tamu</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Properti</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Tanggal</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Total / DP Awal</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {offers.map((offer) => (
                    <tr key={offer.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium">{offer.guest_name}</div>
                        <div className="text-xs text-muted-foreground">{offer.guest_email}</div>
                        {offer.guest_whatsapp && (
                          <div className="text-xs text-muted-foreground">WA: {offer.guest_whatsapp}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium">{offer.property?.name ?? `#${offer.property_id}`}</span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{fmtDate(offer.checkin_date)}</div>
                        <div className="text-muted-foreground">s/d {fmtDate(offer.checkout_date)}</div>
                        <div className="text-muted-foreground">{offer.guest_count} tamu</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{fmtCurrency(offer.fixed_total_price)}</div>
                        <div className="text-xs text-muted-foreground">
                          DP: {fmtCurrency(offer.initial_payment_amount)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_VARIANTS[offer.status]}>
                          {STATUS_LABELS[offer.status]}
                        </Badge>
                        {offer.sent_at && (
                          <div className="text-xs text-muted-foreground mt-1">
                            Kirim: {fmtDate(offer.sent_at)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            variant="outline" size="sm"
                            onClick={() => navigate(`/admin/reservation-offers/${offer.id}`)}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                          {!['accepted','expired','cancelled'].includes(offer.status) && (
                            <Button
                              variant="ghost" size="sm"
                              className="text-destructive hover:bg-destructive/10"
                              onClick={() => handleCancel(offer)}
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {lastPage > 1 && (
              <div className="flex items-center justify-between p-4 border-t">
                <span className="text-sm text-muted-foreground">Hal. {page} dari {lastPage}</span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => load(page - 1)}>Sebelumnya</Button>
                  <Button variant="outline" size="sm" disabled={page >= lastPage} onClick={() => load(page + 1)}>Selanjutnya</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </AdminLayout>
  );
}
