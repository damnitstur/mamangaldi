'use client';

import { ChevronRight, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface VillaSelectorProps {
  villas: any[];
  onSelectVilla: (villa: any) => void;
  onBack: () => void;
  t: (key: string) => string;
}

export default function VillaSelector({
  villas,
  onSelectVilla,
  onBack,
  t,
}: VillaSelectorProps) {
  const activeVillas = villas.filter(v => v.isActive !== false);

  return (
    <div className="space-y-2">
      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide px-1">
        {t('selectVillaPrompt')}
      </p>
      <div className="max-h-[140px] overflow-y-auto space-y-1.5 pr-0.5 scrollbar-thin">
        {activeVillas.map((v) => (
          <Button
            key={v.id}
            variant="outline"
            onClick={() => onSelectVilla(v)}
            className="w-full justify-between text-xs font-semibold h-8.5 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground px-3 py-2 text-left"
          >
            <span className="truncate">{v.name}</span>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground rtl:rotate-180 shrink-0" />
          </Button>
        ))}
      </div>
      <Button
        variant="ghost"
        size="xs"
        type="button"
        onClick={onBack}
        className="w-full font-semibold text-[10px] text-muted-foreground hover:text-foreground flex items-center justify-center gap-1"
      >
        <ArrowLeft className="w-3 h-3" />
        {t('backToMenu')}
      </Button>
    </div>
  );
}
