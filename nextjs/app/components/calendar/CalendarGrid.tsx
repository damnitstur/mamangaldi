'use client';

import React from 'react';
import { VillaData } from './types';
import NewCalendar from './new-calendar/new-calendar';

interface CalendarGridProps {
  villas: VillaData[];
  activeMonth: number;
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  villas,
  activeMonth,
}) => {
  return (
    <div id="villa-calendar-grid-root">
      {villas.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            Tidak ada villa yang ditemukan
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {villas.map((villa) => (
            <div key={villa.id} className="overflow-hidden rounded-lg">
              <NewCalendar
                villaData={villa}
                year={new Date().getFullYear()}
                month={activeMonth}
                villaName={villa.name}
                villaSlug={villa.slug}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
