import React from 'react';
import { Minus, Plus } from 'lucide-react';

interface AirbnbCounterProps {
  label: React.ReactNode;
  description?: string;
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
}

export function AirbnbCounter({
  label,
  description,
  value,
  onChange,
  min = 0,
  max = 999,
}: AirbnbCounterProps) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-border last:border-b-0">
      <div className="pr-4">
        <div className="font-semibold text-foreground text-sm sm:text-base">{label}</div>
        {description && <div className="text-xs sm:text-sm text-muted-foreground mt-0.5">{description}</div>}
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, (value || 0) - 1))}
          disabled={value <= min}
          className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-foreground hover:border-foreground disabled:opacity-20 disabled:cursor-not-allowed transition-all active:scale-95 cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <span className="w-8 text-center font-medium text-base text-foreground tabular-nums">
          {value || 0}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, (value || 0) + 1))}
          disabled={value >= max}
          className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-foreground hover:border-foreground disabled:opacity-20 disabled:cursor-not-allowed transition-all active:scale-95 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
