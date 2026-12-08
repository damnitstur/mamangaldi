'use client';

import React from 'react';
import { Users, Send, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CapacityFormProps {
  capacity: number | '';
  setCapacity: (val: number | '') => void;
  onSelectCapacity: (val: number) => void;
  onSubmitCustom: (e: React.FormEvent) => void;
  onBack: () => void;
  t: (key: string) => string;
}

export default function CapacityForm({
  capacity,
  setCapacity,
  onSelectCapacity,
  onSubmitCustom,
  onBack,
  t,
}: CapacityFormProps) {
  const options = [4, 10, 20, 35];
  const labels = ['s/d 4 orang', '5-10 orang', '11-20 orang', '21-35 orang'];

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1.5">
        {options.map((val, i) => (
          <Button
            key={val}
            variant="outline"
            size="sm"
            onClick={() => onSelectCapacity(val)}
            className="w-full text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground"
          >
            {labels[i]}
          </Button>
        ))}
      </div>
      
      <form onSubmit={onSubmitCustom} className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="number"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value ? Number(e.target.value) : '')}
            placeholder={t('customCapacityPlaceholder')}
            min="1"
            className="w-full bg-background border border-input rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring text-foreground shadow-inner"
          />
          <Users className="absolute end-3 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
        </div>
        <Button
          type="submit"
          disabled={!capacity || capacity <= 0}
          size="icon"
          className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow h-8 w-8 shrink-0 border-0"
        >
          <Send className="w-3.5 h-3.5 rtl:rotate-180" />
        </Button>
      </form>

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
