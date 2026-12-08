'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { Sparkles, X } from 'lucide-react';

interface BotFilter {
  active: boolean;
  capacity: number;
  checkIn: string;
  checkOut: string;
  availableVillaIds: string[];
}

interface ActiveBotFilterBannerProps {
  botFilter: BotFilter;
  onClearFilter: () => void;
}

export default function ActiveBotFilterBanner({ botFilter, onClearFilter }: ActiveBotFilterBannerProps) {
  const t = useTranslations('ululBot');

  const formattedDatesRange = useMemo(() => {
    if (!botFilter.checkIn || !botFilter.checkOut) return '';
    try {
      const checkInDate = new Date(botFilter.checkIn);
      const checkOutDate = new Date(botFilter.checkOut);
      if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime())) return '';
      return `${checkInDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} s/d ${checkOutDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`;
    } catch (e) {
      return '';
    }
  }, [botFilter.checkIn, botFilter.checkOut]);

  if (!botFilter.active) return null;

  return (
    <div className="w-full mb-6 mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
      <div className="bg-card border border-border text-card-foreground rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2 bg-primary rounded-xl text-primary-foreground shadow-sm flex-shrink-0 animate-pulse">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h5 className="font-bold text-sm text-foreground">
              {t('activeFilterTitle')}
            </h5>
            <p className="text-xs text-muted-foreground font-medium">
              {t('activeFilterDesc', { capacity: botFilter.capacity, dates: formattedDatesRange })}
            </p>
          </div>
        </div>
        <button
          onClick={onClearFilter}
          className="px-4 py-2 bg-secondary border border-border text-secondary-foreground text-xs font-bold rounded-xl shadow-sm hover:bg-secondary/80 transition-colors flex items-center justify-center gap-1.5 self-end sm:self-center"
        >
          <X className="w-3.5 h-3.5" />
          {t('turnOffFilterBtn')}
        </button>
      </div>
    </div>
  );
}
