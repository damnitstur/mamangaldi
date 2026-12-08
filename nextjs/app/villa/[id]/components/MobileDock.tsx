import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/app/lib/config';

interface VillaPricing {
  weekday?: number;
  friday?: number;
  weekend?: number;
  special?: number;
  currency?: string;
}

interface MobileDockProps {
  show: boolean;
  pricing?: VillaPricing;
  onBookNow: () => void;
}

export const MobileDock = ({ show, pricing, onBookNow }: MobileDockProps) => {
  const t = useTranslations('villa.pricing');
  const tCommon = useTranslations('villa');

  // Get display price (prioritize weekday, then weekend)
  const displayPrice = pricing?.weekday || pricing?.weekend || pricing?.special || 0;
  const currency = pricing?.currency || 'IDR';
  const hasValidPrice = displayPrice > 0;

  return (
    <div
      className={cn(
        'fixed bottom-0 left-0 right-0 bg-card rounded-t-xl border-y z-50 transition-transform duration-300',
        'md:hidden shadow-lg',
        show ? 'translate-y-0' : 'translate-y-full'
      )}
    >
      <div className="px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          {/* Price Section */}
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-foreground">
              {formatCurrency(displayPrice, 'id-ID', currency, true)}
            </span>
            {hasValidPrice && <span className="text-sm text-muted-foreground">/ {t('perNight')}</span>}
          </div>

          {/* Book Now Button */}
          <Button size="lg" onClick={onBookNow}>
            {tCommon('bookNow')}
          </Button>
        </div>
      </div>
    </div>
  );
};
