import { WorkspacePayment, WorkspaceAttempt } from '@/api/ReservationApiClient';
import { Receipt, ServerCog, Undo2, ArrowDownLeft, ArrowUpRight, Coins } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  formatCurrency, formatDateTime,
  getAttemptVariant,
} from './WorkspaceUtils';

interface WorkspacePaymentHistoryCardProps {
  payments: WorkspacePayment[];
  payment_attempts: WorkspaceAttempt[];
  canRefund: boolean;
  onRefundPayment?: (payment: WorkspacePayment) => void;
  t: any;
}

export function WorkspacePaymentHistoryCard({
  payments,
  payment_attempts,
  canRefund,
  onRefundPayment,
  t,
}: WorkspacePaymentHistoryCardProps) {
  const tl = t.ledger;
  const ta = t.attempts;
  const tp = t.payment;

  const isRefund = (p: WorkspacePayment) => p.direction === 'out' && p.category === 'refund';
  const isIncoming = (p: WorkspacePayment) => p.direction === 'in';
  const isFullyRefunded = (p: WorkspacePayment) => isIncoming(p) && p.refundable_remaining === 0;
  const isCreditApplied = (p: WorkspacePayment) => p.category === 'credit_applied';
  const hasCredit = (p: WorkspacePayment) => isIncoming(p) && (p.credit_remaining ?? 0) > 0;

  return (
    <>
      {/* ── Financial Ledger ── */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-muted-foreground" />
            <CardTitle className="text-lg">{t.sections.financialTimeline}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {payments.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">{tl.empty}</div>
          ) : (
            <div className="rounded-md border overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted text-muted-foreground text-xs uppercase border-b">
                  <tr>
                    <th className="px-4 py-3">{tl.date}</th>
                    <th className="px-4 py-3">{t.billing.forLabel}</th>
                    <th className="px-4 py-3">{tl.method}</th>
                    <th className="px-4 py-3 text-right">{tl.amount}</th>
                    {canRefund && <th className="px-4 py-3 text-right w-24"></th>}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {payments.map((payment) => (
                    <tr
                      key={payment.id}
                      className={`hover:bg-muted/50 ${isRefund(payment) ? 'bg-orange-50/50 dark:bg-orange-950/10' : ''}`}
                    >
                      {/* Direction + Date */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {isRefund(payment) ? (
                            <ArrowUpRight className="w-4 h-4 text-orange-500 shrink-0" />
                          ) : isCreditApplied(payment) ? (
                            <Coins className="w-4 h-4 text-amber-500 shrink-0" />
                          ) : (
                            <ArrowDownLeft className="w-4 h-4 text-emerald-500 shrink-0" />
                          )}
                          <Badge
                            variant={isRefund(payment) ? 'outline' : 'default'}
                            className={`text-[10px] px-1.5 py-0 ${
                              isRefund(payment)
                                ? 'text-orange-600 border-orange-300 bg-orange-50 dark:bg-orange-950/30'
                                : isCreditApplied(payment)
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-600'
                            }`}
                          >
                            {isRefund(payment) ? 'REFUND' : isCreditApplied(payment) ? 'KREDIT' : tp.directionIn}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDateTime(payment.settled_at || payment.created_at)}
                          </span>
                        </div>
                      </td>

                      {/* Obligation label */}
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={`text-xs ${
                            isRefund(payment)
                              ? 'border-orange-200 text-orange-700 dark:text-orange-400'
                              : isCreditApplied(payment)
                                ? 'border-amber-300 text-amber-700 bg-amber-50'
                                : ''
                          }`}
                        >
                          {isRefund(payment)
                            ? `Refund: ${payment.obligation_label || 'Payment'}`
                            : isCreditApplied(payment)
                              ? 'Kredit Diterapkan'
                              : (payment.obligation_label
                                || payment.obligation_type?.replace(/_/g, ' ')
                                || tp.other)}
                        </Badge>
                      </td>

                      {/* Method */}
                      <td className="px-4 py-3 capitalize text-xs">
                        {payment.method?.replace(/_/g, ' ')}
                      </td>

                      {/* Signed Amount + credit sub-row */}
                      <td className={`px-4 py-3 text-right font-semibold tabular-nums ${
                        isRefund(payment)
                          ? 'text-orange-600'
                          : isFullyRefunded(payment)
                            ? 'line-through text-muted-foreground'
                            : isCreditApplied(payment)
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                      }`}>
                        {isRefund(payment)
                          ? `- ${formatCurrency(payment.amount)}`
                          : `+ ${formatCurrency(payment.amount)}`
                        }
                        {/* Credit remaining badge for overpaid payments */}
                        {hasCredit(payment) && (
                          <div className="text-[10px] text-amber-600 font-normal mt-0.5">
                            Kredit: {formatCurrency(payment.credit_remaining)}
                          </div>
                        )}
                      </td>

                      {/* Refund Action */}
                      {canRefund && (
                        <td className="px-4 py-3 text-right">
                          {isIncoming(payment) && (payment.refundable_remaining ?? 0) > 0 && onRefundPayment && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                              onClick={() => onRefundPayment(payment)}
                            >
                              <Undo2 className="w-3 h-3 mr-1" />
                              Refund
                            </Button>
                          )}
                          {isFullyRefunded(payment) && (
                            <span className="text-[10px] text-orange-500 font-medium">Fully Refunded</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Gateway Attempts ── */}
      {payment_attempts.length > 0 && (
        <Card>
          <CardHeader className="pb-3 border-b">
            <div className="flex items-center gap-2">
              <ServerCog className="w-5 h-5 text-muted-foreground" />
              <CardTitle className="text-lg">{t.sections.gatewayAttempts}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {payment_attempts.map((attempt, idx) => (
                <div key={attempt.id} className="text-sm p-3 border rounded-lg flex justify-between">
                  <div>
                    <div className="font-medium">
                      {ta.attempt} #{payment_attempts.length - idx}
                    </div>
                    <div className="text-xs text-muted-foreground">{attempt.gateway}</div>
                    {attempt.gateway_order_id && (
                      <div className="text-xs text-muted-foreground font-mono mt-1">
                        {ta.id} {attempt.gateway_order_id}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <Badge variant={getAttemptVariant(attempt.status || 'pending')}>
                      {(attempt.status || 'PENDING').toUpperCase()}
                    </Badge>
                    <div className="text-xs text-muted-foreground mt-1">
                      {formatDateTime(attempt.created_at)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
