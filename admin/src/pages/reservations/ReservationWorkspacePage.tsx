import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { reservationApiClient, WorkspaceData, WorkspaceBilling, WorkspacePayment } from '@/api/ReservationApiClient';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { ConfirmPaymentDialog } from '@/components/Invoice/ConfirmPaymentDialog';
import { SendBillingInvoiceDialog } from '@/components/Invoice/SendBillingInvoiceDialog';
import { useTitles } from '@/hooks/useTitles';
import { WorkspaceOverviewCard }          from './workspace/WorkspaceOverviewCard';
import { WorkspaceObligationsCard }        from './workspace/WorkspaceObligationsCard';
import { WorkspaceBillingsCard }           from './workspace/WorkspaceBillingsCard';
import { WorkspaceCreditBanner }           from './workspace/WorkspaceCreditBanner';
import { WorkspacePaymentHistoryCard }     from './workspace/WorkspacePaymentHistoryCard';
import { WorkspaceSidebar }               from './workspace/WorkspaceSidebar';
import { WorkspaceEmailSection }          from './workspace/WorkspaceEmailSection';
import { RefundPaymentDialog }            from './workspace/RefundPaymentDialog';
import { ChangePropertyDialog }           from './workspace/ChangePropertyDialog';
import { getStatusVariant }               from './workspace/WorkspaceUtils';
import { sendConfirmationEmail }          from '@/lib/sendConfirmationEmail';

import { XCircle, Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function ReservationWorkspacePage() {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const titles   = useTitles();
  const t        = titles.pages.bookings.workspace;
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState('');
  const loadWorkspace = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      setError('');
      const data = await reservationApiClient.getReservationWorkspace(Number(id));
      setWorkspace(data);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || t.messages.loadFailed);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user && id) loadWorkspace();
  }, [user, id]);
  const handleAction = async (action: string) => {
    if (!workspace) return;
    const resId   = workspace.reservation.id;
    const token   = localStorage.getItem('auth_token');
    const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
    try {
      switch (action) {
        case 'approve': {
          await reservationApiClient.approveReservation(resId);
          toast.success(t.messages.approved);

          // Auto-send confirmation email after approval.
          // Reload workspace first to get fresh invoice totals + email_flags.
          // Email errors are caught silently — approval is NOT rolled back.
          try {
            const freshWorkspace = await reservationApiClient.getReservationWorkspace(resId);
            await sendConfirmationEmail(freshWorkspace);
            if (freshWorkspace.reservation.customer_email) {
              toast.success(`Email konfirmasi dikirim ke ${freshWorkspace.reservation.customer_email}`);
            }
          } catch (emailErr: any) {
            console.error('[approve] Auto-email failed:', emailErr);
            toast.error('Reservasi disetujui, tetapi email gagal dikirim. Kirim manual dari menu Email.');
          }
          break;
        }
        case 'cancel': {
          const reason = prompt(t.actions.cancelPrompt);
          if (!reason) return;
          await reservationApiClient.cancelReservation(resId, reason);
          toast.success(t.messages.cancelled);
          break;
        }
        case 'issue_invoice': {
          const res = await fetch(`/api/v1/admin/invoices/${workspace.invoice?.id}/issue`, { method: 'POST', headers });
          const data = await res.json();
          if (res.ok) toast.success(t.messages.issueSuccess); else toast.error(data.message || t.messages.failed);
          break;
        }
        case 'void_invoice': {
          const reason = prompt(t.actions.voidPrompt);
          if (!reason) return;
          const res = await fetch(`/api/v1/admin/invoices/${workspace.invoice?.id}/void`, { method: 'POST', headers, body: JSON.stringify({ reason }) });
          const data = await res.json();
          if (res.ok) toast.success(t.messages.voidSuccess); else toast.error(data.message || t.messages.failed);
          break;
        }
        case 'preview_invoice':
          navigate(`/admin/invoices/${workspace.invoice?.id}/preview`);
          return;
        case 'send_email':
          setShowEmailDialog(true);
          return;
        case 'change_property':
          setShowChangeProperty(true);
          return;
        default:
          toast.error(`${t.messages.unknownAction}: ${action}`);
          return;
      }
      loadWorkspace();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || t.messages.failed);
    }
  };
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [confirmPaymentBilling, setConfirmPaymentBilling] = useState<WorkspaceBilling | null>(null);
  const [sendInvoiceBilling,    setSendInvoiceBilling]    = useState<WorkspaceBilling | null>(null);
  const [refundPayment,         setRefundPayment]         = useState<WorkspacePayment | null>(null);
  const [showChangeProperty,    setShowChangeProperty]    = useState(false);

  if (isLoading) {
    return (
      <AdminLayout title={t.title}>
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  if (error || !workspace) {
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
  const { reservation, invoice, obligations, payments, payment_attempts, available_actions, email_flags, customer_credit } = workspace;
  return (
    <AdminLayout
      title={t.title}
      rightContent={
        <div className="flex items-center gap-2">
          <Badge variant={getStatusVariant(reservation.domain_status || reservation.status)}>
            {(reservation.domain_status || reservation.status || 'CONFIRMED').toUpperCase()}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => navigate('/admin/reservations')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> {t.back}
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          {/* A. Reservation Summary */}
          <WorkspaceOverviewCard reservation={reservation} t={t} />

          {/* B. Payment Progress — read-only */}
          <WorkspaceObligationsCard obligations={obligations} invoice={invoice} t={t} />

          {/* C. Billing Action Center — ONLY place with action buttons */}
          <WorkspaceBillingsCard
            reservationId={reservation.id}
            billings={workspace.billings}
            invoice={invoice}
            obligations={obligations}
            onConfirmPayment={setConfirmPaymentBilling}
            onSendInvoice={setSendInvoiceBilling}
            onRefresh={loadWorkspace}
            t={t}
          />

          {/* D. Customer Credit Banner — only visible when credit.available > 0 */}
          {customer_credit && customer_credit.available > 0 && (
            <WorkspaceCreditBanner
              reservationId={reservation.id}
              credit={customer_credit}
              billings={workspace.billings}
              onRefresh={loadWorkspace}
            />
          )}

          {/* E. Payment History + Refund */}
          <WorkspacePaymentHistoryCard
            payments={payments}
            payment_attempts={payment_attempts}
            canRefund={available_actions.includes('refund_payment')}
            onRefundPayment={setRefundPayment}
            t={t}
          />
        </div>

        {/* RIGHT COLUMN — Financial Summary + Reservation Actions */}
        <WorkspaceSidebar
          reservation={reservation}
          invoice={invoice}
          available_actions={available_actions}
          email_flags={email_flags}
          t={t}
          onAction={handleAction}
        />

      </div>
      {showEmailDialog && workspace && (
        <WorkspaceEmailSection
          workspace={workspace}
          open={showEmailDialog}
          onClose={() => setShowEmailDialog(false)}
          onSuccess={loadWorkspace}
          t={t}
        />
      )}

      {confirmPaymentBilling && (
        <ConfirmPaymentDialog
          reservationId={reservation.id}
          billing={confirmPaymentBilling}
          onSuccess={() => {
            setConfirmPaymentBilling(null);
            toast.success(t.messages.paymentConfirmed);
            loadWorkspace();
          }}
          onClose={() => setConfirmPaymentBilling(null)}
        />
      )}

      {sendInvoiceBilling && (
        <SendBillingInvoiceDialog
          reservationId={reservation.id}
          workspace={workspace}
          billing={sendInvoiceBilling}
          onSuccess={() => {
            setSendInvoiceBilling(null);
            toast.success(t.messages.invoiceSent);
            loadWorkspace();
          }}
          onClose={() => setSendInvoiceBilling(null)}
        />
      )}

      {refundPayment && (
        <RefundPaymentDialog
          reservationId={reservation.id}
          payment={refundPayment}
          open={!!refundPayment}
          onClose={() => setRefundPayment(null)}
          onSuccess={() => {
            setRefundPayment(null);
            loadWorkspace();
          }}
        />
      )}

      {showChangeProperty && (
        <ChangePropertyDialog
          reservationId={reservation.id}
          currentPropertyId={reservation.property_id!}
          currentPropertyName={(reservation as any).property?.name ?? 'Villa saat ini'}
          currentTotalPrice={Number(reservation.total_amount ?? reservation.total_price ?? 0)}
          open={showChangeProperty}
          onClose={() => setShowChangeProperty(false)}
          onSuccess={() => {
            setShowChangeProperty(false);
            loadWorkspace();
          }}
        />
      )}

    </AdminLayout>
  );
}
