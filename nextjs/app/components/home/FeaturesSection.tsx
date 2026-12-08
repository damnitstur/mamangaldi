'use client';

import { useTranslations } from 'next-intl';
import { Home, Car, Mountain, Wifi, Waves } from 'lucide-react';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
const iconMap = {
  Home,
  Car,
  Mountain,
  Wifi,
  Waves,
};

interface FeaturesSectionProps {
  features?: any;
}

export default function FeaturesSection({ features }: FeaturesSectionProps) {
  const t = useTranslations('features');
  const tHomepage = useTranslations('homepage');
  const content = features || tHomepage.raw('features');

  if (!content || !content.items) {
    return null; // Or a loading/error state
  }

  return (
    <section className="py-4 lg:py-16 border-t">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-left lg:text-center mb-8 lg:mb-12">
          <h2 className="text-xl lg:text-4xl font-bold text-foreground">
            {content.headline}
          </h2>
          <p className="text-muted-foreground max-w-3xl mx-auto">{t('description')}</p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {content.items.map((feature: any) => {
            const IconComponent = iconMap[feature.icon as keyof typeof iconMap] || Home;

            return (
              <Card
                key={feature.id}
              >
                <CardHeader>
                  <IconComponent /> <h3>{feature.title}</h3>
                </CardHeader>
                <CardContent>
                  <small className='text-muted-foreground'>
                    {feature.description}
                  </small>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
