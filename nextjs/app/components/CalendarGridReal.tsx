'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { fetchVillas } from '@/app/lib/api';
import { fetchPublicCalendar, CalendarData, fetchCalendarThumbs } from '@/app/lib/public-api';
import { VillaData, formatYMD } from './calendar/index';
import { Promotion } from '@/app/types/villa';
import { CalendarGrid } from './calendar/CalendarGrid';
import { CalendarControls } from './calendar/CalendarControls';
import { dummyVillas } from './calendar/dummyData';

const convertCalendarDataToVillaData = (calendarData: CalendarData, thumbsData?: any): VillaData => {
  const bookedDates = calendarData.dates
    .filter(dateInfo => dateInfo.events.is_booked)
    .map(dateInfo => dateInfo.date);

  const discounts: Promotion[] = calendarData.dates
    .filter(dateInfo => dateInfo.events.has_discount && dateInfo.events.discount)
    .map((dateInfo, index) => ({
      id: `promo-${index}`,
      name: 'Flash Sale',
      promo_type: 'general',
      discount_type: (dateInfo.events.discount!.discount_type as any) === 'fixed' ? 'fixed_amount' : 'percentage',
      discount_value: dateInfo.events.discount!.discount,
      start_date: dateInfo.date,
      end_date: dateInfo.date,
    }));

  const datePrices: Record<string, { base: number, final: number, hasDiscount: boolean, rule?: any, promo?: any }> = {};
  
  calendarData.dates.forEach(dateInfo => {
    // Determine if there's an actual discount (final < base)
    const basePriceNum = parseFloat(dateInfo.base_price.toString());
    const finalPriceNum = parseFloat(dateInfo.final_price.toString());
    
    datePrices[dateInfo.date] = {
      base: basePriceNum,
      final: finalPriceNum,
      hasDiscount: finalPriceNum < basePriceNum,
      rule: dateInfo.pricing_rule,
      promo: dateInfo.promotion,
    };
  });

  return {
    id: calendarData.id,
    name: calendarData.villa_name,
    pricing: {
      weekday: calendarData.pricing.weekday,
      friday: calendarData.pricing.friday,
      weekend: calendarData.pricing.weekend,
      discounts: discounts,
    },
    bookedDates: bookedDates,
    datePrices: datePrices,
    lastCalendarUpdate: calendarData.updated_at,
    wifi: (calendarData as any)?.wifi ?? true,
    thumbnail_image: undefined, // Keep original thumbnail behavior here
    gallery_images: thumbsData?.gallery || [],
  };
};

interface CalendarGridRealProps {
  showControls?: boolean; // If false, render only grid without controls
}

const CalendarGridReal: React.FC<CalendarGridRealProps> = ({ showControls = true }) => {
  const [allVillas, setAllVillas] = useState<VillaData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeMonth, setActiveMonth] = useState(new Date().getMonth());
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const villasResponse = await fetchVillas({ per_page: 100 });
        if (villasResponse.data.length === 0) {
          setAllVillas([]);
          setLoading(false);
          return;
        }
        const today = new Date();
        const startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        const endDate = new Date(today.getFullYear(), today.getMonth() + 3, 0);
        const startDateStr = formatYMD(startDate);
        const endDateStr = formatYMD(endDate);
        const ids = villasResponse.data.map(villa => villa.id);
        
        const [calendarResponse, thumbsResponse] = await Promise.all([
          fetchPublicCalendar({
            ids: ids,
            start_date: startDateStr,
            end_date: endDateStr,
            include_pricing: true,
            include_discounts: true,
            include_bookings: true,
          }),
          fetchCalendarThumbs()
        ]);

        const thumbsMap = thumbsResponse.success ? thumbsResponse.data : {};

        const calendarVillas = calendarResponse.data.map(calendarData =>
          convertCalendarDataToVillaData(calendarData, thumbsMap[calendarData.id])
        );

        setAllVillas(calendarVillas);
      } catch (err) {
        console.error('Error fetching calendar data:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch calendar data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Use dummy data as fallback
  const displayVillas = allVillas.length > 0 ? allVillas : dummyVillas;

  // Filter villas by search query
  const filteredVillas = useMemo(() => {
    if (!searchQuery.trim()) {
      return displayVillas;
    }
    const query = searchQuery.toLowerCase().trim();
    return displayVillas.filter((villa) => villa.name.toLowerCase().includes(query));
  }, [displayVillas, searchQuery]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="bg-card p-4 sm:p-6 rounded-lg shadow-sm border border-border">
          <div className="animate-pulse">
            <div className="h-4 bg-muted rounded w-1/4 mb-4"></div>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="h-10 bg-muted rounded w-full sm:w-32"></div>
              <div className="h-10 bg-muted rounded w-full sm:w-32"></div>
            </div>
          </div>
        </div>
        <div>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse bg-card rounded-lg border border-border overflow-hidden">
              <div className="h-6 bg-muted"></div>
              <div className="p-4">
                <div className="h-8 bg-muted rounded mb-2"></div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: 28 }).map((_, j) => (
                    <div key={j} className="aspect-square bg-muted rounded"></div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <h3 className="font-medium text-destructive mb-2">Error Loading Data</h3>
          <p className="text-sm text-destructive/80 mb-4">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={showControls ? 'py-4 flex flex-col gap-6' : ''}>
      {showControls && (
        <CalendarControls
          activeMonth={activeMonth}
          setActiveMonth={setActiveMonth}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          villaCount={filteredVillas.length}
          totalVillaCount={displayVillas.length}
        />
      )}
      <CalendarGrid
        villas={filteredVillas}
        activeMonth={activeMonth}
      />
    </div>
  );
};

export default CalendarGridReal;