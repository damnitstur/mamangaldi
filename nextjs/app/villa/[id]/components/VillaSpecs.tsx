import React, { useMemo } from 'react';
import { Users, Star, BedDouble, Bath, MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { VillaSpecs as VillaSpecsType } from '../types/villa';

interface VillaSpecsProps {
  specs: VillaSpecsType;
  villaName?: string;
  location?: string;
  rating?: number;
  reviewCount?: number;
}

const VillaSpecsComponent: React.FC<VillaSpecsProps> = ({
  specs,
  villaName,
  location,
  rating,
  reviewCount,
}) => {
  const t = useTranslations('villa.specs');

  const labels = useMemo(
    () => ({
      capacity: t('capacity'),
      bedrooms: t('bedrooms'),
      bathrooms: t('bathrooms'),
    }),
    [t]
  );

  const specItems = useMemo(
    () => [
      { icon: Users, value: specs.capacity, label: labels.capacity },
      { icon: BedDouble, value: specs.bedrooms, label: labels.bedrooms },
      { icon: Bath, value: specs.bathrooms, label: labels.bathrooms },
    ],
    [specs.capacity, specs.bedrooms, specs.bathrooms, labels]
  );

  return (
    <div className="py-2">
      {/* Villa Name & Meta — mobile only (desktop ada di sticky header) */}
      {villaName && (
        <div className="md:hidden mb-5">
          <h1 className="text-2xl font-bold leading-tight mb-2">{villaName}</h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {location}
              </span>
            )}
            {rating && (
              <span className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-foreground text-foreground" />
                <span className="font-semibold text-foreground">{rating}</span>
                {reviewCount !== undefined && reviewCount > 0 && (
                  <span className="text-xs">({reviewCount} ulasan)</span>
                )}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Desktop villa name — full title block */}
      {villaName && (
        <div className="hidden md:block mb-6">
          <h1 className="text-3xl font-bold leading-tight mb-2">{villaName}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            {location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {location}
              </span>
            )}
            {rating && (
              <span className="flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-foreground text-foreground" />
                <span className="font-semibold text-foreground">{rating}</span>
                {reviewCount !== undefined && reviewCount > 0 && (
                  <span>· {reviewCount} ulasan</span>
                )}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Horizontal Spec Bar */}
      <div className="flex items-center gap-0 divide-x divide-border border border-border rounded-xl overflow-hidden">
        {specItems.map((spec, idx) => {
          const Icon = spec.icon;
          return (
            <div
              key={spec.label}
              className="flex-1 flex flex-col items-center justify-center py-4 px-3 gap-1 bg-muted/30 hover:bg-muted/60 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Icon className="w-4 h-4" strokeWidth={1.75} />
                <span className="text-xs font-medium">{spec.label}</span>
              </div>
              <span className="text-2xl font-bold text-foreground tabular-nums">
                {spec.value || '—'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default React.memo(VillaSpecsComponent);
