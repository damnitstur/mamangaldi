import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { reservationApiClient, ReservationRequest } from '@/api/ReservationApiClient';
import { sendConfirmationEmail } from '@/lib/sendConfirmationEmail';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { useTitles } from '@/hooks/useTitles';

import {
  User, CalendarDays, Landmark, ShieldCheck, Clock,
  XCircle, Loader2, CheckCircle, ArrowLeft, ImageIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

// ─── Types ──────────────────────────────────────────────────

interface RequestPayment {
  id: number;
  amount: number;
  method: string;
  status: string;
  payer_name: string | null;
  payer_bank: string | null;
  transfer_proof: string | null;
  payment_date: string | null;
}

interface RequestEvent {
  event_type: string;
  occurred_at: string;
  data?: any;
}

interface RequestWorkspaceData {
  id: number;
  booking_code: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  guest_count: number;
  checkin_date: string;
  checkout_date: string;
  quoted_total: number | null;
  quoted_down_payment: number | null;
  payment_type: string | null;
  payment_method: string | null;
  status: string;
  source: string | null;
  notes: string | null;
  created_at: string;
  property?: { id: number; name: string } | null;
  payments: RequestPayment[];
  events: RequestEvent[];
}

// ─── Helpers ────────────────────────────────────────────────

const formatCurrency = (val: number | undefined | null) => {
  if (val === undefined || val === null) return '-';
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
};

const formatDate = (dateString: string | undefined | null) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
};

const formatDateTime = (dateString: string | undefined | null) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const getStatusVariant = (status: string) => {
  if (['submitted', 'reviewing'].includes(status)) return 'secondary' as const;
  if (status === 'approved') return 'default' as const;
  if (['rejected', 'expired', 'conflict'].includes(status)) return 'destructive' as const;
  return 'outline' as const;
};

const getNights = (checkin: string, checkout: string) => {
  const d1 = new Date(checkin);
  const d2 = new Date(checkout);
  return Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000));
};

const getProofUrl = (path: string | null) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `/storage/${path}`;
};

// ─── Component ──────────────────────────────────────────────

export default function ReservationRequestWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const titles = useTitles();
  const t = titles.pages.bookings.requestWorkspace;

  const [data, setData] = useState<RequestWorkspaceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Dialogs
  const [showApprove, setShowApprove] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Proof lightbox
  const [showProof, setShowProof] = useState(false);

  const loadData = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      setError('');
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`/api/v1/admin/booking-requests/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || t.messages.loadFailed);
      setData(json.data);
    } catch (err: any) {
      setError(err.message || t.messages.loadFailed);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user && id) loadData();
  }, [user, id]);

  const handleApprove = async () => {
    if (!data) return;
    try {
      setActionLoading(true);
      const result = await reservationApiClient.approveRequest(data.id);
      toast.success(t.messages.approveSuccess);
      setShowApprove(false);

      // Auto-send confirmation email using the new reservation's workspace.
      // Done before navigating so we have the data. Errors are silent.
      const reservationId = result.data?.reservation_id;
      if (reservationId) {
        try {
          const freshWorkspace = await reservationApiClient.getReservationWorkspace(reservationId);
          await sendConfirmationEmail(freshWorkspace);
          if (freshWorkspace.reservation.customer_email) {
            toast.success(`Email konfirmasi dikirim ke ${freshWorkspace.reservation.customer_email}`);
          }
        } catch (emailErr: any) {
          console.error('[approveRequest] Auto-email failed:', emailErr);
          toast.error('Reservasi disetujui, tetapi email gagal dikirim. Kirim manual dari workspace.');
        }
        navigate(`/admin/reservations/${reservationId}`);
      } else {
        navigate('/admin/reservation-requests');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || t.messages.failed);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!data) return;
    if (!rejectReason.trim()) {
      toast.error(t.messages.reasonRequired);
      return;
    }
    try {
      setActionLoading(true);
      await reservationApiClient.rejectRequest(data.id, rejectReason);
      toast.success(t.messages.rejectSuccess);
      setShowReject(false);
      navigate('/admin/reservation-requests');
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || t.messages.failed);
    } finally {
      setActionLoading(false);
    }
  };

  // ─── Loading / Error ───────────────────────────────────

  if (isLoading) {
    return (
      <AdminLayout title={t.title}>
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  if (error || !data) {
    return (
      <AdminLayout title={t.title}>
        <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
          <XCircle className="h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-bold mb-2">{t.notFound}</h2>
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button onClick={() => navigate(-1)} variant="outline">{t.goBack}</Button>
        </div>
      </AdminLayout>
    );
  }

  const payment = data.payments?.[0];
  const proofUrl = getProofUrl(payment?.transfer_proof);
  const nights = getNights(data.checkin_date, data.checkout_date);
  const remaining = (data.quoted_total || 0) - (data.quoted_down_payment || 0);
  const isPending = ['submitted', 'reviewing'].includes(data.status);

  // ─── Render ────────────────────────────────────────────

  return (
    <AdminLayout
      title={t.title}
      rightContent={
        <div className="flex items-center gap-2">
          <Badge variant={getStatusVariant(data.status)}>{data.status.toUpperCase()}</Badge>
          <Button variant="outline" size="sm" onClick={() => navigate('/admin/reservation-requests')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> {t.back}
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* ═══ LEFT COLUMN ═══ */}
        <div className="xl:col-span-2 space-y-6">

          {/* ── Guest Info ── */}
          <Card>
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-muted-foreground" />
                <CardTitle className="text-lg">{t.guest.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">{t.guest.name}</p>
                  <p className="font-semibold text-base">{data.guest_name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t.guest.pax}</p>
                  <p className="font-medium">{data.guest_count || 1}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t.guest.email}</p>
                  <p className="font-medium">{data.guest_email}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t.guest.phone}</p>
                  <p className="font-medium">{data.guest_phone || '-'}</p>
                </div>
              </div>
              {data.notes && (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-xs text-muted-foreground mb-1">{t.guest.notes}</p>
                  <p className="text-sm">{data.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ── Stay Details ── */}
          <Card>
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-muted-foreground" />
                <CardTitle className="text-lg">{t.stay.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">{t.stay.property}</p>
                  <p className="font-semibold text-base">{data.property?.name || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t.stay.checkin}</p>
                  <p className="font-medium">{formatDate(data.checkin_date)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t.stay.checkout}</p>
                  <p className="font-medium">{formatDate(data.checkout_date)} <span className="text-muted-foreground">({nights} {t.stay.nights})</span></p>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">{t.stay.code}</span>
                  <p className="font-mono font-bold mt-0.5">{data.booking_code}</p>
                </div>
                {data.source && (
                  <div>
                    <span className="text-muted-foreground">{t.stay.source}</span>
                    <p className="capitalize mt-0.5">{data.source.replace(/_/g, ' ')}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ── Pricing ── */}
          <Card>
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-muted-foreground" />
                <CardTitle className="text-lg">{t.pricing.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">{t.pricing.total}</span>
                  <span className="text-xl font-bold">{formatCurrency(data.quoted_total)}</span>
                </div>
                <Separator />
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">{t.pricing.dp}</span>
                  <span className="font-semibold">{formatCurrency(data.quoted_down_payment)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">{t.pricing.remaining}</span>
                  <span className="font-medium">{formatCurrency(remaining)}</span>
                </div>
                <Separator />
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">{t.pricing.paymentType}</span>
                  <Badge variant="outline">
                    {data.payment_type === 'down_payment' ? t.pricing.dpType : t.pricing.fullType}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── Timeline ── */}
          {data.events && data.events.length > 0 && (
            <Card>
              <CardHeader className="pb-3 border-b">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-muted-foreground" />
                  <CardTitle className="text-lg">{t.timeline.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-3">
                  {data.events.map((event, idx) => (
                    <div key={idx} className="flex items-start gap-3 text-sm">
                      <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                      <div>
                        <span className="font-medium capitalize">{event.event_type.replace(/_/g, ' ')}</span>
                        <span className="text-muted-foreground ml-2">{formatDateTime(event.occurred_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* ═══ RIGHT COLUMN — VERIFICATION ═══ */}
        <div className="space-y-6">
          <div className="sticky top-6 space-y-6">

            {/* ── Transfer Verification ── */}
            <Card>
              <CardHeader className="pb-4 border-b">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-muted-foreground" />
                  <CardTitle className="text-lg">{t.verification.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                {payment ? (
                  <>
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t.verification.transferAmount}</span>
                        <span className="font-bold text-lg">{formatCurrency(payment.amount)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t.verification.senderName}</span>
                        <span className="font-medium">{payment.payer_name || '-'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t.verification.senderBank}</span>
                        <span className="font-medium">{payment.payer_bank || '-'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t.verification.transferDate}</span>
                        <span className="font-medium">{formatDate(payment.payment_date)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t.verification.method}</span>
                        <Badge variant="outline">{payment.method?.replace(/_/g, ' ')}</Badge>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t.verification.status}</span>
                        <Badge variant={payment.status === 'settled' ? 'default' : 'secondary'}>
                          {payment.status.toUpperCase()}
                        </Badge>
                      </div>
                    </div>

                    <Separator />

                    {/* Proof Image */}
                    <div>
                      <p className="text-xs text-muted-foreground mb-2">{t.verification.transferProof}</p>
                      {proofUrl ? (
                        <button
                          onClick={() => setShowProof(true)}
                          className="w-full rounded-lg border overflow-hidden hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <img
                            src={proofUrl}
                            alt="Transfer proof"
                            className="w-full h-auto max-h-[300px] object-contain bg-muted"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                          />
                        </button>
                      ) : (
                        <div className="w-full h-32 rounded-lg border flex items-center justify-center bg-muted">
                          <div className="text-center text-muted-foreground">
                            <ImageIcon className="w-8 h-8 mx-auto mb-2" />
                            <p className="text-sm">{t.verification.noProof}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <ImageIcon className="w-8 h-8 mx-auto mb-2" />
                    <p className="text-sm">{t.verification.noProof}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* ── Action Buttons ── */}
            {isPending && (
              <Card>
                <CardContent className="pt-6 space-y-3">
                  <Button className="w-full" onClick={() => setShowApprove(true)}>
                    <CheckCircle className="w-4 h-4 mr-2" /> {t.approveModal.confirm}
                  </Button>
                  <Button variant="destructive" className="w-full" onClick={() => setShowReject(true)}>
                    <XCircle className="w-4 h-4 mr-2" /> {t.rejectModal.confirm}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* ═══ Proof Lightbox ═══ */}
      <Dialog open={showProof} onOpenChange={setShowProof}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t.verification.transferProof}</DialogTitle>
          </DialogHeader>
          {proofUrl && (
            <img src={proofUrl} alt="Transfer proof" className="w-full h-auto rounded-lg" />
          )}
        </DialogContent>
      </Dialog>

      {/* ═══ Approve Confirmation ═══ */}
      <Dialog open={showApprove} onOpenChange={setShowApprove}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.approveModal.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="rounded-lg border p-4 space-y-2 bg-muted">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.approveModal.guest}</span>
                <span className="font-medium">{data.guest_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.approveModal.property}</span>
                <span className="font-medium">{data.property?.name || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.approveModal.stay}</span>
                <span className="font-medium">{formatDate(data.checkin_date)} {t.approveModal.to} {formatDate(data.checkout_date)}</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.approveModal.expectedDp}</span>
                <span className="font-bold">{formatCurrency(data.quoted_down_payment)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.approveModal.transferred}</span>
                <span className="font-bold">{formatCurrency(payment?.amount)}</span>
              </div>
            </div>

            <div className="rounded-lg border p-4">
              <p className="font-medium mb-2">{t.approveModal.impact}</p>
              <div className="space-y-1.5 text-muted-foreground">
                <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-primary" /> {t.approveModal.createReservation}</div>
                <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-primary" /> {t.approveModal.createInvoice}</div>
                <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-primary" /> {t.approveModal.createObligations}</div>
                <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-primary" /> {t.approveModal.settleDp}</div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApprove(false)} disabled={actionLoading}>{t.approveModal.cancel}</Button>
            <Button onClick={handleApprove} disabled={actionLoading}>
              {actionLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-2" />}
              {t.approveModal.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ═══ Reject Confirmation ═══ */}
      <Dialog open={showReject} onOpenChange={() => { setShowReject(false); setRejectReason(''); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.rejectModal.title}</DialogTitle>
            <DialogDescription>
              {t.rejectModal.description} <strong>{data.guest_name}</strong>{t.rejectModal.descriptionSuffix}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder={t.rejectModal.placeholder}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="min-h-[100px]"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowReject(false); setRejectReason(''); }} disabled={actionLoading}>{t.rejectModal.cancel}</Button>
            <Button variant="destructive" onClick={handleReject} disabled={actionLoading || !rejectReason.trim()}>
              {actionLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <XCircle className="w-4 h-4 mr-2" />}
              {t.rejectModal.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
