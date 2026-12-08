'use client';

import React from 'react';
import { Calendar, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DateFormProps {
  checkIn: string;
  setCheckIn: (val: string) => void;
  checkOut: string;
  setCheckOut: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onBack: () => void;
  t: (key: string) => string;
}

export default function DateForm({
  checkIn,
  setCheckIn,
  checkOut,
  setCheckOut,
  onSubmit,
  onBack,
  t,
}: DateFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Check-In</label>
          <div className="relative">
            <input
              type="date"
              required
              value={checkIn}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left bg-background border border-input rounded-xl px-2 py-1.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-ring text-foreground shadow-inner"
            />
          </div>
        </div>
        <div>
          <label className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">Check-Out</label>
          <div className="relative">
            <input
              type="date"
              required
              value={checkOut}
              min={checkIn || new Date().toISOString().split('T')[0]}
              disabled={!checkIn}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left bg-background border border-input rounded-xl px-2 py-1.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-ring text-foreground shadow-inner disabled:bg-muted disabled:text-muted-foreground"
            />
          </div>
        </div>
      </div>
      
      <Button
        type="submit"
        disabled={!checkIn || !checkOut}
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs py-2 px-4 rounded-xl transition-all shadow hover:shadow-md flex items-center justify-center gap-1.5 border-0"
      >
        <Calendar className="w-3.5 h-3.5" />
        {t('searchRecommendationBtn')}
      </Button>

      <Button
        variant="ghost"
        size="xs"
        type="button"
        onClick={onBack}
        className="w-full font-semibold text-[10px] text-muted-foreground hover:text-foreground flex items-center justify-center gap-1"
      >
        <ArrowLeft className="w-3 h-3" />
        {t('backToMenu')}
      </Button>
    </form>
  );
}
