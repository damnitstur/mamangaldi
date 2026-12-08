import React from 'react';
import { CalendarEvent } from '@/api/CalendarApiClient';
import { ifBook as IfBookIcon, ifMaintenance as IfMaintenanceIcon } from '@/components/Logo';
import { Globe, Users } from 'lucide-react';

export interface NewCalendarProps {
  villa: {
    id: number;
    nama_villa?: string;
    name?: string;
    slug?: string;
    kapasitas?: number;
    capacity?: number;
    bedroom?: number;
    bedrooms?: number;
    private_pool?: boolean;
    prices?: {
      prices_minggu_kamis?: number;
      prices_jumat?: number;
      prices_sabtu?: number;
      price_weekday?: number;
      price_friday?: number;
      price_weekend?: number;
    };
    bookedDates?: string[];
    booked_dates?: string[];
    maintenanceDates?: string[];
    maintenance_dates?: string[];
    soldDates?: string[];
    sold_dates?: string[];
    discounts?: any[];
    lastCalendarUpdate?: string;
    last_calendar_update?: string;
    [key: string]: any;
  };
  year?: number;
  month?: number; // 0-11
  events?: CalendarEvent[];
  hideGallery?: boolean;
}

const DAYS_OF_WEEK_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatYMD(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatPrice(val: number): string {
  if (!val || val <= 0) return '';
  return new Intl.NumberFormat('id-ID').format(Math.round(val));
}

export const NewCalendar: React.FC<NewCalendarProps> = ({
  villa,
  year,
  month,
  events = [],
}) => {
  const today = new Date();
  const targetYear = year ?? today.getFullYear();
  const targetMonth = month ?? today.getMonth();

  const villaName = villa.nama_villa || villa.name || 'Villa';

  // Extract date sets
  const bookedDates = new Set<string>(villa.bookedDates || villa.booked_dates || []);
  const maintenanceDates = new Set<string>(villa.maintenanceDates || villa.maintenance_dates || []);
  const soldDates = new Set<string>(villa.soldDates || villa.sold_dates || []);

  // Merge events if provided
  if (events && events.length > 0) {
    for (const ev of events) {
      if (String(ev.property_id) !== String(villa.id)) continue;
      const startD = new Date(ev.start);
      const endD = new Date(ev.end);
      // Ensure single-day blocks (where end <= start) still process the start date
      const limitD = endD <= startD ? new Date(startD.getTime() + 24 * 60 * 60 * 1000) : endD;
      const cur = new Date(startD);
      while (cur < limitD) {
        const ymd = formatYMD(cur);
        const isMaint = ev.status === 'maintenance' || (ev as any).type === 'maintenance';
        const isSold = ev.status === 'sold' || (ev as any).type === 'sold';
        if (isMaint) {
          maintenanceDates.add(ymd);
        } else if (isSold) {
          soldDates.add(ymd);
        } else {
          bookedDates.add(ymd);
        }
        cur.setDate(cur.getDate() + 1);
      }
    }
  }

  // Base pricing
  const prices = villa.prices || {};
  const priceWeekday = Number(
    villa.harga_minggu_kamis ??
    prices.price_weekday ??
    prices.prices_minggu_kamis ??
    0
  );
  const priceFriday = Number(
    villa.harga_jumat ??
    prices.price_friday ??
    prices.prices_jumat ??
    0
  );
  const priceWeekend = Number(
    villa.harga_sabtu ??
    prices.price_weekend ??
    prices.prices_sabtu ??
    0
  );

  // Discounts
  const discounts = villa.discounts || villa.diskon || [];

  const firstDayOfMonth = new Date(targetYear, targetMonth, 1);
  const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0);

  const prevMonthLastDay = new Date(targetYear, targetMonth, 0).getDate();
  const firstDayIndex = firstDayOfMonth.getDay(); // 0 = Sunday (Minggu)
  const lastDayIndex = lastDayOfMonth.getDay();
  const trailingDays = (7 - (lastDayIndex + 1)) % 7;

  // Previous month trailing days
  const prevDays: Array<{ day: number }> = [];
  for (let index = firstDayIndex - 1; index >= 0; index -= 1) {
    prevDays.push({ day: prevMonthLastDay - index });
  }

  // Current month days
  const currentDays: Array<{
    day: number;
    date: Date;
    formattedDate: string;
    isSold: boolean;
    isBooked: boolean;
    isMaintenance: boolean;
    base: number;
    final: number;
    hasDiscount: boolean;
    isToday: boolean;
  }> = [];

  for (let day = 1; day <= lastDayOfMonth.getDate(); day += 1) {
    const date = new Date(targetYear, targetMonth, day);
    const formattedDate = formatYMD(date);

    const isSold = soldDates.has(formattedDate);
    const isMaintenance = maintenanceDates.has(formattedDate);
    const isBooked = bookedDates.has(formattedDate);

    // Calculate pricing based on day of week: 0 = Sun, 5 = Fri, 6 = Sat
    const dayOfWeek = date.getDay();
    let base = priceWeekday;
    if (dayOfWeek === 5) base = priceFriday;
    else if (dayOfWeek === 6) base = priceWeekend;

    // Check discount
    let discountVal = 0;
    for (const d of discounts) {
      if (!d) continue;
      const dDate = d.date;
      const sDate = d.start_date;
      const eDate = d.end_date;
      if (dDate === formattedDate || (sDate && eDate && sDate <= formattedDate && formattedDate <= eDate)) {
        discountVal = Number(d.discount_percentage || d.percentage || d.discount || d.discount_value || 0);
        break;
      }
    }

    const final = discountVal > 0 && base > 0 ? Math.round(base * (1 - discountVal / 100)) : base;
    const hasDiscount = discountVal > 0 && base > final;

    const isToday =
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate();

    currentDays.push({
      day,
      date,
      formattedDate,
      isSold,
      isBooked,
      isMaintenance,
      base,
      final,
      hasDiscount,
      isToday,
    });
  }

  // Next month leading days
  const nextDays: Array<{ day: number }> = [];
  for (let day = 1; day <= trailingDays; day += 1) {
    nextDays.push({ day });
  }

  while (prevDays.length + currentDays.length + nextDays.length < 35) {
    const nextNum = nextDays.length + 1;
    nextDays.push({ day: nextNum });
  }

  type CalendarCell =
    | { type: 'outside'; day: number }
    | {
      type: 'current';
      day: number;
      date: Date;
      formattedDate: string;
      isSold: boolean;
      isBooked: boolean;
      isMaintenance: boolean;
      base: number;
      final: number;
      hasDiscount: boolean;
      isToday: boolean;
    };

  const allCells: CalendarCell[] = [
    ...prevDays.map((d) => ({ type: 'outside' as const, day: d.day })),
    ...currentDays.map((d) => ({ type: 'current' as const, ...d })),
    ...nextDays.map((d) => ({ type: 'outside' as const, day: d.day })),
  ];

  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < allCells.length; i += 7) {
    weeks.push(allCells.slice(i, i + 7));
  }

  // Format header date
  const isCurMonth = targetYear === today.getFullYear() && targetMonth === today.getMonth();
  const headerDay = isCurMonth
    ? today.getDate()
    : Math.min(today.getDate(), new Date(targetYear, targetMonth + 1, 0).getDate());
  const headerDateText = `${headerDay} ${MONTH_NAMES_SHORT[targetMonth]} ${targetYear}`;

  // Format last update
  const rawUpdate = villa.lastCalendarUpdate || villa.last_calendar_update;
  let lastUpdateText = '';
  if (rawUpdate) {
    const d = new Date(rawUpdate);
    if (!isNaN(d.getTime())) {
      const pad = (n: number) => n.toString().padStart(2, '0');
      lastUpdateText = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
  }
  if (!lastUpdateText) {
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    lastUpdateText = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }

  // Villa Specs
  const kapasitas = Number(villa.kapasitas ?? villa.capacity ?? 0);
  const bedrooms = Number(villa.bedroom ?? villa.bedrooms ?? 0);
  const hasPool = villa.private_pool !== false;

  return (
    <div
      id="calendar-container"
      data-villa-id={villa.id}
      style={{
        width: '100%',
        maxWidth: '460px',
        aspectRatio: '9 / 16',
        margin: '0 auto',
        backgroundColor: '#fafaff',
        padding: '16px 14px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Top Bar: Villa Name on left, Date on right */}
      <div className='space py-10'>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          marginBottom: '10px',
          padding: '0 2px',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              fontSize: '18px',
              fontFamily: 'serif',
              fontWeight: 400,
              color: '#111827',
              letterSpacing: '-0.2px',
            }}
          >
            {villaName}
          </span>

          <span
            style={{
              fontSize: '12.5px',
              fontWeight: 500,
              color: '#4b5563',
              letterSpacing: '-0.1px',
            }}
          >
            {headerDateText}
          </span>
        </div>

        {/* Villa Highlights / Specs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            fontSize: '11px',
            fontWeight: 500,
            color: '#757d88ff',
            gap: '6px',
            lineHeight: 1,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3.5px' }}>
            <Users style={{ width: '13px', height: '13px', color: '#4b5563' }} />
            <span>{kapasitas > 0 ? `${kapasitas} Orang` : '20 Orang'}</span>
          </span>
          <span>-</span>
          <span>{bedrooms > 0 ? `${bedrooms} Bedroom` : '4 Bedroom'}</span>
          {hasPool && (
            <>
              <span>-</span>
              <span>Private Pool</span>
            </>
          )}
        </div>
      </div>

      {/* Calendar Table filling 9:16 vertical poster space */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          border: '1px solid #1a1a1a',
          backgroundColor: '#ffffff',
          overflow: 'hidden',
        }}
      >
        {/* Table Header */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid #1a1a1a',
            backgroundColor: '#f9fafb',
            flexShrink: 0,
          }}
        >
          {DAYS_OF_WEEK_FULL.map((day, idx) => (
            <div
              key={day}
              style={{
                flex: 1,
                padding: '6px 1px',
                textAlign: 'center',
                fontSize: '11px',
                fontWeight: 600,
                color: '#111827',
                borderRight: idx < DAYS_OF_WEEK_FULL.length - 1 ? '1px solid #1a1a1a' : 'none',
                lineHeight: 1.2,
                boxSizing: 'border-box',
              }}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Table Body - Rows distribute height evenly */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {weeks.map((week, weekIdx) => (
            <div
              key={weekIdx}
              style={{
                flex: 1,
                display: 'flex',
                borderBottom: weekIdx < weeks.length - 1 ? '1px solid #1a1a1a' : 'none',
              }}
            >
              {week.map((cell, dayIdx) => {
                const isOutside = cell.type === 'outside';
                const key = cell.type === 'current' ? cell.formattedDate : `outside-${weekIdx}-${dayIdx}`;

                if (isOutside) {
                  return (
                    <div
                      key={key}
                      style={{
                        flex: 1,
                        position: 'relative',
                        borderRight: dayIdx < 6 ? '1px solid #1a1a1a' : 'none',
                        backgroundColor: '#fafafa',
                        overflow: 'hidden',
                        boxSizing: 'border-box',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: '4px',
                          left: '5px',
                          fontSize: '11px',
                          fontWeight: 400,
                          lineHeight: 1,
                          color: '#9ca3af',
                        }}
                      >
                        {cell.day}
                      </span>
                    </div>
                  );
                }

                const { isSold, isBooked, isMaintenance, base, final, hasDiscount, isToday } = cell;
                const hasPrice = final > 0;

                return (
                  <div
                    key={key}
                    style={{
                      flex: 1,
                      position: 'relative',
                      borderRight: dayIdx < 6 ? '1px solid #1a1a1a' : 'none',
                      backgroundColor: '#ffffff',
                      overflow: 'hidden',
                      boxSizing: 'border-box',
                    }}
                  >
                    {/* Date number in top-left */}
                    <span
                      style={{
                        position: 'absolute',
                        top: '4px',
                        left: '5px',
                        fontSize: '11px',
                        fontWeight: isToday ? 700 : 500,
                        lineHeight: 1,
                        color: isToday ? '#2563eb' : '#111827',
                        zIndex: 2,
                      }}
                    >
                      {cell.day}
                    </span>

                    {/* Center cell content */}
                    <div
                      style={{
                        position: 'absolute',
                        top: '52%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '100%',
                        height: '100%',
                        pointerEvents: 'none',
                      }}
                    >
                      {isMaintenance ? (
                        /* State 1: Maintenance (Red X Icon from Logo.tsx) */
                        <div style={{ width: '28px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <IfMaintenanceIcon style={{ width: '100%', height: '100%' }} />
                        </div>
                      ) : (isBooked || isSold) ? (
                        /* State 2: Booked / Sold (Red Ribbon Badge from Logo.tsx) */
                        <div style={{ width: '30px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <IfBookIcon style={{ width: '100%', height: '100%' }} />
                        </div>
                      ) : hasDiscount ? (
                        /* State 3: Discounted Price (Red strikethrough base + dark final) */
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transform: 'rotate(-55deg)',
                            transformOrigin: 'center center',
                            whiteSpace: 'nowrap',
                            lineHeight: 1.15,
                          }}
                        >
                          <span
                            style={{
                              fontSize: '9px',
                              color: '#e11d48',
                              textDecoration: 'line-through',
                              fontWeight: 500,
                              letterSpacing: '-0.2px',
                            }}
                          >
                            {formatPrice(base)}
                          </span>
                          <span
                            style={{
                              fontSize: '9.5px',
                              color: '#111827',
                              fontWeight: 600,
                              letterSpacing: '-0.2px',
                            }}
                          >
                            {formatPrice(final)}
                          </span>
                        </div>
                      ) : hasPrice ? (
                        /* State 4: Normal Price */
                        <span
                          style={{
                            transform: 'rotate(-55deg)',
                            transformOrigin: 'center center',
                            fontSize: '9.5px',
                            fontWeight: 500,
                            letterSpacing: '-0.2px',
                            whiteSpace: 'nowrap',
                            color: '#111827',
                          }}
                        >
                          {formatPrice(final)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar: Legend on left, Last Update on right */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '10px',
          padding: '0 2px',
          fontSize: '11px',
          color: '#111827',
          flexShrink: 0,
        }}
      >
        {/* Legend: Booked (badge) & Maintenance (X) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <div style={{ width: '15px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IfBookIcon style={{ width: '100%', height: '100%' }} />
            </div>
            <span style={{ fontSize: '11px', color: '#111827', lineHeight: 1, fontWeight: 500 }}>Booked</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <div style={{ width: '14px', height: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IfMaintenanceIcon style={{ width: '100%', height: '100%' }} />
            </div>
            <span style={{ fontSize: '11px', color: '#111827', lineHeight: 1, fontWeight: 500 }}>Maintenance</span>
          </div>
        </div>

        {/* Last Update */}
        <div
          style={{
            fontSize: '10px',
            color: '#6b6b6bff',
            whiteSpace: 'nowrap',
          }}
        >
          <span>Updated :</span> <span style={{ color: '#3737e3ff' }}>{lastUpdateText} WIB</span>
        </div>

      </div>
      <div style={
        {
          flex: 0.1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '4px',
          padding: '24px',
          fontSize: '14px',
          color: '#6b6b6b',
        }
      }

      > <Globe className='w-3 h-3' />
        <small>www.mamangaldi.com</small>
      </div>
    </div>
  );
};

export default NewCalendar;
