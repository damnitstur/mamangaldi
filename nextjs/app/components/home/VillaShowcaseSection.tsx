'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Villa } from '@/app/types/villa';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Users,
  Star,
  Filter,
  RotateCcw,
} from 'lucide-react';
import { formatPriceFull } from '@/app/lib/pricing-calculator';
import { useWishlist } from '@/app/context/WishlistContext';
import { cn } from '@/lib/utils';

function getVillaPriceData(villa: Villa) {
  const weekdayPrice = Number(villa.pricing?.weekday ?? 0);
  const rawSummary = Number(villa.summaryPrice ?? 0);
  const rawSummaryOrig = Number(villa.summaryOriginalPrice ?? 0);

  const currentPrice = rawSummary > 0 ? rawSummary : weekdayPrice;
  const originalPrice = rawSummaryOrig > 0 ? rawSummaryOrig : weekdayPrice;

  // Check discount promos
  const promo = villa.pricing?.discounts?.[0];
  let discountPercent = 0;

  if (rawSummary > 0 && rawSummaryOrig > rawSummary) {
    discountPercent = Math.round(((rawSummaryOrig - rawSummary) / rawSummaryOrig) * 100);
  } else if (promo?.discount_type === 'percentage' && promo.discount_value) {
    discountPercent = Number(promo.discount_value);
  }

  const hasDiscount = discountPercent > 0;
  const effectiveOriginal =
    hasDiscount && originalPrice <= currentPrice
      ? Math.round(currentPrice / (1 - discountPercent / 100))
      : originalPrice;

  return {
    currentPrice,
    originalPrice: effectiveOriginal,
    hasDiscount,
    discountPercent,
  };
}

interface VillaShowcaseSectionProps {
  villas: Villa[];
  botFilter?: {
    active: boolean;
    capacity: number;
    availableVillaIds: string[];
  };
  onClearBotFilter?: () => void;
}

export default function VillaShowcaseSection({
  villas,
  botFilter,
  onClearBotFilter,
}: VillaShowcaseSectionProps) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [selectedCapacity, setSelectedCapacity] = useState<string>('all');
  const [selectedBedrooms, setSelectedBedrooms] = useState<string>('all');

  const filteredVillas = useMemo(() => {
    return villas.filter((villa) => {
      if (villa.isActive === false) return false;

      // Bot filter priority
      if (botFilter?.active) {
        if ((villa.capacity || 0) < botFilter.capacity) return false;
        if (
          botFilter.availableVillaIds.length > 0 &&
          !botFilter.availableVillaIds.includes(String(villa.id))
        ) {
          return false;
        }
      }

      // Capacity filter
      if (selectedCapacity === 'family') {
        if ((villa.capacity || 0) > 15) return false;
      } else if (selectedCapacity === 'medium') {
        if ((villa.capacity || 0) < 16 || (villa.capacity || 0) > 25) return false;
      } else if (selectedCapacity === 'large') {
        if ((villa.capacity || 0) < 26) return false;
      }

      // Bedrooms filter
      if (selectedBedrooms !== 'all') {
        const beds = parseInt(selectedBedrooms, 10);
        if (villa.bedrooms !== beds) return false;
      }

      return true;
    });
  }, [villas, botFilter, selectedCapacity, selectedBedrooms]);

  return (
    <section id="villa-showcase" className="w-full py-12 md:py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Header & Filter Dropdowns */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-normal text-muted-foreground">
            Find your Elhafz.
          </h2>
          {botFilter?.active && (
            <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full text-amber-600 dark:text-amber-400 text-xs">
              <span>Filter asisten: {botFilter.capacity} tamu</span>
              {onClearBotFilter && (
                <button
                  onClick={onClearBotFilter}
                  className="underline font-medium hover:text-foreground ml-1"
                >
                  Reset
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Dropdown Kapasitas */}
          <Select value={selectedCapacity} onValueChange={setSelectedCapacity}>
            <SelectTrigger className="w-[160px] h-10 rounded-full border-border bg-card text-xs sm:text-sm px-4">
              <SelectValue placeholder="Semua Kapasitas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kapasitas</SelectItem>
              <SelectItem value="family">12-15 Tamu</SelectItem>
              <SelectItem value="medium">20-25 Tamu</SelectItem>
              <SelectItem value="large">30-40 Tamu</SelectItem>
            </SelectContent>
          </Select>

          {/* Dropdown Kamar */}
          <Select value={selectedBedrooms} onValueChange={setSelectedBedrooms}>
            <SelectTrigger className="w-[140px] h-10 rounded-full border-border bg-card text-xs sm:text-sm px-4">
              <SelectValue placeholder="Semua Kamar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kamar</SelectItem>
              <SelectItem value="3">3 Kamar</SelectItem>
              <SelectItem value="4">4 Kamar</SelectItem>
              <SelectItem value="5">5 Kamar</SelectItem>
              <SelectItem value="7">7 Kamar</SelectItem>
            </SelectContent>
          </Select>

          {/* Reset Filter Button */}
          {(selectedCapacity !== 'all' || selectedBedrooms !== 'all') && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedCapacity('all');
                setSelectedBedrooms('all');
              }}
              className="h-10 px-3.5 rounded-full text-xs flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
              title="Reset Filter"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </Button>
          )}
        </div>
      </div>

      {/* Grid of Villas */}
      {filteredVillas.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl border border-dashed bg-muted/20">
          <p className="text-lg font-semibold text-foreground">Tidak ada villa yang cocok dengan filter ini.</p>
          <p className="text-sm text-muted-foreground mt-1">Coba pilih opsi kapasitas atau jumlah kamar lainnya.</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4 rounded-full"
            onClick={() => {
              setSelectedCapacity('all');
              setSelectedBedrooms('all');
            }}
          >
            Tampilkan Semua Villa
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredVillas.map((villa) => {
            const { currentPrice, originalPrice, hasDiscount, discountPercent } =
              getVillaPriceData(villa);

            return (
              <Link
                key={villa.id}
                href={`/villa/${villa.slug}`}
                className="group relative overflow-hidden rounded-2xl aspect-[4/5] bg-muted block shadow-xs transition-transform duration-300 hover:-translate-y-0.5"
              >
                {/* Image */}
                <Image
                  src={villa.thumbnail || '/images/fallback.webp'}
                  alt={villa.name}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />

                {/* Discount Badge at top-left */}
                {hasDiscount && (
                  <div className="absolute top-3.5 left-3.5 z-10">
                    <Badge
                      variant="diskon"
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-xs"
                    >
                      {discountPercent}% OFF
                    </Badge>
                  </div>
                )}

                {/* Heart / Wishlist icon at top-right */}
                <button
                  type="button"
                  onClick={(e) => {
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
                  }}
                  aria-label={`Favoritkan ${villa.name}`}
                  className={cn(
                    "absolute top-3.5 border !border-white/45 right-3.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-xs shadow-xs z-10 transition-all duration-200 active:scale-90",
                    isInWishlist(villa.slug)
                      ? "bg-red-600 text-white shadow-md scale-105"
                      : "bg-transparent border-white/45 text-white/90 hover:bg-[#654321] hover:text-white"
                  )}
                >
                  <svg
                    className={cn(
                      "w-4 h-4 transition-colors",
                      isInWishlist(villa.slug) ? "fill-white text-white" : "fill-current text-white/90"
                    )}
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                </button>

                {/* Bottom Bar: Name, Capacity, Rating & Price over gradient */}
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex flex-col gap-1 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm sm:text-base leading-tight line-clamp-1">
                      {villa.name}
                    </span>
                    <div className="flex items-center gap-2.5 text-xs shrink-0 text-white/90">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        <span>{villa.capacity}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-current text-muted" />
                        <span>{villa.rating || '4.9'}</span>
                      </span>
                    </div>
                  </div>

                  {/* Price & Night info */}
                  <div className="flex items-baseline gap-1.5 pt-0.5">
                    {hasDiscount && (
                      <span className="text-xs text-white/60 line-through">
                        {formatPriceFull(originalPrice)}
                      </span>
                    )}
                    <span className="text-sm sm:text-base font-semibold text-white">
                      {formatPriceFull(currentPrice)}
                    </span>
                    {currentPrice > 0 && (
                      <span className="text-xs text-white/75 font-normal">
                        /malam
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
