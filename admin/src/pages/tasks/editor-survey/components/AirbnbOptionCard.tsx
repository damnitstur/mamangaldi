import React from 'react';

interface AirbnbOptionCardProps {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
  selected: boolean;
  onClick: () => void;
}

export function AirbnbOptionCard({
  icon: Icon,
  title,
  subtitle,
  selected,
  onClick,
}: AirbnbOptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left p-4 sm:p-5 rounded-xl transition-all cursor-pointer flex flex-col justify-between min-h-[96px] ${
        selected
          ? 'border-2 border-foreground bg-muted/60'
          : 'border border-border bg-background hover:border-foreground/40'
      }`}
    >
      {Icon && (
        <div className="mb-3 text-foreground">
          <Icon className="w-6 h-6 stroke-[1.75]" />
        </div>
      )}
      <div>
        <div className="font-semibold text-sm text-foreground leading-snug">
          {title}
        </div>
        {subtitle && (
          <div className="text-xs text-muted-foreground mt-1 leading-normal">
            {subtitle}
          </div>
        )}
      </div>
    </button>
  );
}
