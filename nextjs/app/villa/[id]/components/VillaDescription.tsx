import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface VillaDescriptionProps {
  villaName?: string;
  description?: string;
  maxLength?: number;
  view?: string | null;
}

export const VillaDescription = ({ villaName, description, maxLength = 150, view }: VillaDescriptionProps) => {
  const t = useTranslations('villa');
  const [isExpanded, setIsExpanded] = useState(false);

  if (!description && !view) {
    return null;
  }

  const shouldTruncate = (description?.length || 0) > maxLength;
  const displayText =
    shouldTruncate && !isExpanded ? description!.slice(0, maxLength) + '...' : description;

  return (
    <>
      <div className="prose prose-sm max-w-none">
        <h3 className='font-heading text-xl text-foreground mb-4'>
          {t('title')}{villaName ? ` ${villaName}` : ''}
        </h3>
        <p className="text-xs text-muted-foreground whitespace-pre-line">{displayText || 'Belum diisi'}</p>
        <div className="flex items-center justify-between gap-3 mt-3 p-3 text-xs">
          <span className="text-muted-foreground text-xs font-medium">Pemandangan</span>
          <span
            className={`font-semibold text-xs text-right ${view ? 'text-foreground' : 'text-destructive font-medium text-xs'}`}
          >
            {view || 'Belum diisi'}
          </span>
        </div>
      </div>

      {shouldTruncate && (
        <div>
          <Button
            variant="clean"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? t('showLess') : t('showMore')}
          </Button>
        </div>
      )}
    </>
  );
};
