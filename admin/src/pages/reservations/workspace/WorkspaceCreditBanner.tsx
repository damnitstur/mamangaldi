import { useState } from 'react';
import { Coins, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CustomerCredit, WorkspaceBilling } from '@/api/ReservationApiClient';
import { formatCurrency } from './WorkspaceUtils';
import { ApplyCreditDialog } from './ApplyCreditDialog';

interface WorkspaceCreditBannerProps {
  reservationId: number;
  credit: CustomerCredit;
  billings: WorkspaceBilling[];
  onRefresh: () => void;
}

/**
 * Shows a prominent banner in the Financial Timeline when the customer has
 * unallocated credit remaining from an overpaid payment.
 *
 * Placement: Financial Timeline section, NOT the sidebar.
 * Credit is a financial state — it belongs with financial data.
 */
export function WorkspaceCreditBanner({
  reservationId,
  credit,
  billings,
  onRefresh,
}: WorkspaceCreditBannerProps) {
  const [showApplyDialog, setShowApplyDialog] = useState(false);

  if (credit.available <= 0) return null;

  return (
    <>
      {/* ── Credit Banner ────────────────────────────────────────────────── */}
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-0.5">
              <Coins className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="font-semibold text-amber-800 text-sm">
                Kredit Tersedia: {formatCurrency(credit.available)}
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                Customer membayar lebih dari tagihan. Sisa uang tersimpan sebagai kredit.
              </p>

              {/* Credit source list */}
              <div className="mt-2 space-y-1">
                {credit.payments_with_credit.map((p) => (
                  <div key={p.id} className="text-xs text-amber-700 flex items-center gap-2">
                    <span className="font-medium">Payment #{p.id}</span>
                    <span className="text-amber-500">·</span>
                    <span>{p.method.replace(/_/g, ' ')}</span>
                    {p.payer_name && (
                      <>
                        <span className="text-amber-500">·</span>
                        <span>{p.payer_name}</span>
                      </>
                    )}
                    <span className="text-amber-500">·</span>
                    <span className="font-semibold text-amber-800">
                      Kredit: {formatCurrency(p.credit_remaining)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 flex-shrink-0">
            <Button
              size="sm"
              variant="outline"
              className="border-amber-400 text-amber-800 hover:bg-amber-100 hover:text-amber-900 text-xs"
              onClick={() => setShowApplyDialog(true)}
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Gunakan ke Tagihan
            </Button>
          </div>
        </div>
      </div>

      {/* Apply Credit Dialog */}
      {showApplyDialog && (
        <ApplyCreditDialog
          reservationId={reservationId}
          credit={credit}
          billings={billings}
          open={showApplyDialog}
          onClose={() => setShowApplyDialog(false)}
          onSuccess={onRefresh}
        />
      )}
    </>
  );
}
