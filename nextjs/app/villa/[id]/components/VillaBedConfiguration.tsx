import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bed } from 'lucide-react';

interface BedConfiguration {
  type?: string;
  name?: string;
  count?: number;
  qty?: number;
  size?: string;
}

interface VillaBedConfigurationProps {
  bedConfigurations: BedConfiguration[];
  additional?: string[];
}

export const VillaBedConfiguration = ({
  bedConfigurations,
  additional,
}: VillaBedConfigurationProps) => {
  const t = useTranslations('villa.bedConfiguration');

  if (!bedConfigurations || bedConfigurations.length === 0) {
    return null;
  }

  const getBedTypeLabel = (config: BedConfiguration, index: number): string => {
    const type = config.type || config.name;
    if (!type) return `${t('bed')} ${index + 1}`;

    return type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
  };

  const getBedSizeDisplay = (size?: string): string => {
    if (!size) return '';

    const sizeMap: { [key: string]: string } = {
      single: 'Single (90cm)',
      double: 'Double (140cm)',
      queen: 'Queen (160cm)',
      king: 'King (180cm)',
      twin: 'Twin',
      full: 'Full (137cm)',
    };

    return sizeMap[size.toLowerCase()] || size;
  };

  return (
    <Card clean>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bed className="w-5 h-5" />
          {t('title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {bedConfigurations.map((config, index) => {
            const count = config.count || config.qty || 1;
            const bedType = getBedTypeLabel(config, index);
            const bedSize = getBedSizeDisplay(config.size);

            return (
              <div
                key={index}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                    <Bed className="w-5 h-5" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="font-medium text-foreground text-sm">{bedType}</div>
                  <div className="text-xs text-muted-foreground">
                    {count > 1 ? `${count} beds` : '1 bed'}
                    {bedSize && ` · ${bedSize}`}
                  </div>
                </div>

                <div className="flex-shrink-0">
                  <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
                    {count}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {additional && additional.length > 0 && (
          <div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-100">
            <ul className="list-disc list-inside text-xs text-blue-900 space-y-1">
              {additional.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
