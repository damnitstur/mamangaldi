'use client';

import React from 'react';
import { VillaData, HargaFormat } from './types';
import { Calendar } from './Calendar';
import { BadgeIcon, GlobeIcon } from './icons';

interface VillaCardProps {
  villa: VillaData;
  year?: number | null;
  month?: number | null;
  hargaFormat?: HargaFormat;
}

export const VillaCard: React.FC<VillaCardProps> = ({ 
  villa, 
  year, 
  month, 
  hargaFormat 
}) => {
  const lastUpdateInfo = villa.lastCalendarUpdate 
    ? new Date(villa.lastCalendarUpdate).toLocaleString('id-ID', {
        dateStyle: 'long',
        timeStyle: 'short',
        hour12: false,
      }) + ' WIB'
    : null;

  return (
    <div className="calendar-villa-container relative border-x bg-card">
      <div className="relative overflow-hidden flex flex-col border aspect-[9/16] ">
        <div className="h-12 w-full border-b bg-foreground/15 vlr" />
        <div className="h-4 sm:h-4 w-full border-t" />
        <div className="relative flex w-full justify-center border-y  px-3 sm:px-4">
          <h3 className="text-xl sm:text-lg lg:text-xl font-semibold leading-tight tracking-tight text-foreground text-center line-clamp-2">
            {villa.name}
          </h3>
        </div>
        <div className="h-4 sm:h-4 w-full border-b " />
        <div className="relative w-full flex-1">
          <div className="calendar-villa relative w-full">
            <Calendar
              villaData={villa}
              year={year}
              month={month}
              hargaFormat={hargaFormat}
            />
          </div>
        </div>
        <div className="h-4 sm:h-4 w-full" />
        <div className="relative grid w-full grid-cols-[0.5fr_1fr_0.5fr] grid-rows-2 border-y ">
          <div className="border-b "></div>
          <div className="row-span-2 grid place-items-center p-1 sm:p-2">
            <BadgeIcon />
          </div>
          <div className="border-b "></div>
        </div>
        <div className="h-2 sm:h-4 w-full border-b " />
        <div className="grid w-full grid-cols-2 items-center border-b  py-2 sm:py-3 px-2 sm:px-2">
          <div className="flex flex-col gap-0.5 sm:gap-1">
            <small className="text-xs text-muted-foreground">
              Terakhir diperbarui
            </small>
            {lastUpdateInfo ? (
              <small className="text-[9px] text-muted-foreground">
                {lastUpdateInfo}
              </small>
            ) : (
              <small className="text-xs text-muted-foreground">
                Tidak ada pembaharuan data
              </small>
            )}
          </div>
          <div className="flex items-center justify-end gap-2 border-l  pl-2 sm:pl-4">
            <small className="text-muted-foreground">
              projecthjiip.vercel.app
            </small>
          </div>
        </div>
        <div className="h-12 w-full border-t bg-foreground/15 vlr" />
      </div>
    </div>
  );
};