/**
 * WorkspaceObligationsCard
 *
 * READ-ONLY payment phases visualization.
 * No action buttons here — obligations are internal accounting.
 * The billing action center is in WorkspaceBillingsCard.
 */

import { WorkspaceObligation, WorkspaceInvoice } from '@/api/ReservationApiClient';
import { Calendar, CheckCircle, CircleDashed } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate } from './WorkspaceUtils';

interface WorkspaceObligationsCardProps {
  obligations: WorkspaceObligation[];
  invoice: WorkspaceInvoice | null;
  t: any; // i18n titles
}

export function WorkspaceObligationsCard({ obligations, invoice, t }: WorkspaceObligationsCardProps) {
  const activePriority = obligations
    .filter(o => o.status !== 'fulfilled')
    .sort((a, b) => a.priority - b.priority)[0]?.priority;

  return (
    <Card>
      <CardHeader className="pb-3 border-b">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-muted-foreground" />
          <CardTitle className="text-lg">Tahapan Pembayaran</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        {obligations.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">{t.paymentPlan.empty}</div>
        ) : (
          <div className="space-y-4">
            {obligations.map((obl) => {
              const remaining    = Math.max(0, obl.target_amount - obl.paid_amount);
              const pct          = obl.target_amount > 0
                ? Math.min(100, Math.round((obl.paid_amount / obl.target_amount) * 100))
                : 0;
              const isDownstream = obl.status !== 'fulfilled' && obl.priority > (activePriority ?? 999);
              const allocPayments = (obl as any).allocated_payments ?? [];

              return (
                <div key={obl.id} className="rounded-lg border overflow-hidden">
                  {/* Header */}
                  <div className="p-4 flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`flex items-center justify-center w-8 h-8 rounded-full border ${
                        obl.status === 'fulfilled' ? 'bg-green-50 border-green-200' :
                        obl.status === 'partial'   ? 'bg-amber-50 border-amber-200' :
                        obl.status === 'overdue'   ? 'bg-red-50 border-red-200' :
                        'bg-muted border-border'
                      }`}>
                        {obl.status === 'fulfilled'
                          ? <CheckCircle className="w-4 h-4 text-green-600" />
                          : <CircleDashed className="w-4 h-4 text-muted-foreground" />}
                      </div>
                      <div>
                        <h4 className="font-semibold">{(obl as any).label || obl.type.replace(/_/g, ' ')}</h4>
                        {obl.due_date && (
                          <p className="text-xs text-muted-foreground mt-0.5">Batas pembayaran: {formatDate(obl.due_date)}</p>
                        )}
                      </div>
                    </div>
                    <Badge variant={
                      obl.status === 'fulfilled' ? 'default' :
                      obl.status === 'partial'   ? 'secondary' :
                      obl.status === 'overdue'   ? 'destructive' : 'outline'
                    }>
                      {obl.status === 'fulfilled' ? '✓ LUNAS' : (obl.status || 'pending').toUpperCase()}
                    </Badge>
                  </div>

                  {/* Financials + progress */}
                  <div className="px-4 pb-4 space-y-3">
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground">Target</p>
                        <p className="font-medium">{formatCurrency(obl.target_amount)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Terbayar</p>
                        <p className="font-medium">{formatCurrency(obl.paid_amount)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Sisa</p>
                        <p className="font-semibold text-primary">{formatCurrency(remaining)}</p>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            pct >= 100 ? 'bg-green-500' : pct > 0 ? 'bg-amber-500' : 'bg-muted'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-10 text-right">{pct}%</span>
                    </div>

                    {/* Allocated payment history */}
                    {allocPayments.length > 0 && (
                      <div className="pt-2 border-t space-y-1">
                        <p className="text-xs font-medium text-muted-foreground">Riwayat Pembayaran:</p>
                        {allocPayments.map((ap: any) => (
                          <div key={ap.id} className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>• {formatDate(ap.settled_at)} — {(ap.method || '').replace(/_/g, ' ')}</span>
                            <span className="font-medium text-foreground">{formatCurrency(ap.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Soft-lock indicator */}
                    {isDownstream && obl.paid_amount === 0 && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2">
                        <CircleDashed className="w-3.5 h-3.5" />
                        <span>
                          Menunggu {obligations.find(o => o.priority === activePriority)?.label || 'kewajiban sebelumnya'} selesai
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
