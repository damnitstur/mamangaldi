import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface VillaHighlightsProps {
  advantages?: string[];
  disadvantages?: string[];
}

export const VillaHighlights = ({ advantages, disadvantages }: VillaHighlightsProps) => {
  const t = useTranslations('villa.details');

  if ((!advantages || advantages.length === 0) && (!disadvantages || disadvantages.length === 0)) {
    return null;
  }

  return (
    <>
      <div>
        <div className="grid text-sm grid-cols-1 md:grid-cols-2 gap-6">
          {advantages && advantages.length > 0 && (
            <div className="space-y-4">
              <span className="font-heading text-xl">{t('advantages')}</span>
              <ul className="space-y-1.5 pt-4">
                {advantages.map((advantage, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <span className="w-1 h-1 rounded-full bg-muted-foreground flex-shrink-0 mt-2" />
                    <span className="text-muted-foreground leading-relaxed flex-1">
                      {advantage}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {disadvantages && disadvantages.length > 0 && (
            <div className="space-y-4">
              <span className="font-heading text-xl">{t('disadvantages')}</span>
              <ul className="space-y-1.5 pt-4">
                {disadvantages.map((disadvantage, index) => (
                  <li key={index} className="flex items-start gap-3 group">
                    <span className="w-1 h-1 rounded-full bg-muted-foreground flex-shrink-0 mt-2" />
                    <span className="text-muted-foreground leading-relaxed">{disadvantage}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
