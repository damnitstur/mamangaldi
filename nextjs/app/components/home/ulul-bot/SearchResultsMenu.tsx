'use client';

import { MessageSquare, RefreshCw, X, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SearchResultsMenuProps {
  activeFilter: boolean;
  onTanyaAdmin: () => void;
  onReset: () => void;
  onTurnOffFilter: () => void;
  onBackToMenu: () => void;
  t: (key: string) => string;
}

export default function SearchResultsMenu({
  activeFilter,
  onTanyaAdmin,
  onReset,
  onTurnOffFilter,
  onBackToMenu,
  t,
}: SearchResultsMenuProps) {
  return (
    <div className="space-y-2">
      {activeFilter && (
        <Button
          onClick={onTanyaAdmin}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs py-2.5 px-4 rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-1.5 border-0 h-9"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          {t('contactAdminBtn')}
        </Button>
      )}
      
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="xs"
          onClick={onReset}
          className="flex-1 font-semibold text-[10px] rounded-xl flex items-center justify-center gap-1.5 h-8"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t('restartFilterBtn')}
        </Button>
        {activeFilter && (
          <Button
            variant="destructive"
            size="xs"
            onClick={onTurnOffFilter}
            className="flex-1 font-semibold text-[10px] rounded-xl flex items-center justify-center gap-1.5 h-8"
          >
            <X className="w-3.5 h-3.5" />
            {t('turnOffFilterBtn')}
          </Button>
        )}
      </div>

      <Button
        variant="ghost"
        size="xs"
        type="button"
        onClick={onBackToMenu}
        className="w-full font-semibold text-[10px] text-muted-foreground hover:text-foreground flex items-center justify-center gap-1"
      >
        <ArrowLeft className="w-3 h-3" />
        {t('backToMenu')}
      </Button>
    </div>
  );
}
