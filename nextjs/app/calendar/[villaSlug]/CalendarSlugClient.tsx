'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { VillaData, HargaFormat } from '@/app/components/calendar/types';
import { formatYMD, MONTH_NAMES } from '@/app/components/calendar/utils';
import NewCalendar from '@/app/components/calendar/new-calendar/new-calendar';
import { Skeleton } from '@/components/ui/skeleton';
import { Logo } from '@/components/Logo';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Props {
  villaData: VillaData | null;
  error?: string | null;
}

export default function CalendarSlugClient({ villaData: initialVillaData, error: initialError }: Props) {
  const t = useTranslations('calendarPage');

  const today = new Date();
  const [activeMonth, setActiveMonth] = useState(today.getMonth());
  const [activeYear, setActiveYear] = useState(today.getFullYear());

  const [villaData] = useState<VillaData | null>(initialVillaData);
  const [error] = useState<string | null>(initialError || null);
  const [hargaFormat] = useState<HargaFormat>('jt');

  const handlePrevMonth = () => {
    if (activeMonth === 0) {
      setActiveMonth(11);
      setActiveYear(activeYear - 1);
    } else {
      setActiveMonth(activeMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (activeMonth === 11) {
      setActiveMonth(0);
      setActiveYear(activeYear + 1);
    } else {
      setActiveMonth(activeMonth + 1);
    }
  };

  if (error || !villaData) {
    return (
      <div className="w-full h-screen flex items-center justify-center px-4">
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-destructive max-w-lg">
          <h2 className="font-semibold mb-2">Error</h2>
          <p>{error || 'Villa data not found'}</p>
          <div className="mt-4">
            <Link href="/calendar" className="text-sm font-semibold underline">
              Kembali ke Kalender
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-background py-8 sm:py-12 px-4">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Top Nav: Back to Calendar & Month Switcher */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/calendar"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Semua Kalender
          </Link>

          {/* Month Controls */}
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handlePrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Select
              value={activeMonth.toString()}
              onValueChange={(val) => setActiveMonth(parseInt(val, 10))}
            >
              <SelectTrigger className="h-8 text-xs font-medium w-auto min-w-[110px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-[220px]">
                <SelectGroup>
                  {MONTH_NAMES.map((name, index) => (
                    <SelectItem key={index} value={index.toString()} className="text-xs">
                      {name} {activeYear}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Calendar Component */}
        <div className="overflow-hidden rounded-xl border border-border shadow-sm bg-card p-1 sm:p-2">
          <NewCalendar
            villaData={villaData}
            year={activeYear}
            month={activeMonth}
            villaName={villaData.name}
            villaSlug={villaData.slug || villaData.id}
            hargaFormat={hargaFormat}
          />
        </div>

        <div className="flex justify-center w-full items-center pt-2">
          <Logo className="h-5" height={16} />
        </div>
      </div>
    </div>
  );
}