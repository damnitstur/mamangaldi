'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Villa } from '@/app/types/villa';
import VillaCard from '@/app/components/VillaCard';
import { useTranslations } from 'next-intl';

type PriceType = 'weekday' | 'friday' | 'weekend';

interface VillaListingProps {
  villas: Villa[];
  emptyMessage?: string;
  emptySubMessage?: string;
  viewMode?: 'card' | 'list';
  showPriceSelector?: boolean;
}

export default function VillaListing({
  villas,
  emptyMessage,
  emptySubMessage,
  viewMode = 'card',
  showPriceSelector = true,
}: VillaListingProps) {
  const [priceType, setPriceType] = useState<PriceType>('weekday');
  const tVilla = useTranslations('villa');
  const tGallery = useTranslations('gallery');

  // Use provided messages or fallback to translations
  const finalEmptyMessage = emptyMessage || tVilla('noVillas');
  const finalEmptySubMessage = emptySubMessage || tGallery('noImagesDescription');

  if (villas.length === 0) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <p className="text-foreground text-lg">{finalEmptyMessage}</p>
          <p className="text-foreground mt-2">{finalEmptySubMessage}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div>
      {/* Price Type Selector */}
      {/* {showPriceSelector && (
        <div className="flex gap-2 mb-6">
          {(['weekday', 'friday', 'weekend'] as const).map((type) => (
            <Button
              key={type}
              variant={priceType === type ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPriceType(type)}
              className="capitalize"
            >
              {tVilla(`pricing.${type}`) || type}
            </Button>
          ))}
        </div>
      )} */}

      {/* Villa Listing */}
      {viewMode === 'list' ? (
        <div className="space-y-0 border border-border rounded-xl divide-y divide-gray-200">
          {villas.map((villa) => (
            <VillaCard key={villa.id} villa={villa} variant="list" priceType={priceType} />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-5 xl:grid-cols-5 gap-6">
          {villas.map((villa) => (
            <VillaCard key={villa.id} villa={villa} variant="card" priceType={priceType} />
          ))}
        </div>
      )}
    </div>
  );
}
