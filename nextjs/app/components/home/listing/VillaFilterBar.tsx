'use client';

import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupButton,
} from '@/components/ui/input-group';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from 'next-intl';
import { USD_EXCHANGE_RATE, SAR_EXCHANGE_RATE } from '@/app/lib/config';

interface VillaFilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  priceRange: string;
  onPriceRangeChange: (range: string) => void;
}

export default function VillaFilterBar({
  searchQuery,
  onSearchChange,
  priceRange,
  onPriceRangeChange,
}: VillaFilterBarProps) {
  const tCommon = useTranslations('common');
  const tVilla = useTranslations('villa');
  const hasFilter = !!priceRange;

  const priceRanges = [
    {
      value: '0-500000',
      label: '< Rp 500rb',
    },
    {
      value: '500000-1000000',
      label: 'Rp 500rb – 1jt',
    },
    {
      value: '1000000-2000000',
      label: 'Rp 1jt – 2jt',
    },
    {
      value: '2000000+',
      label: '> Rp 2jt',
    },
  ];

  return (
    <div className="flex items-center gap-2">
      {/* Filter dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="gap-1.5 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {tCommon('filter')}
            {hasFilter && (
              <Badge variant="default" className="ml-1 h-4 w-4 p-0 flex items-center justify-center text-[10px] rounded-full">
                1
              </Badge>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuLabel>{tVilla('pricing.price')}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {priceRanges.map((range) => (
            <DropdownMenuCheckboxItem
              key={range.value}
              checked={priceRange === range.value}
              onCheckedChange={(checked) => {
                onPriceRangeChange(checked ? range.value : '');
              }}
            >
              {range.label}
            </DropdownMenuCheckboxItem>
          ))}
          {hasFilter && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={false}
                onCheckedChange={() => onPriceRangeChange('')}
                className="text-destructive"
              >
                {tCommon('resetFilter')}
              </DropdownMenuCheckboxItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Search input */}
      <InputGroup className="flex-1">
        <InputGroupAddon align="inline-start">
          <Search className="text-muted-foreground pointer-events-none" />
        </InputGroupAddon>
        <InputGroupInput
          type="text"
          placeholder={`${tCommon('search')}...`}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchQuery && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              onClick={() => onSearchChange('')}
              size="icon-xs"
              variant="ghost"
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>

      
    </div>
  );
}
