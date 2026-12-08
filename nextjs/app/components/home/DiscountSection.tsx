'use client';

import { useState, useEffect, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { fetchPublicDiscounts, DiscountData } from '@/app/lib/public-api';
import { fetchVillas } from '@/app/lib/api';
import { transformImagePath } from '@/app/lib/image-utils';
import { Villa } from '@/app/types/villa';
import { Percent, Clock } from 'lucide-react';
import DiscountVillaListing, { DiscountCard } from './listing/DiscountVillaListing';

interface DiscountSectionProps {
  discountVillas?: any[]; // Keep for backward compatibility, but will use API instead
  content?: {
    headline?: string;
    description?: string;
  };
}

export default function DiscountSection({ discountVillas = [], content: propContent }: DiscountSectionProps) {
  const pathname = usePathname();
  const segments = pathname?.split('/') || [];
  const locale = ['id', 'en', 'ar'].includes(segments[1]) ? segments[1] : 'id';
  const t = useTranslations('discount');
  const tHomepage = useTranslations('homepage');
  const fallbackContent = tHomepage.raw('discountSection');
  const content = propContent || fallbackContent;
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isMounted, setIsMounted] = useState(false);
  const [discountData, setDiscountData] = useState<DiscountData[]>([]);
  const [villasData, setVillasData] = useState<Record<string, Villa>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
    setCurrentTime(Date.now());

    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  // Fetch discounts from public API and villa data from database
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch discounts from API (hanya harga dan tanggal)
        const discountResponse = await fetchPublicDiscounts({
          active_only: true,
          limit: 20,
          sort_by: 'discount_desc',
        });

        setDiscountData(discountResponse.data);

        // Fetch villa data from database (thumbnail, nama, slug, dll)
        if (discountResponse.data.length > 0) {
          // Get unique ids from discount data
          const villaIds = discountResponse.data.map(v => v.id);

          // Fetch all villas and filter by ids
          const villasResponse = await fetchVillas({ per_page: 100 });
          const villasMap: Record<string, Villa> = {};

          villasResponse.data.forEach(villa => {
            if (villaIds.includes(villa.id)) {
              villasMap[villa.id] = villa;
            }
          });

          setVillasData(villasMap);
        }
      } catch (err) {
        console.error('Error fetching discounts:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch discounts');
        // Fallback to empty array
        setDiscountData([]);
        setVillasData({});
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Create discount cards: satu villa bisa punya beberapa diskon, jadi buat card untuk setiap diskon
  // Hanya harga dan tanggal dari API, sisa data dari database
  const discountCards = useMemo<DiscountCard[]>(() => {
    // Don't process if villasData is not loaded yet
    if (Object.keys(villasData).length === 0 && discountData.length > 0) {
      return [];
    }

    const cards = discountData
      .filter(villa => {
        const hasDiscounts = villa.discounts && villa.discounts.length > 0;
        return hasDiscounts;
      })
      .flatMap(villa => {
        // Get villa data from database
        const villaId = villa.id;
        const villaFromDb = villasData[villaId];

        // Skip if villa not found in database
        if (!villaFromDb) {
          return [];
        }

        // Create a card for each discount
        return villa.discounts.map((discount: any) => {
          const discountEndDate = new Date(discount.end_date);
          discountEndDate.setHours(23, 59, 59, 999);

          const discountStartDate = new Date(discount.start_date);
          discountStartDate.setHours(0, 0, 0, 0);

          // Create unique key: villa id + discount end_date
          const discountKey = `${villa.id}_${discount.end_date}`;

          // Get thumbnail from database (media.thumbnail or first gallery image)
          let thumbnail: string | null = null;
          if (villaFromDb.media?.thumbnail) {
            thumbnail = villaFromDb.media.thumbnail;
          } else if (villaFromDb.media?.cover_image?.image_url) {
            thumbnail = villaFromDb.media.cover_image.image_url;
          } else if (villaFromDb.media?.gallery && villaFromDb.media.gallery.length > 0) {
            const firstGalleryItem = villaFromDb.media.gallery[0];
            thumbnail = typeof firstGalleryItem === 'string'
              ? firstGalleryItem
              : (firstGalleryItem as any)?.image_url || null;
          }

          // Transform old-style paths if needed using villaId
          if (thumbnail) {
            thumbnail = transformImagePath(thumbnail, villaId);
          }

          return {
            id: villaId,
            // Data dari database
            name: villaFromDb.name,
            slug: villaFromDb.slug,
            thumbnail: thumbnail,
            // Harga dan tanggal dari API
            discountKey,
            discountPercent: discount.discount,
            discountType: discount.discount_type,
            discountEndDate,
            discountStartDate,
            originalPrice: typeof discount.original_price === 'string'
              ? parseFloat(discount.original_price)
              : discount.original_price,
            discountedPrice: discount.discounted_price,
          };
        });
      })
      .sort((a, b) => {
        // Sort by discount end date (soonest first), then by discount percentage (highest first)
        const dateDiff = a.discountEndDate.getTime() - b.discountEndDate.getTime();
        if (dateDiff !== 0) return dateDiff;
        return b.discountPercent - a.discountPercent;
      })
      .slice(0, 4); // Limit to 4 cards total

    return cards;
  }, [discountData, villasData]);

  // Show loading if still fetching or if we have discount data but no villa data yet
  const isLoading = loading || (discountData.length > 0 && Object.keys(villasData).length === 0);

  if (isLoading) {
    return (
      <section className="py-16 px-8">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Percent className="w-8 h-8 text-foreground" />
              <h2 className="text-3xl lg:text-4xl font-bold text-foreground">
                {content.headline}
              </h2>
            </div>
            <p className="text-muted-foreground text-lg">
              {t('loading')}
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    // Don't show error to user, just return null
    return null;
  }

  if (discountCards.length === 0) {
    return null;
  }

  return (
    <section className="py-16 px-8">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Percent className="w-8 h-8 text-foreground" />
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground">
              {content.headline}
            </h2>
          </div>
          <p className="text-muted-foreground text-lg">
            {content.description}
          </p>
          <Badge className="bg-foreground text-background mt-4">
            <Clock className="w-4 h-4 mr-1" />
            {t('limitedOffer')}
          </Badge>
        </div>

        {/* Villa Grid - Horizontal scroll on mobile, grid on desktop */}
        <DiscountVillaListing
          discountCards={discountCards}
          currentTime={currentTime}
          isMounted={isMounted}
          locale={locale}
        />
      </div>
    </section>
  );
}