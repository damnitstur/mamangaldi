'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getImageUrl } from '@/app/lib/image-utils';
import { formatCurrency, USD_EXCHANGE_RATE, getCurrencyLocale, getExchangeRate } from '@/app/lib/config';
import { useCurrency } from '@/app/context/CurrencyContext';
import { Clock, Star, MapPin } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export interface DiscountCard {
  id: string;
  name: string;
  slug: string;
  thumbnail: string | null;
  discountKey: string;
  discountPercent: number;
  discountType: string;
  discountEndDate: Date;
  discountStartDate: Date;
  originalPrice: number;
  discountedPrice: number;
}

interface DiscountVillaListingProps {
  discountCards: DiscountCard[];
  currentTime: number;
  isMounted: boolean;
  locale?: string;
}

export default function DiscountVillaListing({
  discountCards,
  currentTime,
  isMounted,
  locale: propLocale
}: DiscountVillaListingProps) {
  const pathname = usePathname();
  const segments = pathname?.split('/') || [];
  const locale = propLocale || (['id', 'en', 'ar'].includes(segments[1]) ? segments[1] : 'id');
  const t = useTranslations('discount');
  const { currency } = useCurrency();
  const rate = getExchangeRate(currency);
  const finalLocale = getCurrencyLocale(locale, currency);

  // 'ar-SA' uses Islamic/Hijri calendar on Node.js but Gregorian on browsers.
  // Use 'ar-SA-u-ca-gregory' to force Gregorian on both sides.
  const getDateLocale = (loc: string) =>
    loc === 'id' ? 'id-ID' :
    loc === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US';

  if (discountCards.length === 0) {
    return null;
  }

  return (
    <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-6 overflow-x-auto pb-4 md:pb-0 scrollbar-hide snap-x snap-mandatory md:snap-none -mx-4 px-4 md:mx-0 md:px-0">
      {discountCards.map((villa, index) => {
        // Calculate time left using client-side currentTime
        const timeLeft = Math.ceil((villa.discountEndDate.getTime() - currentTime) / (1000 * 60 * 60 * 24));
        const displayTimeLeft = timeLeft > 0 ? timeLeft : 0;

        // First 2 images get priority for LCP optimization
        const isPriority = index < 2;

        return (
          <Card key={villa.discountKey || `${villa.id}_${index}`} className="group overflow-hidden pt-0 hover:shadow-xl transition-shadow border-2 border-border hover:border-foreground/50 flex-shrink-0 w-[280px] md:w-auto snap-start md:snap-none">
            <div className="relative">
              {/* Discount Badge */}
              <div className="absolute top-3 left-3 z-10">
                <Badge className="bg-foreground text-background font-bold px-3 py-1">
                  -{villa.discountPercent}%
                </Badge>
              </div>

              {/* Time Left Badge */}
              <div className="absolute top-3 right-3 z-10">
                <Badge variant="secondary" className="bg-background/90 text-foreground font-semibold border border-border">
                  <Clock className="w-3 h-3 mr-1" />
                  {isMounted ? `${displayTimeLeft}h` : '—'}
                </Badge>
              </div>

              {/* Villa Image */}
              <div className="relative h-48 overflow-hidden">
                {(() => {
                  const imgUrl = getImageUrl(villa.thumbnail);
                  return (
                    <Image
                      src={imgUrl}
                      alt={villa.name}
                      fill
                      sizes="(max-width: 768px) 280px, (max-width: 1200px) 50vw, 25vw"
                      priority={isPriority}
                      quality={75}
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      unoptimized={!imgUrl.startsWith('/')}
                    />
                  );
                })()}
              </div>
            </div>

            <CardContent className="p-4">
              {/* Villa Info */}
              <h3 className="font-bold text-lg text-foreground mb-2 line-clamp-1">
                {villa.name}
              </h3>

              <div className="flex items-center gap-2 text-muted-foreground mb-3">
                <MapPin className="w-4 h-4" />
                <span className="text-sm line-clamp-1">{t('locationAvailable')}</span>
              </div>

              <div className="flex items-center gap-1 mb-3">
                <Star className="w-4 h-4 fill-foreground text-foreground" />
                <span className="text-sm font-medium text-foreground">4.8</span>
                <span className="text-sm text-muted-foreground">(124 {t('reviews')})</span>
              </div>

              {/* Pricing */}
              <div className="space-y-1 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-foreground">
                    {formatCurrency(villa.discountedPrice / rate, finalLocale, currency, true)}
                  </span>
                  {villa.originalPrice && villa.originalPrice > 0 && (
                    <span className="text-sm text-muted-foreground line-through">
                      {formatCurrency(villa.originalPrice / rate, finalLocale, currency, false)}
                    </span>
                  )}
                </div>
                {/* Display discount date range */}
                {villa.discountStartDate && villa.discountEndDate && (() => {
                  const startDate = new Date(villa.discountStartDate);
                  const endDate = new Date(villa.discountEndDate);

                  // Check if it's a single day discount
                  const isSingleDay = startDate.toDateString() === endDate.toDateString();

                  if (isSingleDay) {
                    // Single day: "15 Nov 2025"
                    return (
                      <p className="text-xs text-muted-foreground">
                        {t('validFrom')} {endDate.toLocaleDateString(getDateLocale(locale), {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </p>
                    );
                  } else {
                    // Date range: "15 Nov - 20 Nov 2025"
                    const startYear = startDate.getFullYear();
                    const endYear = endDate.getFullYear();
                    const sameYear = startYear === endYear;

                    return (
                      <p className="text-xs text-muted-foreground">
                         {startDate.toLocaleDateString(getDateLocale(locale), {
                          day: 'numeric',
                          month: 'short',
                          ...(sameYear ? {} : { year: 'numeric' })
                        })} - {endDate.toLocaleDateString(getDateLocale(locale), {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </p>
                    );
                  }
                })()}
                {!villa.discountStartDate && villa.discountEndDate && (
                  <p className="text-xs text-muted-foreground">
                    {t('validUntil')} {new Date(villa.discountEndDate).toLocaleDateString(getDateLocale(locale), {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <Button asChild className="w-full bg-foreground text-background hover:bg-foreground/90">
                  <Link href={`/villa/${villa.slug || villa.id}`}>
                    {t('bookNow')}
                  </Link>
                </Button>
                <Button variant="outline" size="sm" className="w-full text-xs" asChild>
                  <Link href={`/villa/${villa.slug || villa.id}`}>
                    {t('viewDetails')}
                  </Link>
                </Button>
              </div>

              {/* Urgency Message */}
              <p className="text-xs text-foreground text-center mt-2 font-medium">
                {t('save')} {formatCurrency(((villa.originalPrice || 0) - (villa.discountedPrice || 0)) / rate, finalLocale, currency, false)}!
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

