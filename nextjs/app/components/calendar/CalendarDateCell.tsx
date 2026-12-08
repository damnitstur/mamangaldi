'use client';

import React from 'react';
import { VillaData, HargaFormat } from './types';
import { BookedIcon, DiscountIcon } from './icons';
import { formatYMD, formatHargaSingkat, getPriceInfo, isPastDate } from './utils';

interface CalendarDateCellProps {
  date: Date;
  villaData: VillaData;
  hargaFormat: HargaFormat;
  today: Date;
  bookedDates: Set<string>;
}

export const CalendarDateCell: React.FC<CalendarDateCellProps> = ({ 
  date, 
  villaData, 
  hargaFormat, 
  today, 
  bookedDates 
}) => {
  const formattedDate = formatYMD(date);
  const isToday = formattedDate === formatYMD(today);
  const isBooked = bookedDates.has(formattedDate);
  const { base, final, discount } = getPriceInfo(date, villaData);
  const pastDate = isPastDate(date, today);

  if (isBooked) {
    return (
      <div className="relative flex flex-col items-center justify-center w-full h-full border-b border-border aspect-square bg-destructive/10">
        <div className="relative flex items-center justify-center w-full h-full text-xl sm:text-2xl text-destructive">
          <BookedIcon />
        </div>
      </div>
    );
  }

  if (discount) {
    return (
      <div className="relative flex flex-col items-center justify-center w-full h-full border-b border-border aspect-square">
        <div className="absolute top-0 border-x bg-muted  w-full h-full flex items-center justify-center text-muted-foreground">
          {/* <DiscountIcon /> */}
        </div>
        <div className="flex flex-col items-center justify-center w-full h-full z-10 gap-0.5 sm:gap-1">
          <div className="flex items-center justify-center text-xs sm:text-sm leading-none text-foreground">
            {date.getDate()}
          </div>
          <div className="relative leading-none text-center line-through text-destructive text-[7px] sm:text-[8px] h-fit">
            {formatHargaSingkat(base, hargaFormat)}
          </div>
          <div className="text-[8px] sm:text-[9px] leading-none text-foreground">
            {formatHargaSingkat(final, hargaFormat)}
          </div>
        </div>
      </div>
    );
  }

  const dayClasses = pastDate 
    ? 'text-muted-foreground/50' 
    : isToday 
      ? 'font-bold text-primary' 
      : 'text-foreground';
  
  const priceClasses = pastDate
    ? 'w-full font-medium text-center text-muted-foreground/50 text-[8px] sm:text-[9px]'
    : 'w-full text-[8px] sm:text-[9px] font-medium text-center text-muted-foreground';

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full border-b border-border aspect-square gap-0.5 sm:gap-1">
      <div className={`text-xs sm:text-sm font-normal ${dayClasses}`}>
        {date.getDate()}
      </div>
      <div className={priceClasses}>
        {formatHargaSingkat(final, hargaFormat)}
      </div>
    </div>
  );
};