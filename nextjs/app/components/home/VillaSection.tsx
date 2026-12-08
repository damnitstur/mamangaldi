'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Villa } from '@/app/types/villa';
import VillaListing from '@/app/components/home/listing/VillaListing';
import { Search, SlidersHorizontal, LayoutGrid, List } from 'lucide-react';
import { useTranslations } from 'next-intl';


interface VillaSectionProps {
  villas: Villa[];
  onSearch?: (query: string) => void;
  onFilter?: (filters: any) => void;
  content?: {
    headline?: string;
    showFilters?: boolean;
    useApiListing?: boolean;
  };
}

export default function VillaSection({
  villas,
  onSearch,
  onFilter,
  content: propContent,
}: VillaSectionProps) {
  const tHomepage = useTranslations('homepage');
  const fallbackContent = tHomepage.raw('villaSection');
  const content = propContent || fallbackContent;
  const t = useTranslations();
  const tCommon = useTranslations('common');
  const tHeader = useTranslations('header');
  const tVilla = useTranslations('villa');
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const [displayCount, setDisplayCount] = useState(15);

  // Reset display count when villas prop changes
  useEffect(() => {
    setDisplayCount(15);
  }, [villas.length]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setDisplayCount(15); // Reset display count when search changes
    onSearch?.(query);
  };

  // Filter villas based on search, price range, and location
  const filteredVillas = useMemo(() => {
    // First, filter only active villas
    let filtered = villas.filter((villa) => villa.isActive !== false);

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (villa) =>
          villa.name.toLowerCase().includes(query) ||
          villa.description?.toLowerCase().includes(query) ||
          villa.location?.maps_text?.toLowerCase().includes(query)
      );
    }

    // Price range filter — uses pre-calculated summaryPrice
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

  // Calculate how many villas to show (15 per page)
  const displayedVillas = useMemo(() => {
    return filteredVillas.slice(0, displayCount);
  }, [filteredVillas, displayCount]);

  return (
    <section className="py-16 relative w-full lg:px-8 border-y">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center  mb-12">
          <h2 className="text-2xl text-foreground lg:text-4xl font-bold  mb-4">
            {content.headline}
          </h2>
        </div>

        {/* Search & Filters */}
        {(content.showFilters ?? true) && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {tCommon('search')} {tHeader('villas')}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-2.5 border-t bg-muted">
              {/* Search Bar */}
              <InputGroup className="w-full">
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
                <InputGroupInput
                  placeholder={tHeader('searchPlaceholder')}
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                />
              </InputGroup>

              {/* Filter Toggle & View Mode */}
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="flex items-center gap-2"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  {tCommon('filter')}
                </Button>
                <div className="flex items-center gap-3">
                  {priceRange && (
                    <Badge variant="secondary">
                      1 {tCommon('filter')}
                    </Badge>
                  )}
                  {/* View Toggle */}
                  <div className="flex items-center gap-1 border rounded-md p-1">
                    <Button
                      variant={viewMode === 'card' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setViewMode('card')}
                      className="h-8 w-8 p-0"
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={viewMode === 'list' ? 'default' : 'ghost'}
                      size="sm"
                      onClick={() => setViewMode('list')}
                      className="h-8 w-8 p-0"
                    >
                      <List className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Advanced Filters */}
              {showFilters && (
                <div className="flex justify-between gap-4 pt-4 border-t">
                  <Select
                    value={priceRange || 'all'}
                    onValueChange={(value) => {
                      setPriceRange(value === 'all' ? '' : value);
                      setDisplayCount(15);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={tVilla('pricing.price')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">
                        {tCommon('all')} {tVilla('pricing.price')}
                      </SelectItem>
                      <SelectItem value="0-500000">&lt; Rp 500K</SelectItem>
                      <SelectItem value="500000-1000000">Rp 500K - 1M</SelectItem>
                      <SelectItem value="1000000-2000000">Rp 1M - 2M</SelectItem>
                      <SelectItem value="2000000+">&gt; Rp 2M</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    variant="outline"
                    onClick={() => {
                      setPriceRange('');
                      setSearchQuery('');
                      setDisplayCount(15);
                      onSearch?.('');
                    }}
                  >
                    {tCommon('resetFilter')}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Villa Grid */}
        <VillaListing
          villas={displayedVillas}
          emptyMessage={tVilla('noVillas')}
          emptySubMessage={t('gallery.noImagesDescription')}
          viewMode={viewMode}
        />

        {/* Load More */}
        {filteredVillas.length > 0 && displayedVillas.length < filteredVillas.length && (
          <div className="text-center mt-12">
            <Button
              size="lg"
              variant="outline"
              onClick={() => setDisplayCount(prev => prev + 15)}
            >
              {tCommon('viewMore')} ({Math.min(15, filteredVillas.length - displayedVillas.length)} villa lagi)
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
