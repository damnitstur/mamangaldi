'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Villa } from '@/app/types/villa';
import { formatCurrency, getAmenityLabel, USD_EXCHANGE_RATE, getCurrencyLocale, getExchangeRate } from '@/app/lib/config';
import { getImageUrl } from '@/app/lib/image-utils';
import { useCurrency } from '@/app/context/CurrencyContext';
import { BookingButton } from '@/app/components/forms/BookingButton';
import { useBookingForm } from '@/app/components/forms/useBookingForm';
import dynamic from 'next/dynamic';
const BookingForm = dynamic(() => import('@/app/components/forms/BookingForm'), {
  ssr: false,
});
import { Heart, MapPin, Star, Bed, Bath, Users, Tag, Share2, Waves, Mic, Mountain } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTranslations } from 'next-intl';
import { calcNightPrice, calcDiscountPercent, formatPriceFull } from '@/app/lib/pricing-calculator';
import { useWishlist } from '@/app/context/WishlistContext';

interface VillaCardProps {
  villa: Villa;
  variant?: 'card' | 'list';
  priceType?: 'weekday' | 'friday' | 'weekend';
}

export default function VillaCard({ villa, variant = 'card', priceType = 'weekday' }: VillaCardProps) {
  const pathname = usePathname();
  const segments = pathname?.split('/') || [];
  const locale = ['id', 'en', 'ar'].includes(segments[1]) ? segments[1] : 'id';
  const { currency } = useCurrency();

  const formatPrice = (price: number | undefined | null | string) => {
    const numPrice = price === undefined || price === null ? null : Number(price);
    if (numPrice === null || numPrice === undefined || isNaN(numPrice) || numPrice === 0) {
      return 'Ask Admin';
    }
    const rate = getExchangeRate(currency);
    const convertedPrice = numPrice / rate;
    const finalLocale = getCurrencyLocale(locale, currency);
    return formatCurrency(convertedPrice, finalLocale, currency, false);
  };

  const isValidPrice = (price: number | undefined | null | string): boolean => {
    const numPrice = price === undefined || price === null ? null : Number(price);
    if (numPrice === null || numPrice === undefined || isNaN(numPrice)) return false;
    return numPrice > 0;
  };
  const {
    isBookingFormOpen,
    bookingFormMode,
    preselectedVilla,
    openBookingForm,
    closeBookingForm,
  } = useBookingForm();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const isFavorite = isInWishlist(villa.slug);
  const t = useTranslations('villa');
  const getPrice = () => {
    switch (priceType) {
      case 'friday':
        return villa.pricing?.friday ?? 0;
      case 'weekend':
        return villa.pricing?.weekend ?? 0;
      case 'weekday':
      default:
        return villa.pricing?.weekday ?? 0;
    }
  };

  const rawSummary = Number(villa.summaryPrice ?? 0);
  const rawSummaryOrig = Number(villa.summaryOriginalPrice ?? 0);
  const currentPrice = rawSummary > 0 ? rawSummary : getPrice();
  const originalPrice = rawSummaryOrig > 0 ? rawSummaryOrig : getPrice();
  const hasDiscount = rawSummary > 0 && rawSummaryOrig > 0 && rawSummary < rawSummaryOrig;

  const getAmenityList = () => {
    if (!villa.amenities || typeof villa.amenities !== 'object') {
      return [];
    }
    return Object.entries(villa.amenities)
      .filter(([_, value]) => value)
      .map(([key, _]) => getAmenityLabel(key))
      .slice(0, 3);
  };

  const imageUrl =
    villa.thumbnail || villa.media?.thumbnail || villa.media?.cover_image?.image_url || villa.media?.gallery?.[0];
  const location = villa.location?.maps_text || '';
  const villaId = villa.id;

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const url = typeof window !== 'undefined'
      ? `${window.location.origin}/villa/${villa.slug}`
      : `/villa/${villa.slug}`;

    const shareData = {
      title: villa.name || 'Mamang Aldi',
      text: villa.description || `Sewa ${villa.name} di Mamang Aldi Puncak!`,
      url,
    };

    try {
      if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        alert('Link villa berhasil disalin ke clipboard!');
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(url);
          alert('Link villa berhasil disalin ke clipboard!');
        } catch {
        }
      }
    }
  };

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist({
      id: villa.id,
      slug: villa.slug,
      name: villa.name,
      thumbnail: villa.thumbnail,
      capacity: villa.capacity,
      price: currentPrice,
    });
  };

  const getPills = () => {
    const pills: Array<{ id: string; icon: React.ComponentType<{ className?: string }>; label: string }> = [];

    if (isValidPrice(currentPrice)) {
      pills.push({
        id: 'price',
        icon: Tag,
        label: formatPrice(currentPrice),
      });
    }

    if (villa.capacity) {
      pills.push({
        id: 'capacity',
        icon: Users,
        label: `${villa.capacity} orang`,
      });
    }

    if (villa.bedrooms) {
      pills.push({
        id: 'bedrooms',
        icon: Bed,
        label: `${villa.bedrooms} kamar`,
      });
    }

    const am = typeof villa.amenities === 'object' && villa.amenities !== null ? (villa.amenities as any) : {};

    if (
      am.private_pool ||
      am.kolam_renang ||
      am.swimming_pool ||
      Object.keys(am).some((k) => k.includes('pool') || k.includes('kolam'))
    ) {
      pills.push({
        id: 'pool',
        icon: Waves,
        label: 'Private Pool',
      });
    }

    if (am.karaoke) {
      pills.push({
        id: 'karaoke',
        icon: Mic,
        label: 'Karaoke',
      });
    }

    if (am.biliard || am.billiard) {
      pills.push({
        id: 'billiard',
        icon: Star,
        label: 'Billiard',
      });
    }

    if (villa.location?.pemandangan || am.mountain_view) {
      pills.push({
        id: 'view',
        icon: Mountain,
        label: villa.location?.pemandangan || 'Mountain View',
      });
    }

    if (am.rooftop) {
      pills.push({
        id: 'rooftop',
        icon: Mountain,
        label: 'Rooftop',
      });
    }

    if (am.alat_bbq) {
      pills.push({
        id: 'bbq',
        icon: Tag,
        label: 'Alat BBQ',
      });
    }

    if (am.wifi) {
      pills.push({
        id: 'wifi',
        icon: Tag,
        label: 'Wi-Fi',
      });
    }

    return pills;
  };

  // List View (Editorial Card matching bottom section of listing design.png)
  if (variant === 'list') {
    return (
      <article className="group border-b overflow-hidden p-6 sm:p-8  hover:border-foreground/30 transition-all">
        <Link href={`/villa/${villa.slug}`} className="block">
          <div className="flex flex-col gap-5">
            {/* Header: Title, Location on Left, Native Share & Black Heart on Right */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="text-xl font-bold text-foreground tracking-tight group-hover:text-primary transition-colors truncate">
                  {villa.name}
                </h3>
                {location && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5 truncate">
                    <MapPin className="w-4 h-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{location}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleShare}
                  aria-label={`Bagikan ${villa.name}`}
                  className="size-10 sm:size-11 rounded-full shadow-xs"
                >
                  <Share2 className="w-4 h-4" />
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleToggleFavorite}
                  aria-label={`Simpan ${villa.name}`}
                  className="size-10 sm:size-11 rounded-full"
                >
                  <Heart
                    className={`w-5 h-5 transition-colors ${isFavorite ? 'fill-red-500 text-red-500' : ''
                      }`}
                  />
                </Button>
              </div>
            </div>

            {/* Description Text */}
            {villa.description && (
              <p className="text-xs leading-relaxed text-muted-foreground line-clamp-3">
                {villa.description}
              </p>
            )}

            {/* Bottom Specs Row (Single Row Horizontal Scrollable Flex) */}
            <div
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className="pt-4 border-t border-border flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium text-foreground/90 overflow-x-auto flex-nowrap scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              {getPills().map((pill) => {
                const Icon = pill.icon;
                return (
                  <div key={pill.id} className="shrink-0 whitespace-nowrap flex items-center gap-1.5">
                    <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span>{pill.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Link>

        {/* Booking Form */}
        {isBookingFormOpen && (
          <BookingForm
            isOpen={isBookingFormOpen}
            onClose={closeBookingForm}
            mode={bookingFormMode}
            preselectedVilla={preselectedVilla}
          />
        )}
      </article>
    );
  }

  // Card View (Immersive Image Card matching top section of listing design.png)
  return (
    <article className="group flex flex-col">
      <Link href={`/villa/${villa.slug}`} className="block">
        <div className="relative aspect-[4/5] bg-muted rounded-xl overflow-hidden shadow-xs">
          {imageUrl ? (
            <Image
              src={getImageUrl(imageUrl, villaId)}
              alt={villa.name}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 50vw"
              className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              unoptimized={!imageUrl.startsWith('/')}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-muted">
              <span className="text-sm">Mamang Aldi</span>
            </div>
          )}

          {/* Top Gradient Scrim for Header */}
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 via-black/40 to-transparent pointer-events-none" />

          {/* Bottom Gradient Scrim for Badges */}
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />

          {/* Top Overlay Bar: Title, Location on Left, Native Share & Heart on Right */}
          <div className="absolute top-0 inset-x-0 p-4 flex items-start justify-between z-10 gap-3">
            <div className="flex-1 min-w-0 pr-2">
              <h3 className="text-sm font-bold text-white tracking-tight leading-snug drop-shadow-xs truncate">
                {villa.name}
              </h3>
              {location && (
                <div className="flex items-center gap-1 text-xs text-white/75 mt-1 truncate">
                  <MapPin className="w-3.5 h-3.5 shrink-0 " />
                  <span className="truncate">{location}</span>
                </div>
              )}
            </div>

            {/* Actions: Native Share & Heart */}
            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="blur"
                size="icon-sm"
                onClick={handleShare}
                aria-label={`Bagikan ${villa.name}`}
              >
                <Share2 className="text-white" />
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                onClick={handleToggleFavorite}
                aria-label={`Simpan ${villa.name}`}
              >
                <Heart
                  className={`transition-colors ${isFavorite ? 'fill-red-500 text-red-500' : 'text-neutral-800'
                    }`}
                />
              </Button>
            </div>
          </div>

          {/* Bottom Overlay Bar: White Pill Badges (Single Row Horizontal Scrollable Flex) */}
          <div
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="absolute bottom-0 inset-x-0 px-4 py-5 z-10 flex items-center gap-2 overflow-x-auto flex-nowrap scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {getPills().map((pill) => {
              const Icon = pill.icon;
              return (
                <span
                  key={pill.id}
                  className="shrink-0 whitespace-nowrap inline-flex items-center border !border-white/45 gap-1.5 bg-white/0 text-white rounded-full px-2.5 py-1.5 text-xs transition-transform hover:scale-105"
                >
                  <Icon className="w-3.5 h-3.5 text-white shrink-0" />
                  <span>{pill.label}</span>
                </span>
              );
            })}
          </div>
        </div>
      </Link>

      {/* Booking Form */}
      {isBookingFormOpen && (
        <BookingForm
          isOpen={isBookingFormOpen}
          onClose={closeBookingForm}
          mode={bookingFormMode}
          preselectedVilla={preselectedVilla}
        />
      )}
    </article>
  );
}
