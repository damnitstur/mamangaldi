import { useState } from 'react';
import { WorkspaceBilling, WorkspaceInvoice, WorkspaceObligation } from '@/api/ReservationApiClient';
import { reservationApiClient } from '@/api/ReservationApiClient';
import { Receipt, CheckCircle, Send, Trash2, Coins } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CreateBillingDialog } from '@/components/Invoice/CreateBillingDialog';
import { formatCurrency, formatDate } from './WorkspaceUtils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"

interface WorkspaceBillingsCardProps {
  reservationId: number;
  billings: WorkspaceBilling[];
  invoice: WorkspaceInvoice | null;
  obligations: WorkspaceObligation[];
  onConfirmPayment: (billing: WorkspaceBilling) => void;
  onSendInvoice: (billing: WorkspaceBilling) => void;
  onRefresh: () => void;
  t: any;
}

export function WorkspaceBillingsCard({
  reservationId,
  billings,
  invoice,
  obligations,
  onConfirmPayment,
  onSendInvoice,
  onRefresh,
  t,
}: WorkspaceBillingsCardProps) {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const tb = t.billing;

  // Invoice-level guards
  const invoiceFullyPaid = invoice?.is_paid === true;
  const allObligationsFulfilled = obligations.length > 0 && obligations.every(o => o.status === 'fulfilled');
  const hasUnfulfilledObligation = obligations.some(o => o.status !== 'fulfilled');

  const handleDelete = async (billingId: number) => {
    try {
      setDeletingId(billingId);
      await reservationApiClient.deleteBilling(reservationId, billingId);
      onRefresh();
    } catch (err: any) {
      alert(err?.response?.data?.message ?? tb.deleteErrorFallback);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-muted-foreground" />
            <CardTitle className="text-lg">{t.sections.billings}</CardTitle>
          </div>
          {/* Only show "Create billing" when invoice exists AND there are unfulfilled obligations */}
          {invoice && hasUnfulfilledObligation && !invoiceFullyPaid && (
            <CreateBillingDialog
              reservationId={reservationId}
              obligation={obligations.find(o => o.status !== 'fulfilled') ?? obligations[0]}
              onSuccess={onRefresh}
            />
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-6 flex flex-col gap-4">
        {/* Fully paid banner */}
        {invoiceFullyPaid && allObligationsFulfilled && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertTitle>Pembayaran Selesai</AlertTitle>
            <AlertDescription>
              Semua Pembayaran untuk Reservasi ini telah selesai.
            </AlertDescription>
          </Alert>
        )}

        {billings.length > 0 ? (
          <div className="space-y-3">
            {billings.map((bill) => {
              // Status flags — aligned with backend CHECK constraint
              // Backend valid values: draft | sent | partial | paid | overdue | expired | cancelled | failed
              const isPaid      = bill.status === 'paid';
              const isPartial   = bill.status === 'partial';
              const isCancelled = bill.status === 'cancelled' || bill.status === 'failed';
              const isExpired   = bill.status === 'expired';
              const isOverdue   = bill.status === 'overdue';
              const isActive    = bill.status === 'draft' || bill.status === 'sent';

              // Can show action buttons if billing not settled AND invoice not fully paid
              const showActions = !isPaid && !isCancelled && !isExpired && !invoiceFullyPaid;

              // Can delete only if not yet interacted with payment
              const canDelete   = isActive || isCancelled;

              // Due date warning
              const daysLeft    = bill.due_date
                ? Math.ceil((new Date(bill.due_date).getTime() - Date.now()) / 86400000)
                : null;
              const isDueSoon   = daysLeft !== null && daysLeft <= 3 && !isPaid;

              return (
                <div
                  key={bill.id}
                  className={`rounded-lg border overflow-hidden ${
                    isPaid                ? 'border-green-200 bg-green-50/30' :
                    isCancelled           ? 'opacity-50 border-dashed' :
                    isExpired             ? 'opacity-60 border-dashed' :
                    isOverdue             ? 'border-red-300 bg-red-50/20' :
                    isDueSoon             ? 'border-amber-300' : ''
                  }`}
                >
                  {/* Card header */}
                  <div className="p-4 flex items-start justify-between">
                    <div>
                      <h4 className="font-semibold">{bill.label}</h4>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {bill.billing_type.replace(/_/g, ' ')} &middot; {bill.payment_method_mode}
                      </p>
                      {bill.due_date && (
                        <p className={`text-xs mt-1 ${isDueSoon ? 'text-amber-600 font-medium' : 'text-muted-foreground'}`}>
                          {tb.dueDateLabel}: {formatDate(bill.due_date)}
                          {isDueSoon && (
                            daysLeft === 0
                              ? ` ${tb.dueDateToday}`
                              : ` (${daysLeft} ${tb.dueDateDays})`
                          )}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <Badge variant={
                        isPaid      ? 'default' :
                        isCancelled ? 'destructive' :
                        isPartial   ? 'secondary' : 'outline'
                      }>
                        {isPaid ? tb.statusPaid : (bill.status || 'UNPAID').toUpperCase()}
                      </Badge>
                      <p className="text-base font-bold mt-1">{formatCurrency(bill.amount)}</p>
                    </div>
                  </div>

                  {/* Payment history */}
                  {bill.payments && bill.payments.length > 0 && (
                    <div className="px-4 pb-3 border-t pt-3">
                      <p className="text-xs font-medium text-muted-foreground mb-2">
                        {tb.paymentHistoryLabel}
                      </p>
                      {bill.payments.map((p) => {
                        const isCreditApplied = p.method === 'internal_credit';
                        return (
                          <div key={p.id} className="mt-1.5">
                            <div className="flex justify-between text-xs items-start">
                              <span className="text-muted-foreground flex items-center gap-1">
                                {isCreditApplied
                                  ? <Coins className="w-3 h-3 text-amber-500" />
                                  : <span>•</span>
                                }
                                {p.settled_at ? formatDate(p.settled_at) : t.payment.pending}
                                {' — '}
                                {isCreditApplied
                                  ? <span className="text-amber-600 font-medium">Kredit Diterapkan</span>
                                  : (p.method || '').replace(/_/g, ' ')
                                }
                              </span>
                              <span className="font-medium">{formatCurrency(p.amount)}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Paid footer */}
                  {isPaid && bill.paid_at && (
                    <div className="px-4 pb-3 flex items-center gap-2 text-xs text-green-700 border-t pt-3">
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>{tb.paidOn} {formatDate(bill.paid_at)}</span>
                    </div>
                  )}

                  {/* Action buttons — hidden when invoice is fully paid */}
                  {showActions && (
                    <div className="px-4 pb-4 pt-2 border-t flex gap-2 justify-end">
                      {canDelete && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              disabled={deletingId === bill.id}
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                              {tb.actions.delete}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{tb.deleteTitle}</AlertDialogTitle>
                              <AlertDialogDescription>
                                {tb.deleteDescription
                                  .replace('{label}', bill.label)
                                  .replace('{amount}', formatCurrency(bill.amount))}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{t.email.cancelButton}</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => handleDelete(bill.id)}
                              >
                                {tb.deleteConfirmButton}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}

                      <Button variant="outline" size="sm" onClick={() => onSendInvoice(bill)}>
                        <Send className="w-3.5 h-3.5 mr-1.5" />
                        {tb.actions.send}
                      </Button>
                      <Button size="sm" onClick={() => onConfirmPayment(bill)}>
                        <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                        {tb.actions.confirm}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <Receipt className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">{tb.empty}</p>
            {!invoiceFullyPaid && <p className="text-xs mt-1">{tb.emptyHint}</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
