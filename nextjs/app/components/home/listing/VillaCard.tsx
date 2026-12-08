'use client';

import { useState, useEffect, useMemo, memo } from 'react';
import Image from 'next/image';
import { Villa } from '@/app/types/villa';
import { getImageUrl } from '@/app/lib/image-utils';
import { formatCurrency, USD_EXCHANGE_RATE, getCurrencyLocale, getExchangeRate } from '@/app/lib/config';
import { usePathname } from 'next/navigation';
import { useCurrency } from '@/app/context/CurrencyContext';
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ArrowUpRight,
  Star,
  Users,
  BedDouble,
  Bath,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

function useCountdown(targetDate: string | null | undefined) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    if (!targetDate) return;

    const target = new Date(targetDate).getTime();

    const update = () => {
      const now = Date.now();
      const diff = Math.max(0, target - now);

      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  return timeLeft;
}

const CountdownBlock = memo(function CountdownBlock({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center bg-linear-to-b from-background from-40% to-white/0 px-4 py-2 rounded">
      <span className="text-base/5 font-semibold tabular-nums">
        {String(value).padStart(2, '0')}
      </span>
      <span className="text-[9px] text-white uppercase tracking-wider">
        {label}
      </span>
    </div>
  );
});

const CountdownBlockMini = memo(function CountdownBlockMini({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex items-center gap-0.5 text-xs text-white">
      <span className="font-bold tabular-nums">
        {String(value).padStart(2, '0')}
      </span>
      <span className="text-[9px] opacity-65 font-medium">
        {label}
      </span>
    </div>
  );
});

const PreLaunchCountdown = memo(function PreLaunchCountdown({
  openingDate,
  locale,
}: {
  openingDate: string;
  locale: string;
}) {
  const countdown = useCountdown(openingDate);
  const t = useTranslations('villa');

  return (
    <div className="grid grid-cols-4 gap-1 mx-4">
      <CountdownBlock value={countdown.days} label={t('preLaunch.days')} />
      <CountdownBlock value={countdown.hours} label={t('preLaunch.hours')} />
      <CountdownBlock value={countdown.minutes} label={t('preLaunch.minutes')} />
      <CountdownBlock value={countdown.seconds} label={t('preLaunch.seconds')} />
    </div>
  );
});

function useVillaCardData(villa: Villa) {
  const pathname = usePathname();
  const segments = pathname?.split('/') || [];
  const locale = ['id', 'en', 'ar'].includes(segments[1]) ? segments[1] : 'id';

  const discount = useMemo(() => {
    const promos = villa.pricing?.discounts;
    if (!promos || promos.length === 0) return null;
    const promo = promos[0];
    const value = promo.discount_type === 'percentage' ? promo.discount_value : null;
    return {
      label: value ? `${value}% Off` : promo.name,
      endDate: promo.end_date,
      percentage: value,
    };
  }, [villa.pricing?.discounts]);

  const imageUrl = useMemo(() => {
    const thumb = villa.thumbnail || villa.media?.thumbnail || villa.media?.cover_image?.image_url;
    return getImageUrl(thumb, villa.id);
  }, [villa]);

  const displayPrice = villa.summaryPrice ?? villa.pricing?.weekday ?? 0;
  const originalPrice = villa.summaryOriginalPrice ?? null;
  const hasDiscount = originalPrice && originalPrice > displayPrice;

  const rawRating = (villa as any).info?.rating ?? villa.rating;
  const rating = rawRating ? parseFloat(String(rawRating)) : null;
  const rawReviewCount =
    (villa as any).info?.review_count ??
    (villa as any).info?.reviewCount ??
    (villa as any).reviewCount ??
    (villa as any).review_count ??
    null;
  const reviewCount = rawReviewCount && Number(rawReviewCount) > 0 ? Number(rawReviewCount) : null;

  return { locale, discount, imageUrl, displayPrice, originalPrice, hasDiscount, rating, reviewCount };
}

function RatingBadge({
  rating,
  reviewCount,
}: {
  rating: number | null;
  reviewCount?: number | null;
}) {
  if (!rating) return null;
  return (
    <div className="flex items-center gap-1 shrink-0">
      <Star className="w-3.5 h-3.5 fill-white text-white" />
      <span className="text-xs text-white/75 font-medium">{rating.toFixed(1)}</span>
      {reviewCount !== undefined && reviewCount !== null && reviewCount > 0 && (
        <span className="text-xs text-white/55">({reviewCount})</span>
      )}
    </div>
  );
}

function SpecsRow({ villa, className = 'text-white/75' }: { villa: Villa; className?: string }) {
  const t = useTranslations('villa.specs');
  return (
    <div className={`flex items-center gap-1 text-[10px] w-full truncate ${className}`}>
      <span className="flex items-center gap-1 shrink-0">
        <Users className="w-3 h-3" />
        {villa.capacity || 0} {t('people')}
      </span>
      <span className="shrink-0">•</span>
      <span className="flex items-center gap-1 shrink-0">
        <BedDouble className="w-3 h-3" />
        {villa.bedrooms || 0} {t('bedroom')}
      </span>
      <span className="shrink-0">•</span>
      <span className="flex items-center gap-1 shrink-0">
        <Bath className="w-3 h-3" />
        {villa.bathrooms || 0} {t('bathroom')}
      </span>
    </div>
  );
}

function PriceDisplay({
  displayPrice,
  originalPrice,
  hasDiscount,
  locale = 'id',
}: {
  displayPrice: number;
  originalPrice: number | null;
  hasDiscount: boolean | number | null;
  locale?: string;
}) {
  const { currency } = useCurrency();
  const t = useTranslations('villa');
  const rate = getExchangeRate(currency);
  const convertedDisplay = displayPrice / rate;
  const convertedOriginal = originalPrice ? originalPrice / rate : null;
  const finalLocale = getCurrencyLocale(locale, currency);

  return (
    <div className="flex items-baseline gap-2" suppressHydrationWarning>
      {hasDiscount && convertedOriginal && (
        <span className="text-xs line-through text-destructive" suppressHydrationWarning>
          {formatCurrency(convertedOriginal, finalLocale, currency)}
        </span>
      )}
      <span className={`text-sm font-semibold ${hasDiscount ? 'text-white' : 'text-white'}`} suppressHydrationWarning>
        {formatCurrency(convertedDisplay, finalLocale, currency)}
        <span className="text-xs font-normal text-white">/{t('pricing.perNight')}</span>
      </span>
    </div>
  );
}

function VillaCardFeatured({ villa }: { villa: Villa }) {
  const { locale, discount, imageUrl, displayPrice, originalPrice, hasDiscount, rating, reviewCount } =
    useVillaCardData(villa);
  const t = useTranslations('villa');

  const openingDate = (villa as any).opening_date ?? null;
  const isPreLaunch = !!openingDate && new Date(openingDate).getTime() > Date.now();

  const openingDateLabel = useMemo(() => {
    if (!openingDate) return null;
    const d = new Date(openingDate);
    return d.toLocaleDateString(locale === 'id' ? 'id-ID' : locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US', {
      day: 'numeric',
      month: 'short',
    });
  }, [openingDate, locale]);

  if (isPreLaunch) {
    const { currency } = useCurrency();
    const rate = getExchangeRate(currency);
    const finalLocale = getCurrencyLocale(locale, currency);
    const formattedPrice = formatCurrency(displayPrice / rate, finalLocale, currency, false);

    const tagline = locale === 'id'
      ? `Kapasitas ${villa.capacity || 0} Orang • Mulai ${formattedPrice}`
      : locale === 'ar'
        ? `السعة ${villa.capacity || 0} شخص • يبدأ من ${formattedPrice}`
        : `Capacity ${villa.capacity || 0} Guests • From ${formattedPrice}`;

    return (
      <Link href={`/villa/${villa.slug}`} className="block group w-full">
        <Card size="sm" className="relative bg-[#f2f4f5] dark:bg-card w-full h-[200px] overflow-hidden group border-0">
          <Image
            src={imageUrl}
            alt={villa.name}
            fill
            priority
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/fallback.webp';
            }}
          />
          {discount && (
            <div className="absolute top-3 start-3 z-20">
              <Badge className="bg-green-600 text-white border-0 rounded-none ticket-cutout px-3 py-0.5 text-[10px] font-semibold">
                {discount.label}
              </Badge>
            </div>
          )}
          <div className="absolute top-3 end-3 z-20">
            <Badge className="bg-primary text-primary-foreground border-0 rounded-none px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
              {t('preLaunch.new')}
            </Badge>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 z-20">
            <p className="text-xs font-semibold tracking-wider bg-background text-center p-2 w-full">
              {t('preLaunch.opening')} {openingDateLabel}
            </p>

            <PreLaunchCountdown openingDate={openingDate} locale={locale} />

            <div className='relative w-full -mx-8 z-50 py-2 flex items-center before:absolute -skew-2 before:w-full before:h-full before:bg-rose-600 before:-z-1'>
              <p className="text-xs relative font-semibold tracking-wide text-white truncate w-full text-center">
                {tagline}
              </p>
            </div>
          </div>
          <div className="absolute bottom-3 inset-x-4 z-20 text-center">
            <span className="text-sm font-bold text-white tracking-wide uppercase truncate block">
              {villa.name}
            </span>
          </div>
        </Card>
      </Link>
    );
  }

  return (
    <Link href={`/villa/${villa.slug}`} className="block group w-full">
      <Card size="sm" className="relative h-[200px] gap-0 py-0 overflow-hidden">
        {discount && (
          <div className="absolute top-3 start-3 z-10">
            <Badge className="bg-green-600 text-white border-0 rounded-none ticket-cutout px-4">
              {discount.label}
            </Badge>
          </div>
        )}
        <div className="absolute top-3 end-3 z-10">
          <span
            aria-hidden="true"
            className="flex items-center aspcet-square justify-center rounded-full w-7 h-7 bg-black/15 text-white group-hover:bg-black/20 transition-colors"
          >
            <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
          </span>
        </div>
        <div className="relative w-full h-full bg-muted flex items-center justify-center overflow-hidden">
          <Image
            src={imageUrl}
            alt={villa.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/fallback.webp';
            }}
          />
        </div>
        <div className='absolute w-full bottom-0 left-1/2 -translate-x-1/2 px-2 lg:px-2 py-2 lg:py-4'>
          <div className='bg-black/15 w-full p-2 rounded-xl'>
            <div className="flex items-center justify-between w-full pb-2.5">
              <CardTitle className="text-base font-bold text-white truncate">{villa.name}</CardTitle>
              <RatingBadge rating={rating} reviewCount={reviewCount} />
            </div>
            <SpecsRow villa={villa} />
            <PriceDisplay
              displayPrice={displayPrice}
              originalPrice={originalPrice}
              hasDiscount={hasDiscount}
              locale={locale}
            />
          </div>
        </div>
      </Card>
    </Link>
  );
}

function VillaCardCompact({ villa }: { villa: Villa }) {
  const { locale, discount, imageUrl, displayPrice, originalPrice, hasDiscount, rating, reviewCount } =
    useVillaCardData(villa);

  return (
    <Link href={`/villa/${villa.slug}`} className="block group w-full">

      <Card size="sm" className="gap-0 py-0 overflow-hidden aspect-square relative w-full ">
        <div className="relative w-full h-full bg-muted flex items-center justify-center overflow-hidden">
          <Image
            src={imageUrl}
            alt={villa.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/fallback.webp';
            }}
          />
        </div>
        {discount && (
          <div className="absolute top-2 start-2 z-10">
            <Badge className="bg-green-600 text-white border-0 rounded-none ticket-cutout px-3 text-[10px]">
              {discount.label}
            </Badge>
          </div>
        )}

        <div className="absolute top-2 end-2 z-10">
          <span
            aria-hidden="true"
            className="flex items-center justify-center aspect-square rounded-full w-7 h-7 bg-black/15 text-white group-hover:bg-black/20 transition-colors"
          >
            <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
          </span>
        </div>
        <div className='absolute bottom-0 w-full p-2'>
          <div className='bg-black/15 p-2 rounded-xl'>
            <div className="flex items-center justify-between w-full pb-4">
              <CardTitle className="text-sm font-bold text-white truncate">{villa.name}</CardTitle>
              <RatingBadge rating={rating} reviewCount={reviewCount} />
            </div>
            <SpecsRow villa={villa} />
            <PriceDisplay
              displayPrice={displayPrice}
              originalPrice={originalPrice}
              hasDiscount={hasDiscount}
              locale={locale}
            />
          </div>
        </div>
      </Card>
    </Link>

  );
}

interface VillaCardProps {
  villa: Villa;
  variant?: 'featured' | 'compact';
}

const VillaCard = memo(function VillaCard({ villa, variant = 'featured' }: VillaCardProps) {
  if (variant === 'compact') {
    return <VillaCardCompact villa={villa} />;
  }
  return <VillaCardFeatured villa={villa} />;
});

export default VillaCard;
