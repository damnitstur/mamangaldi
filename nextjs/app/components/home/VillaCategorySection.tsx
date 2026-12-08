'use client';

import { useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { Villa } from '@/app/types/villa';
import { useTranslations } from 'next-intl';
import VillaListingGrid from './listing/VillaListingGrid';
import VillaFilterBar from './listing/VillaFilterBar';
import { useCurrency } from '@/app/context/CurrencyContext';
import {
  Home, Building, Building2, Hotel, Castle, Tent, Warehouse, Key, DoorOpen,
  Mountain, Trees, TreePine, Palmtree, Sun, Sunrise, Sunset, Moon, CloudSun, Flower2, Compass, MapPin, Waves, Fish,
  Sparkles, Flame, Utensils, Coffee, Wine, PartyPopper, Music, Tv, Wifi, Car, Gamepad2, Dumbbell, Shirt, ShowerHead, Bath, Bed, Baby, Dog,
  Heart, Crown, Star, Award, Gem, ShieldCheck, Percent, Tag, Rocket, Zap, CheckCircle2, Smile, Users, FlameKindling,
  type LucideIcon,
} from 'lucide-react';
import ActiveBotFilterBanner from './ActiveBotFilterBanner';

const LUCIDE_ICON_REGISTRY: Record<string, LucideIcon> = {
  'home': Home,
  'building': Building,
  'building2': Building2,
  'hotel': Hotel,
  'castle': Castle,
  'tent': Tent,
  'warehouse': Warehouse,
  'key': Key,
  'dooropen': DoorOpen,

  'mountain': Mountain,
  'waves': Waves,
  'trees': Trees,
  'treepine': TreePine,
  'palmtree': Palmtree,
  'sun': Sun,
  'sunrise': Sunrise,
  'sunset': Sunset,
  'moon': Moon,
  'cloudsun': CloudSun,
  'flower2': Flower2,
  'compass': Compass,
  'mappin': MapPin,
  'fish': Fish,

  'crown': Crown,
  'heart': Heart,
  'partypopper': PartyPopper,
  'rocket': Rocket,
  'sparkles': Sparkles,
  'flame': Flame,
  'flamekindling': FlameKindling,
  'star': Star,
  'award': Award,
  'gem': Gem,
  'shieldcheck': ShieldCheck,
  'percent': Percent,
  'tag': Tag,
  'zap': Zap,
  'smile': Smile,
  'users': Users,

  'utensils': Utensils,
  'coffee': Coffee,
  'wine': Wine,
  'wifi': Wifi,
  'car': Car,
  'tv': Tv,
  'music': Music,
  'gamepad2': Gamepad2,
  'dumbbell': Dumbbell,
  'bath': Bath,
  'showerhead': ShowerHead,
  'bed': Bed,
  'baby': Baby,
  'dog': Dog,
};

const DEFAULT_SLUG_MAP: Record<string, LucideIcon> = {
  'grand_opening': Rocket,
  'family-friendly': Home,
  'keluarga': Home,
  'romantic': Heart,
  'large-group': PartyPopper,
  'gathering': PartyPopper,
  'luxury': Crown,
  'premium': Crown,
};

function getCategoryIcon(slug: string, iconName?: string | null): LucideIcon {
  if (iconName) {
    const normalized = iconName.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (LUCIDE_ICON_REGISTRY[normalized]) {
      return LUCIDE_ICON_REGISTRY[normalized];
    }
  }
  return DEFAULT_SLUG_MAP[slug] || Tag;
}

interface BotFilter {
  active: boolean;
  capacity: number;
  checkIn: string;
  checkOut: string;
  availableVillaIds: string[];
}

interface VillaCategorySectionProps {
  villas: Villa[];
  content?: {
    headline?: string;
    showFilters?: boolean;
  };
  botFilter?: BotFilter;
  onClearBotFilter?: () => void;
}

export default function VillaCategorySection({
  villas,
  content: propContent,
  botFilter,
  onClearBotFilter,
}: VillaCategorySectionProps) {
  const tCat = useTranslations('homepage.villaCategories');
  const tHomepage = useTranslations('homepage');
  const tVilla = useTranslations('villa');

  const fallbackContent = tHomepage.raw('villaSection');
  const content = propContent || fallbackContent;

  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const { currency } = useCurrency();

  const filteredVillas = useMemo(() => {
    let filtered = villas.filter((villa) => villa.isActive !== false);

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (villa) =>
          villa.name.toLowerCase().includes(query) ||
          villa.description?.toLowerCase().includes(query) ||
          villa.location?.maps_text?.toLowerCase().includes(query)
      );
    }

    if (priceRange) {
      if (priceRange === '0-500000') {
        filtered = filtered.filter((villa) => (villa.summaryPrice || 0) < 500000);
      } else if (priceRange === '500000-1000000') {
        filtered = filtered.filter((villa) => {
          const price = villa.summaryPrice || 0;
          return price >= 500000 && price <= 1000000;
        });
      } else if (priceRange === '1000000-2000000') {
        filtered = filtered.filter((villa) => {
          const price = villa.summaryPrice || 0;
          return price >= 1000000 && price <= 2000000;
        });
      } else if (priceRange === '2000000+') {
        filtered = filtered.filter((villa) => (villa.summaryPrice || 0) > 2000000);
      }
    }

    return filtered;
  }, [villas, searchQuery, priceRange]);

  const params = useParams();
  const locale = (params?.locale as string) || 'id';

  const categories = useMemo(() => {
    const categoriesMap = new Map<string, { slug: string; name: any; icon?: string | null }>();
    const now = Date.now();

    const hasPreLaunch = villas.some((villa) => {
      const openingDate = (villa as any).opening_date;
      return openingDate && new Date(openingDate).getTime() > now;
    });

    if (hasPreLaunch) {
      categoriesMap.set('grand_opening', {
        slug: 'grand_opening',
        name: 'Grand Opening',
        icon: 'Rocket',
      });
    }

    for (const villa of villas) {
      if (villa.isActive === false) continue;

      const openingDate = (villa as any).opening_date;
      const isPreLaunch = openingDate && new Date(openingDate).getTime() > now;

      if (isPreLaunch) continue;

      if (Array.isArray(villa.tags)) {
        for (const tag of villa.tags) {
          if (tag && tag.slug) {
            const existing = categoriesMap.get(tag.slug);
            const icon = tag.icon || existing?.icon || null;
            categoriesMap.set(tag.slug, {
              slug: tag.slug,
              name: tag.name,
              icon: icon,
            });
          }
        }
      } else if ((villa as any).category) {
        const cat = (villa as any).category;
        const existing = categoriesMap.get(cat);
        const icon = (villa as any).icon || existing?.icon || null;
        categoriesMap.set(cat, { slug: cat, name: cat, icon });
      }
    }

    return Array.from(categoriesMap.values());
  }, [villas]);

  const grouped = useMemo(() => {
    const map = new Map<string, Villa[]>();
    const now = Date.now();

    for (const villa of filteredVillas) {
      if (villa.isActive === false) continue;

      const openingDate = (villa as any).opening_date;
      const isPreLaunch = openingDate && new Date(openingDate).getTime() > now;

      if (isPreLaunch) {
        if (!map.has('grand_opening')) map.set('grand_opening', []);
        map.get('grand_opening')!.push(villa);
      } else {
        let addedToCategory = false;

        if (Array.isArray(villa.tags)) {
          for (const tag of villa.tags) {
            if (tag && tag.slug) {
              if (!map.has(tag.slug)) map.set(tag.slug, []);
              if (!map.get(tag.slug)!.some((v) => v.id === villa.id)) {
                map.get(tag.slug)!.push(villa);
                addedToCategory = true;
              }
            }
          }
        }

        const cat = (villa as any).category;
        if (!addedToCategory && cat) {
          if (!map.has(cat)) map.set(cat, []);
          if (!map.get(cat)!.some((v) => v.id === villa.id)) {
            map.get(cat)!.push(villa);
          }
        }
      }
    }

    return map;
  }, [filteredVillas]);

  const visibleCategories = useMemo(() => {
    return categories.filter(
      (cat) => grouped.has(cat.slug) && grouped.get(cat.slug)!.length > 0
    );
  }, [categories, grouped]);

  const getCategoryLabel = (cat: { slug: string; name: any }) => {
    if (tCat.has(`${cat.slug}.label`)) {
      return tCat(`${cat.slug}.label`);
    }
    if (typeof cat.name === 'string') return cat.name;
    return cat.name?.[locale] || cat.name?.['id'] || cat.name?.['en'] || cat.slug;
  };

  return (
    <section id="villa-categories" className="py-0 lg:py-16 relative w-full border-y" aria-label="villa-categories">
      <div className="px-4 lg:px-12 z-50 py-4">
        {/* Header + Filter bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <h2 className="text-xl lg:text-3xl font-bold">{content.headline}</h2>
          {(content.showFilters ?? true) && (
            <div className="w-full sm:w-auto sm:min-w-[320px]">
              <VillaFilterBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                priceRange={priceRange}
                onPriceRangeChange={setPriceRange}
              />
            </div>
          )}
        </div>

        {/* Active Bot Filter Banner */}
        {botFilter && botFilter.active && onClearBotFilter && (
          <ActiveBotFilterBanner
            botFilter={botFilter}
            onClearFilter={onClearBotFilter}
          />
        )}
      </div>

      {/* Category listings */}
      <div className="px-4 lg:px-12">
        {visibleCategories.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>{tVilla('noVillas')}</p>
          </div>
        ) : (
          visibleCategories.map((cat) => {
            const Icon = getCategoryIcon(cat.slug, cat.icon);
            const categoryVillas = grouped.get(cat.slug) || [];

            return (
              <div key={cat.slug} className="mb-4 last:mb-0">
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary">
                    <Icon className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <h3 className="text-base font-semibold">{getCategoryLabel(cat)}</h3>
                </div>
                <VillaListingGrid
                  villas={categoryVillas}
                  maxVillas={10}
                  variant={cat.slug === 'grand_opening' ? 'featured' : 'compact'}
                />
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
