import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { ReservationOfferApiClient, ReservationOffer, OfferStatus } from '@/api/ReservationOfferApiClient';
import { ReservationOfferEmail } from '@/components/Email/ReservationOfferEmail';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft, Loader2, Ban, Copy, ExternalLink,
  CheckCircle2, Clock, AlertTriangle, User, Building2,
  Calendar, DollarSign, CreditCard, Send, MessageCircle,
  Mail, Check, FileText, Link2
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import T from '@/constants/reservationOfferTexts.json';

// ── Status config (no emojis — icons only) ────────────────────────────────────
const STATUS_CONFIG: Record<OfferStatus, { label: string; icon: React.ReactNode; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  draft:           { label: 'Draft',         icon: <Clock className="w-3.5 h-3.5" />,         variant: 'secondary' },
  sent:            { label: 'Terkirim',       icon: <Send className="w-3.5 h-3.5" />,          variant: 'default' },
  payment_pending: { label: 'Menunggu Bayar', icon: <AlertTriangle className="w-3.5 h-3.5" />, variant: 'outline' },
  submitted:       { label: 'Submitted',      icon: <CheckCircle2 className="w-3.5 h-3.5" />,  variant: 'default' },
  accepted:        { label: 'Diterima',       icon: <CheckCircle2 className="w-3.5 h-3.5" />,  variant: 'default' },
  expired:         { label: 'Kadaluarsa',     icon: <Ban className="w-3.5 h-3.5" />,           variant: 'destructive' },
  cancelled:       { label: 'Dibatalkan',     icon: <Ban className="w-3.5 h-3.5" />,           variant: 'destructive' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmtCurrency(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
}
function fmtDate(d: string | null | undefined) {
  if (!d) return '—';
  return format(new Date(d), 'd MMM yyyy', { locale: localeId });
}
function fmtDatetime(d: string | null | undefined) {
  if (!d) return '—';
  return format(new Date(d), 'd MMM yyyy HH:mm', { locale: localeId });
}

// ── Info row (Shadcn-native, no custom Tailwind) ───────────────────────────────
function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between items-start py-2 border-b last:border-0 gap-4 text-sm">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function ReservationOfferDetailPage() {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [offer, setOffer]       = useState<ReservationOffer | null>(null);
  const [offerUrl, setOfferUrl] = useState('');
  const [loading, setLoading]   = useState(true);
  const [cancelling, setCancelling] = useState(false);

  // Communication
  const [chanEmail, setChanEmail] = useState(true);
  const [chanWa, setChanWa]       = useState(false);
  const [emailOverride, setEmailOverride] = useState('');
  const [waOverride, setWaOverride]       = useState('');
  const [sending, setSending]     = useState(false);
  const [waResult, setWaResult]   = useState<{ text: string; url: string } | null>(null);
  const [waCopied, setWaCopied]   = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await ReservationOfferApiClient.get(Number(id));
      setOffer(res.offer);
      setOfferUrl(res.offer_url);
      setEmailOverride(res.offer.guest_email ?? '');
      setWaOverride(res.offer.guest_whatsapp ?? '');
    } catch {
      toast.error('Offer tidak ditemukan');
      navigate('/admin/reservation-offers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(offerUrl);
    toast.success(T.ui.copyLink);
  };

  const handleSend = async () => {
    if (!offer) return;
    if (!chanEmail && !chanWa) { toast.error(T.ui.channelRequired); return; }
    if (chanEmail && !emailOverride.trim()) { toast.error(T.ui.emailRequired); return; }
    if (chanWa    && !waOverride.trim())    { toast.error(T.ui.whatsappRequired); return; }

    const channels: ('email' | 'whatsapp')[] = [];
    if (chanEmail) channels.push('email');
    if (chanWa)    channels.push('whatsapp');

    // Render React email component to static HTML for backend
    let htmlContent: string | undefined;
    if (chanEmail) {
      try {
        const nights = Math.ceil(
          (new Date(offer.checkout_date).getTime() - new Date(offer.checkin_date).getTime()) / 86400000
        );
        htmlContent = '<!DOCTYPE html>' + renderToStaticMarkup(
          <ReservationOfferEmail
            guestName={offer.guest_name}
            villaName={offer.property?.name ?? 'Villa'}
            checkinDate={offer.checkin_date}
            checkoutDate={offer.checkout_date}
            guestCount={offer.guest_count}
            fixedTotalPrice={offer.fixed_total_price}
            initialPaymentAmount={offer.initial_payment_amount}
            dpTargetAmount={offer.dp_target_amount}
            dpDueDate={offer.dp_due_date}
            settlementDueDate={offer.settlement_due_date}
            paymentMethodMode={offer.payment_method_mode}
            offerUrl={offerUrl}
          />
        );
      } catch (err) {
        console.error('Email render error:', err);
      }
    }

    try {
      setSending(true);
      const res = await ReservationOfferApiClient.sendOffer(offer.id, {
        channels,
        email:        chanEmail ? emailOverride : undefined,
        whatsapp:     chanWa    ? waOverride    : undefined,
        html_content: htmlContent,
      });

      if (res.email_sent) toast.success(T.ui.emailSent);
      if (res.whatsapp)   { setWaResult(res.whatsapp); toast.success(T.ui.whatsappReady); }
      if (!res.email_sent && chanEmail) toast.error('Email gagal dikirim — periksa log server');

      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal mengirim offer');
    } finally {
      setSending(false);
    }
  };

  const handleCopyWaText = () => {
    if (!waResult) return;
    navigator.clipboard.writeText(waResult.text);
    setWaCopied(true);
    toast.success(T.ui.copyWhatsappText);
    setTimeout(() => setWaCopied(false), 2000);
  };

  const handleCancel = async () => {
    if (!offer || !confirm(`Batalkan offer untuk ${offer.guest_name}?`)) return;
    try {
      setCancelling(true);
      await ReservationOfferApiClient.cancel(offer.id);
      toast.success('Offer dibatalkan');
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal membatalkan');
    } finally {
      setCancelling(false);
    }
  };

  // ── Loading ──
  if (loading) {
    return (
      <AdminLayout title="Reservation Offer">
        <div className="flex items-center justify-center py-32">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }
  if (!offer) return null;

  const sc         = STATUS_CONFIG[offer.status];
  const nights     = Math.ceil(
    (new Date(offer.checkout_date).getTime() - new Date(offer.checkin_date).getTime()) / 86400000
  );
  const isTerminal = ['accepted', 'expired', 'cancelled'].includes(offer.status);
  const canSend    = ['draft', 'sent'].includes(offer.status);
  const isAccepted = offer.status === 'accepted';

  return (
    <AdminLayout title={`Offer — ${offer.guest_name}`}>
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Back */}
        <Button variant="ghost" size="sm" className="-ml-2" onClick={() => navigate('/admin/reservation-offers')}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Semua Offer
        </Button>

        {/* ── Status Banner ── */}
        <Card>
          <CardContent className="pt-5 pb-5">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-lg">{offer.guest_name}</span>
                  <Badge variant={sc.variant} className="flex items-center gap-1">
                    {sc.icon} {sc.label}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {offer.property?.name} &middot; {nights} malam &middot; {fmtDate(offer.checkin_date)} &ndash; {fmtDate(offer.checkout_date)}
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button variant="outline" size="sm" onClick={handleCopyLink}>
                  <Copy className="w-3.5 h-3.5 mr-1.5" /> {T.ui.copyLink}
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <a href={offerUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Buka Offer
                  </a>
                </Button>
                {!isTerminal && (
                  <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10"
                    onClick={handleCancel} disabled={cancelling}>
                    {cancelling
                      ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                      : <Ban className="w-3.5 h-3.5 mr-1.5" />}
                    Batalkan
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* ── Left Col ── */}
          <div className="space-y-6">

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" /> Informasi Tamu
                </CardTitle>
              </CardHeader>
              <CardContent>
                <InfoRow label="Nama" value={offer.guest_name} />
                <InfoRow label="Email" value={
                  <a href={`mailto:${offer.guest_email}`} className="underline underline-offset-2">
                    {offer.guest_email}
                  </a>
                } />
                <InfoRow label="No. HP" value={offer.guest_phone ?? '—'} />
                <InfoRow label="WhatsApp" value={
                  offer.guest_whatsapp
                    ? <a href={`https://wa.me/${offer.guest_whatsapp.replace(/\D/g, '')}`}
                        target="_blank" rel="noopener noreferrer"
                        className="text-green-600 underline underline-offset-2">
                        {offer.guest_whatsapp}
                      </a>
                    : '—'
                } />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-muted-foreground" /> Detail Reservasi
                </CardTitle>
              </CardHeader>
              <CardContent>
                <InfoRow label="Properti" value={offer.property?.name ?? `#${offer.property_id}`} />
                <InfoRow label="Check-in" value={fmtDate(offer.checkin_date)} />
                <InfoRow label="Check-out" value={fmtDate(offer.checkout_date)} />
                <InfoRow label="Durasi" value={`${nights} malam`} />
                <InfoRow label="Jumlah Tamu" value={`${offer.guest_count} orang`} />
              </CardContent>
            </Card>

            {/* Accepted → link ke Reservation Request */}
            {isAccepted && offer.reservation_request && (
              <Card>
                <CardContent className="pt-4 pb-4">
                  <p className="text-sm text-muted-foreground mb-2">
                    Reservation Request telah dibuat dari offer ini.
                  </p>
                  <Button variant="outline" size="sm"
                    onClick={() => navigate(`/admin/reservation-requests/${offer.reservation_request!.id}`)}>
                    <Link2 className="w-3.5 h-3.5 mr-1.5" />
                    Request #{offer.reservation_request.booking_code}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* ── Right Col ── */}
          <div className="space-y-6">

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-muted-foreground" /> Rincian Harga
                </CardTitle>
              </CardHeader>
              <CardContent>
                <InfoRow label="Total Harga"
                  value={<span className="font-bold">{fmtCurrency(offer.fixed_total_price)}</span>} />
                <InfoRow label="Pembayaran Pertama" value={fmtCurrency(offer.initial_payment_amount)} />
                <InfoRow label="Sisa" value={fmtCurrency(offer.fixed_total_price - offer.initial_payment_amount)} />
                {offer.dp_target_amount && <InfoRow label="Target DP" value={fmtCurrency(offer.dp_target_amount)} />}
                <InfoRow label="Batas Waktu DP" value={fmtDate(offer.dp_due_date)} />
                <InfoRow label="Batas Waktu Pelunasan" value={fmtDate(offer.settlement_due_date)} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-muted-foreground" /> Metode Pembayaran
                </CardTitle>
              </CardHeader>
              <CardContent>
                <InfoRow label="Mode" value={
                  offer.payment_method_mode === 'manual'   ? 'Transfer Manual' :
                  offer.payment_method_mode === 'midtrans' ? 'Midtrans (Online)' :
                                                             'Transfer Manual / Midtrans'
                } />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" /> Timeline
                </CardTitle>
              </CardHeader>
              <CardContent>
                <InfoRow label="Dibuat" value={fmtDatetime(offer.created_at)} />
                <InfoRow label="Dikirim" value={fmtDatetime(offer.sent_at)} />
                <InfoRow label="Diterima" value={fmtDatetime(offer.accepted_at)} />
                <InfoRow label="Kadaluarsa" value={fmtDatetime(offer.expired_at)} />
                <InfoRow label="Dibatalkan" value={fmtDatetime(offer.cancelled_at)} />
              </CardContent>
            </Card>
          </div>
        </div>

        {/* ── Notes ── */}
        {offer.notes && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-muted-foreground" /> Catatan Internal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{offer.notes}</p>
            </CardContent>
          </Card>
        )}

        {/* ── Communication Card ── */}
        {canSend && (
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <Send className="w-4 h-4" /> {T.ui.communicationTitle}
                {offer.sent_at && (
                  <Badge variant="secondary" className="ml-2 font-normal text-xs">
                    <Check className="w-3 h-3 mr-1" />
                    {T.ui.alreadySent} &mdash; {fmtDatetime(offer.sent_at)}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">

              {/* Channel selector */}
              <div>
                <p className="text-sm font-medium mb-3">Kirim via:</p>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox id="chan-email" checked={chanEmail}
                      onCheckedChange={(v) => setChanEmail(!!v)} />
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">{T.ui.channelEmail}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox id="chan-wa" checked={chanWa}
                      onCheckedChange={(v) => setChanWa(!!v)} />
                    <MessageCircle className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">{T.ui.channelWhatsapp}</span>
                  </label>
                </div>
              </div>

              {chanEmail && (
                <div>
                  <Label htmlFor="email-recipient">{T.ui.channelEmail}</Label>
                  <Input id="email-recipient" type="email" value={emailOverride}
                    onChange={(e) => setEmailOverride(e.target.value)}
                    placeholder={T.ui.emailPlaceholder} className="mt-1" />
                </div>
              )}

              {chanWa && (
                <div>
                  <Label htmlFor="wa-recipient">{T.ui.channelWhatsapp}</Label>
                  <Input id="wa-recipient" value={waOverride}
                    onChange={(e) => setWaOverride(e.target.value)}
                    placeholder={T.ui.whatsappPlaceholder} className="mt-1" />
                </div>
              )}

              <Button className="w-full" onClick={handleSend}
                disabled={sending || (!chanEmail && !chanWa)}>
                {sending
                  ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  : <Send className="w-4 h-4 mr-2" />}
                {offer.sent_at ? T.ui.resend : T.ui.sendOffer}
              </Button>

              {/* WhatsApp result */}
              {waResult && (
                <div className="rounded-lg border p-4 space-y-3">
                  <p className="text-sm font-medium">{T.ui.whatsappReady}</p>
                  <Textarea readOnly value={waResult.text} rows={8}
                    className="text-xs font-mono" />
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleCopyWaText} className="flex-1">
                      {waCopied
                        ? <><Check className="w-3.5 h-3.5 mr-1.5 text-green-600" /> Tersalin!</>
                        : <><Copy className="w-3.5 h-3.5 mr-1.5" /> {T.ui.copyWhatsappText}</>}
                    </Button>
                    <Button size="sm" asChild className="flex-1">
                      <a href={waResult.url} target="_blank" rel="noopener noreferrer">
                        <MessageCircle className="w-3.5 h-3.5 mr-1.5" /> {T.ui.openWhatsapp}
                      </a>
                    </Button>
                  </div>
                </div>
              )}

            </CardContent>
          </Card>
        )}

        {/* ── Offer Link ── */}
        <Card className="border-dashed">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground mb-1">Link Customer</p>
                <code className="text-xs bg-muted px-2 py-1 rounded break-all">{offerUrl}</code>
              </div>
              <Button size="sm" variant="outline" onClick={handleCopyLink}>
                <Copy className="w-3.5 h-3.5 mr-1.5" /> {T.ui.copyLink}
              </Button>
            </div>
          </CardContent>
        </Card>

      </div>
    </AdminLayout>
  );
}
