'use client';

import React from 'react';
import { VillaData, HargaFormat, CalendarCell } from './types';
import { CalendarDateCell } from './CalendarDateCell';
import { formatYMD, DAYS_OF_WEEK } from './utils';

interface CalendarProps {
  villaData: VillaData;
  year?: number | null;
  month?: number | null;
  hargaFormat?: HargaFormat;
}

export const Calendar: React.FC<CalendarProps> = ({
  villaData,
  year = null,
  month = null,
  hargaFormat = '000.000'
}) => {
  const today = new Date();
  const targetYear = year ?? today.getFullYear();
  const targetMonth = month ?? today.getMonth();

  const firstDayOfMonth = new Date(targetYear, targetMonth, 1);
  const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0);
  const firstDayIndex = firstDayOfMonth.getDay();
  const prevMonthLastDay = new Date(targetYear, targetMonth, 0).getDate();

  const bookedDates = new Set<string>(villaData.bookedDates?.map((date: string) => date) || []);

  const calendarCells: CalendarCell[] = [];

  // Previous month trailing days
  for (let index = firstDayIndex - 1; index >= 0; index -= 1) {
    calendarCells.push({
      type: 'prev-month',
      day: prevMonthLastDay - index,
      key: `prev-${prevMonthLastDay - index}`
    });
  }

  // Current month days
  for (let day = 1; day <= lastDayOfMonth.getDate(); day += 1) {
    const date = new Date(targetYear, targetMonth, day);
    calendarCells.push({
      type: 'current-month',
      day,
      date,
      key: `current-${day}`
    });
  }

  // Next month leading days
  const lastDayIndex = lastDayOfMonth.getDay();
  const trailingDays = (7 - (lastDayIndex + 1)) % 7;
  for (let day = 1; day <= trailingDays; day += 1) {
    calendarCells.push({
      type: 'next-month',
      day,
      key: `next-${day}`
    });
  }

  const monthString = firstDayOfMonth.toLocaleString('id-ID', {
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="items-center justify-center w-full overflow-hidden">
      <div className="px-2 text-left border-b border-border">
        <div className="flex items-end justify-between">
          <h2 className="text-foreground">{monthString}</h2>
          <span className="text-sm flex items-end text-muted-foreground">Availability Calendar</span>
        </div>
      </div>
      <div className="grid grid-cols-7 px-2 pt-4 gap-px">
        {DAYS_OF_WEEK.map((day) => (
          <div
            key={day}
            className="py-2 text-sm font-bold text-center text-foreground"
          >
            {day}
          </div>
        ))}
        {calendarCells.map((cell) => {
          if (cell.type === 'prev-month' || cell.type === 'next-month') {
            return (
              <div
                key={cell.key}
                className="flex items-center justify-center text-sm text-muted-foreground/30 aspect-square"
              >
                {cell.day}
              </div>
            );
          }

          // return (
          //   // <CalendarDateCell
          //   //   key={cell.key}
          //   //   date={cell.date!}
          //   //   villaData={villaData}
          //   //   // hargaFormat={hargaFormat}
          //   //   today={today}
          //   //   bookedDates={bookedDates}
          //   // />
          // );
        })}
      </div>
    </div>
  );
};