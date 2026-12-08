import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import {
  Wifi,
  Waves,
  Mic2,
  Droplet,
  ChefHat,
  Flame,
  Circle,
  Users2,
  Home,
  LifeBuoy,
  CheckCircle2,
  Tv,
  Dumbbell,
} from 'lucide-react';

interface Amenity {
  id: string;
  name: string;
  category: string;
  available?: boolean;
  description?: string;
}

interface VillaAmenitiesProps {
  amenities: Amenity[];
  customFacilities?: string[];
}

// Manual icon mapping based on exact amenity names
const getAmenityIcon = (name: string) => {
  const lowerName = name.toLowerCase();

  if (lowerName.includes('private pool') || lowerName.includes('pool') || lowerName === 'private_pool') {
    return <Waves className="w-4 h-auto" />;
  }
  if (lowerName.includes('karaoke')) {
    return <Mic2 className="w-4 h-auto" />;
  }
  if (lowerName.includes('wifi') || lowerName.includes('wi-fi')) {
    return <Wifi className="w-4 h-auto" />;
  }
  if (lowerName.includes('smart tv') || lowerName.includes('smart-tv') || lowerName === 'smart_tv') {
    return <Tv className="w-4 h-auto" />;
  }
  if (lowerName.includes('water heater') || lowerName === 'water_heater') {
    return <Droplet className="w-4 h-auto" />;
  }
  if (lowerName.includes('kitchen') || lowerName === 'kitchen_set') {
    return <ChefHat className="w-4 h-auto" />;
  }
  if (lowerName.includes('bbq') || lowerName === 'alat_bbq') {
    return <Flame className="w-4 h-auto" />;
  }
  if (lowerName.includes('biliar') || lowerName.includes('biliard')) {
    return <Circle className="w-4 h-auto" />;
  }
  if (lowerName.includes('tenis') || lowerName.includes('tennis')) {
    return <Dumbbell className="w-4 h-auto" />;
  }
  if (lowerName.includes('gathering') || lowerName === 'gathering_space') {
    return <Home className="w-4 h-auto" />;
  }
  if (lowerName.includes('playground')) {
    return <Users2 className="w-4 h-auto" />;
  }
  if (lowerName.includes('floaties') || lowerName.includes('floaty')) {
    return <LifeBuoy className="w-4 h-auto" />;
  }

  return <CheckCircle2 className="w-4 h-auto" />;
};

export const VillaAmenities = ({ amenities, customFacilities }: VillaAmenitiesProps) => {
  const t = useTranslations('villa.amenities');

  const activeAmenities = (amenities || []).filter((a) => a.available !== false);
  const customs = (customFacilities || []).filter((f) => typeof f === 'string' && f.trim() !== '');

  if ((!activeAmenities || activeAmenities.length === 0) && customs.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-heading">{t('title')}</h2>
      {activeAmenities.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {activeAmenities.map((amenity) => (
            <div
              key={amenity.id}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-border/70 bg-card/50"
            >
              <div className="flex-shrink-0 text-primary">
                {getAmenityIcon(amenity.name)}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-xs font-semibold text-foreground leading-tight line-clamp-2">
                  {amenity.name}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
      {customs.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground">Fasilitas tambahan:</p>
          <div className="flex flex-wrap gap-1.5">
            {customs.map((fac, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {fac}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
