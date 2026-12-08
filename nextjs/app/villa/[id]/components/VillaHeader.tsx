import React from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, Share2, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VillaDetail } from '../types/villa';

interface VillaHeaderProps {
  villa: VillaDetail;
  isWishlisted: boolean;
  onShare: () => void;
  onWishlist: () => void;
}

const VillaHeader: React.FC<VillaHeaderProps> = ({ villa, isWishlisted, onShare, onWishlist }) => {
  const t = useTranslations('villa');

  return (
    <header className="relative">
      <div className="flex items-center justify-between mb-4">
        {/* Back Button */}
        <Button variant="ghost" size="sm" className="gap-2 hover:bg-muted rounded-lg px-2" asChild>
          <a href="/" aria-label={t('backToList')}>
            <ChevronLeft className="w-5 h-5" />
            <span className="sr-only">{t('backToList')}</span>
          </a>
        </Button>

        {/* Action Buttons */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onShare}
            aria-label={t('share')}
            className="hover:bg-muted rounded-lg p-2"
          >
            <Share2 className="w-5 h-5" />
            <span className="sr-only">{t('share')}</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onWishlist}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`hover:bg-muted rounded-lg p-2 transition-colors ${
              isWishlisted ? 'text-destructive' : ''
            }`}
          >
            <Heart className={`w-5 h-5 transition-all ${isWishlisted ? 'fill-current' : ''}`} />
            <span className="sr-only">{t('wishlist')}</span>
          </Button>
        </div>
      </div>

      {/* Villa Info */}
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{villa.name}</h1>
        <div className="flex items-center gap-3 text-sm text-muted-foreground flex-wrap">
          {(villa.location?.area || (villa.location as any)?.city || villa.location?.maps_text) && (
            <span className="flex items-center gap-1">
              {villa.location?.area || (villa.location as any)?.city || villa.location?.maps_text}
            </span>
          )}
          {((villa as any).info?.rating ?? villa.rating) && (
            <div className="flex items-center gap-1">
              <span className="text-amber-500">★</span>
              <span className="font-medium">{(villa as any).info?.rating ?? villa.rating}</span>
              {((villa as any).info?.review_count ?? villa.reviewCount) > 0 && (
                <span className="text-xs">
                  ({(villa as any).info?.review_count ?? villa.reviewCount} reviews)
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default React.memo(VillaHeader);
