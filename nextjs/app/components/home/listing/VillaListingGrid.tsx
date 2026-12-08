'use client';

import { Villa } from '@/app/types/villa';
import VillaCard from './VillaCard';

interface VillaListingGridProps {
  villas: Villa[];
  /** Number of villas to show */
  maxVillas?: number;
  /** 'featured' = large cards with countdown (popular listing in hero)
   *  'compact' = small cards (regular listing sections) */
  variant?: 'featured' | 'compact';
}

export default function VillaListingGrid({
  villas,
  maxVillas = 6,
  variant = 'featured',
}: VillaListingGridProps) {
  const displayed = villas.slice(0, maxVillas);

  return (
    <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide py-2 -mx-1 px-4 overscroll-x-contain [will-change:scroll-position] [-webkit-overflow-scrolling:touch]">
      {displayed.map((villa) => (
        <div
          key={villa.id}
          className={
            variant === 'featured'
              ? 'snap-start shrink-0 w-[275px] md:w-[260px]'
              : 'snap-start shrink-0 w-[285px] md:w-[260px]'
          }
        >
          <VillaCard villa={villa} variant={variant} />
        </div>
      ))}
    </div>
  );
}
