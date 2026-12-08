'use client';

import { Wallet, Users, Wifi, MapPin, Car, ArrowLeft, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface VillaInquiryMenuProps {
  askedQuestions: string[];
  onAskPricing: () => void;
  onAskCapacity: () => void;
  onAskAmenities: () => void;
  onAskLocation: () => void;
  onAskParking: () => void;
  onBackToVillas: () => void;
  onBackToMenu: () => void;
  t: (key: string) => string;
}

export default function VillaInquiryMenu({
  askedQuestions,
  onAskPricing,
  onAskCapacity,
  onAskAmenities,
  onAskLocation,
  onAskParking,
  onBackToVillas,
  onBackToMenu,
  t,
}: VillaInquiryMenuProps) {
  return (
    <div className="space-y-1.5 flex flex-col">
      <div className="max-h-[130px] overflow-y-auto space-y-1 pr-0.5 scrollbar-thin">
        {!askedQuestions.includes('pricing') && (
          <Button
            variant="outline"
            onClick={onAskPricing}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <Wallet className="w-3.5 h-3.5" />
            {t('qPricing')}
          </Button>
        )}
        {!askedQuestions.includes('capacity') && (
          <Button
            variant="outline"
            onClick={onAskCapacity}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <Users className="w-3.5 h-3.5" />
            {t('qCapacity')}
          </Button>
        )}
        {!askedQuestions.includes('amenities') && (
          <Button
            variant="outline"
            onClick={onAskAmenities}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <Wifi className="w-3.5 h-3.5" />
            {t('qAmenities')}
          </Button>
        )}
        {!askedQuestions.includes('location') && (
          <Button
            variant="outline"
            onClick={onAskLocation}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <MapPin className="w-3.5 h-3.5" />
            {t('qLocation')}
          </Button>
        )}
        {!askedQuestions.includes('parking') && (
          <Button
            variant="outline"
            onClick={onAskParking}
            className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
          >
            <Car className="w-3.5 h-3.5" />
            {t('qParking')}
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-border">
        <Button
          variant="secondary"
          size="xs"
          onClick={onBackToVillas}
          className="w-full font-semibold text-[10px] rounded-xl flex items-center justify-center gap-1"
        >
          <ArrowLeft className="w-3 h-3" />
          {t('backToVillas')}
        </Button>
        <Button
          variant="ghost"
          size="xs"
          onClick={onBackToMenu}
          className="w-full font-semibold text-[10px] rounded-xl flex items-center justify-center gap-1 text-muted-foreground hover:text-foreground"
        >
          <Home className="w-3 h-3" />
          {t('backToMenu')}
        </Button>
      </div>
    </div>
  );
}
