import React from 'react';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '../utils/formatters';
import { VillaPricing as VillaPricingType } from '../types/villa';
import { calcNightPrice } from '@/app/lib/pricing-calculator';
import { CalendarDays, Tag } from 'lucide-react';

interface VillaPricingProps {
  pricing: VillaPricingType;
  onBookNow: () => void;
}

const VillaPricing: React.FC<VillaPricingProps> = ({ pricing, onBookNow }) => {
  const t = useTranslations('villa.pricing');
  const tCommon = useTranslations('villa');
  const params = useParams();
  const locale = params?.locale || 'en';

  const { weekday, weekend, friday, special, currency = 'IDR' } = pricing;
  const discounts = (pricing as any).discounts || [];
  const pricingRules = (pricing as any).pricing_rules || [];

  const pricingData = { weekday: weekday || 0, friday: friday || 0, weekend: weekend || 0 };

  const getDayPrice = (type: 'weekday' | 'friday' | 'weekend') => {
    let mockDate = new Date();
    if (type === 'friday') {
      while (mockDate.getDay() !== 5) mockDate.setDate(mockDate.getDate() + 1);
    } else if (type === 'weekend') {
      while (mockDate.getDay() !== 6) mockDate.setDate(mockDate.getDate() + 1);
    } else {
      while (mockDate.getDay() === 5 || mockDate.getDay() === 6) mockDate.setDate(mockDate.getDate() + 1);
    }
    return calcNightPrice(pricingData, discounts, mockDate, pricingRules);
  };

  const prices = [
    { label: t('weekdayPrice'), priced: getDayPrice('weekday'), type: 'weekday' },
    { label: t('fridayPrice'), priced: getDayPrice('friday'), type: 'friday' },
    { label: t('weekendPrice'), priced: getDayPrice('weekend'), type: 'weekend' },
  ].filter((p) => p.priced.base > 0);

  const todayPriced = calcNightPrice(pricingData, discounts, new Date(), pricingRules);
  const displayPrice = todayPriced.final;
  const hasValidPrice = displayPrice > 0;

  return (
    <Card size="sm" className="shadow-lg border-border/80">
      <CardHeader className="pb-3">
        {/* Main price display */}
        <div className="flex flex-col gap-0.5">
          {todayPriced.hasDiscount && (
            <span className="text-xs text-muted-foreground line-through">
              {formatCurrency(todayPriced.adjusted, currency, false)}
            </span>
          )}
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold tracking-tight">
              {hasValidPrice ? formatCurrency(displayPrice, currency, false) : 'Hubungi Admin'}
            </span>
            {hasValidPrice && (
              <span className="text-sm text-muted-foreground font-normal">
                / {t('perNight')}
              </span>
            )}
          </div>
          {todayPriced.hasDiscount && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
              <Tag className="w-3 h-3" />
              Harga sudah termasuk diskon
            </span>
          )}
        </div>

        {/* Price breakdown table */}
        {prices.length > 1 && (
          <>
            <Separator className="mt-3 mb-2" />
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 mb-2">
                <CalendarDays className="w-3.5 h-3.5" />
                Rincian harga per malam
              </p>
              {prices.map((price) => (
                <div key={price.type} className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">{price.label}</span>
                  <div className="flex flex-col items-end">
                    {price.priced.hasDiscount && (
                      <span className="text-[10px] text-muted-foreground/60 line-through">
                        {formatCurrency(price.priced.adjusted, currency, false)}
                      </span>
                    )}
                    <span className="font-semibold">
                      {formatCurrency(price.priced.final, currency, false)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardHeader>

      <CardContent className="pt-0">
        <Button
          size="default"
          className="w-full font-semibold"
          onClick={onBookNow}
        >
          {tCommon('bookNow')}
        </Button>
        <p className="text-xs text-muted-foreground text-center mt-2">
          Belum dikenakan biaya apapun
        </p>
      </CardContent>
    </Card>
  );
};

export default React.memo(VillaPricing);
