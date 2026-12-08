'use client';

import React from 'react';
import { Search, X } from 'lucide-react';
import { MONTH_NAMES } from './utils';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupButton,
} from "@/components/ui/input-group";
import { useTranslations } from 'next-intl';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CalendarControlsProps {
  activeMonth: number;
  setActiveMonth: (month: number) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  villaCount: number;
  totalVillaCount: number;
}

export const CalendarControls: React.FC<CalendarControlsProps> = ({
  activeMonth,
  setActiveMonth,
  searchQuery,
  setSearchQuery,
  villaCount,
  totalVillaCount,
}) => {
  const t = useTranslations('villasPage');

  return (
    <div className='flex flex-col lg:flex-row gap-2'>
      <div className="flex flex-col gap-2">
        <label htmlFor="cari-villa" className="text-sm sr-only font-medium text-foreground">
          Cari Villa
        </label>
        <div>
          <InputGroup className="w-full">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              id="cari-villa"
              type="text"
              placeholder={t('searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <InputGroupAddon align="inline-end" className="pe-0">
                <InputGroupButton
                  size="icon-xs"
                  onClick={() => setSearchQuery('')}
                >
                  <X className="h-4 w-4" />
                </InputGroupButton>
              </InputGroupAddon>
            )}
            <InputGroupAddon align="inline-end">
              {villaCount} {t('results')}
            </InputGroupAddon>
          </InputGroup>
        </div>
      </div>
      <div className="flex gap-2 sm:max-w-xs">
        <div className="flex flex-col gap-2 w-full sm:w-[200px]">
          <label htmlFor="pilih-bulan" className="text-sm sr-only font-medium text-foreground">
            Pilih Bulan
          </label>
          <Select value={activeMonth.toString()} onValueChange={(val) => setActiveMonth(parseInt(val, 10))}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Bulan" />
            </SelectTrigger>
            <SelectContent className="max-h-[200px]">
              <SelectGroup>
                {MONTH_NAMES.map((name, index) => (
                  <SelectItem key={index} value={index.toString()}>
                    {name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>
      {searchQuery && (
        <div className="text-sm text-muted-foreground">
          Menampilkan {villaCount} dari {totalVillaCount} villa
        </div>
      )}
    </div>
  );
};