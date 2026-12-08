'use client';

import { Search, Home, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface MainMenuProps {
  t: (key: string) => string;
  onSelectOption: (option: 'filter' | 'details' | 'faq') => void;
}

export default function MainMenu({ t, onSelectOption }: MainMenuProps) {
  return (
    <div className="space-y-1.5 flex flex-col">
      <Button
        variant="outline"
        onClick={() => onSelectOption('filter')}
        className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
      >
        <Search className="w-3.5 h-3.5" />
        {t('menuFilter')}
      </Button>
      <Button
        variant="outline"
        onClick={() => onSelectOption('details')}
        className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
      >
        <Home className="w-3.5 h-3.5" />
        {t('menuDetails')}
      </Button>
      <Button
        variant="outline"
        onClick={() => onSelectOption('faq')}
        className="w-full justify-start text-xs font-semibold h-8 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5 text-foreground gap-2 px-3"
      >
        <HelpCircle className="w-3.5 h-3.5" />
        {t('menuFaq')}
      </Button>
    </div>
  );
}
