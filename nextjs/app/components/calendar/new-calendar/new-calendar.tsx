'use client';

import React from 'react';
import Link from 'next/link';
import { VillaData, HargaFormat } from '../types';
import { formatYMD, getPriceInfo } from '../utils';
import { ifBook as IfBookIcon, ifMaintenance as IfMaintenanceIcon } from '@/components/Logo';

interface NewCalendarProps {
    villaData: VillaData;
    year?: number | null;
    month?: number | null;
    hargaFormat?: HargaFormat;
    villaName?: string;
    villaSlug?: string;
    templateLastUpdateInfo?: { iso: string; formatted: string } | null;
    headerBackgroundImage?: string | null;
    hideGallery?: boolean;
}

const DAYS_OF_WEEK_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const resolveDateSet = (dates?: string[]): Set<string> => {
    return new Set<string>(dates || []);
};

const formatPrice = (val: number): string => {
    if (!val || val <= 0) return '';
    return new Intl.NumberFormat('id-ID').format(Math.round(val));
};

const formatHeaderDate = (targetYear: number, targetMonth: number): string => {
    try {
        const now = new Date();
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Jakarta',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(now).split('-');
        const curYear = parseInt(parts[0], 10);
        const curMonth = parseInt(parts[1], 10) - 1;
        const curDay = parseInt(parts[2], 10);

        const isCurrentMonth = targetYear === curYear && targetMonth === curMonth;
        const day = isCurrentMonth
            ? curDay
            : Math.min(curDay, new Date(targetYear, targetMonth + 1, 0).getDate());
        const monthStr = MONTH_NAMES_SHORT[targetMonth] || 'Sep';
        return `${day} ${monthStr} ${targetYear}`;
    } catch {
        const monthStr = MONTH_NAMES_SHORT[targetMonth] || 'Sep';
        return `1 ${monthStr} ${targetYear}`;
    }
};

const formatLastUpdate = (
    lastUpdate?: string | null,
    templateInfo?: { iso: string; formatted: string } | null
): string => {
    if (templateInfo?.formatted) {
        return templateInfo.formatted;
    }
    const raw = lastUpdate || templateInfo?.iso;
    const d = raw ? new Date(raw) : new Date();
    if (isNaN(d.getTime())) return '';
    try {
        const parts = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Jakarta',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        }).formatToParts(d);
        const map: Record<string, string> = {};
        for (const p of parts) map[p.type] = p.value;
        return `${map.day}/${map.month}/${map.year} ${map.hour}:${map.minute}`;
    } catch {
        return '';
    }
};

const NewCalendar: React.FC<NewCalendarProps> = ({
    villaData,
    year = null,
    month = null,
    villaName = villaData?.name || '',
    villaSlug = villaData?.slug,
    templateLastUpdateInfo = null,
}) => {
    const today = new Date();
    const todayParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(today).split('-');
    const todayStr = `${todayParts[0]}-${todayParts[1]}-${todayParts[2]}`;

    const targetYear = year ?? today.getFullYear();
    const targetMonth = month ?? today.getMonth();

    const bookedDates = resolveDateSet(villaData.bookedDates || (villaData as any).booked_dates);
    const soldDates = resolveDateSet((villaData as any).soldDates || (villaData as any).sold_dates);
    const maintenanceDates = resolveDateSet(
        (villaData as any).maintenanceDates ||
        (villaData as any).maintenance_dates ||
        (villaData as any).blockedDates ||
        (villaData as any).blocked_dates ||
        (villaData as any).blockDates ||
        (villaData as any).block_dates
    );

    const firstDayOfMonth = new Date(targetYear, targetMonth, 1);
    const lastDayOfMonth = new Date(targetYear, targetMonth + 1, 0);

    const prevMonthLastDay = new Date(targetYear, targetMonth, 0).getDate();
    const firstDayIndex = firstDayOfMonth.getDay(); // 0 = Minggu (Sunday)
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
        isPast?: boolean;
    }> = [];

    const dateList: any[] = (villaData as any).dates || [];

    for (let day = 1; day <= lastDayOfMonth.getDate(); day += 1) {
        const date = new Date(targetYear, targetMonth, day);
        const formattedDate = formatYMD(date);

        const isPast = formattedDate < todayStr;
        const isToday = formattedDate === todayStr;

        if (isPast) {
            currentDays.push({
                day,
                date,
                formattedDate,
                isSold: false,
                isBooked: false,
                isMaintenance: false,
                base: 0,
                final: 0,
                hasDiscount: false,
                isToday: false,
                isPast: true,
            });
            continue;
        }

        const dateObj = dateList.find((d: any) => d.date === formattedDate);

        const isSold = soldDates.has(formattedDate) ||
            Boolean(dateObj?.is_sold || dateObj?.events?.is_sold || dateObj?.status === 'sold');

        const isMaintenance = maintenanceDates.has(formattedDate) ||
            Boolean(
                dateObj?.is_maintenance || dateObj?.events?.is_maintenance || dateObj?.status === 'maintenance' ||
                dateObj?.is_block || dateObj?.is_blocked || dateObj?.is_calendar_block ||
                dateObj?.status === 'blocked' || dateObj?.status === 'block' ||
                dateObj?.events?.is_block || dateObj?.events?.is_blocked || dateObj?.events?.is_calendar_block
            );

        const isBooked = bookedDates.has(formattedDate) ||
            Boolean(dateObj?.is_booked || dateObj?.events?.is_booked || dateObj?.status === 'book' || dateObj?.status === 'booked');

        const { base, final, discount } = getPriceInfo(date, villaData);
        const hasDiscount = Boolean(discount && base > 0 && final > 0 && base > final);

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
            isPast: false,
        });
    }

    // Next month leading days
    const nextDays: Array<{ day: number }> = [];
    for (let day = 1; day <= trailingDays; day += 1) {
        nextDays.push({ day });
    }

    // Ensure at least 5 rows (35 cells) to match the layout in the design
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
            isPast?: boolean;
        };

    const allCells: CalendarCell[] = [
        ...prevDays.map((d) => ({ type: 'outside' as const, day: d.day })),
        ...currentDays.map((d) => ({ type: 'current' as const, ...d })),
        ...nextDays.map((d) => ({ type: 'outside' as const, day: d.day })),
    ];

    // Chunk into weeks (7 cells each)
    const weeks: CalendarCell[][] = [];
    for (let i = 0; i < allCells.length; i += 7) {
        weeks.push(allCells.slice(i, i + 7));
    }

    const headerDateText = formatHeaderDate(targetYear, targetMonth);
    const rawLastUpdate =
        villaData.lastCalendarUpdate ||
        (villaData as any).last_calendar_update ||
        (villaData as any).updated_at ||
        (villaData as any).last_update;
    const lastUpdateText = formatLastUpdate(rawLastUpdate, templateLastUpdateInfo);

    return (
        <div
            style={{
                width: '100%',
                backgroundColor: '#ffffff',
                padding: '12px 10px',
                boxSizing: 'border-box',
                fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}
        >
            {/* Top Bar: Villa Name on left, Date on right */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    marginBottom: '8px',
                    padding: '0 2px',
                }}
            >
                {villaSlug ? (
                    <Link
                        href={`/calendar/${villaSlug}`}
                        title={villaName}
                        style={{
                            fontSize: '15px',
                            fontWeight: 400,
                            color: '#111827',
                            textDecoration: 'none',
                            letterSpacing: '-0.2px',
                        }}
                    >
                        {villaName}
                    </Link>
                ) : (
                    <span
                        style={{
                            fontSize: '15px',
                            fontWeight: 400,
                            color: '#111827',
                            letterSpacing: '-0.2px',
                        }}
                    >
                        {villaName}
                    </span>
                )}

                <span
                    style={{
                        fontSize: '12px',
                        fontWeight: 400,
                        color: '#111827',
                        letterSpacing: '-0.1px',
                    }}
                    suppressHydrationWarning
                >
                    {headerDateText}
                </span>
            </div>

            {/* Calendar Table Matching Design */}
            <table
                style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    tableLayout: 'fixed',
                    border: '1px solid #1a1a1a',
                    backgroundColor: '#ffffff',
                }}
            >
                <thead>
                    <tr>
                        {DAYS_OF_WEEK_FULL.map((day) => (
                            <th
                                key={day}
                                style={{
                                    border: '1px solid #1a1a1a',
                                    padding: '5px 2px',
                                    textAlign: 'center',
                                    fontSize: '11px',
                                    fontWeight: 400,
                                    color: '#111827',
                                    backgroundColor: '#ffffff',
                                    lineHeight: 1.2,
                                }}
                            >
                                {day}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {weeks.map((week, weekIdx) => (
                        <tr key={weekIdx}>
                            {week.map((cell, dayIdx) => {
                                const isOutside = cell.type === 'outside';
                                const isPast = cell.type === 'current' && cell.isPast;
                                const key = cell.type === 'current' ? cell.formattedDate : `outside-${weekIdx}-${dayIdx}`;

                                if (isOutside || isPast) {
                                    return (
                                        <td
                                            key={key}
                                            style={{
                                                border: '1px solid #1a1a1a',
                                                height: '76px',
                                                position: 'relative',
                                                verticalAlign: 'top',
                                                padding: 0,
                                                overflow: 'hidden',
                                                backgroundColor: isPast ? '#f9fafb' : '#ffffff',
                                                cursor: isPast ? 'not-allowed' : 'default',
                                            }}
                                        >
                                            <span
                                                style={{
                                                    position: 'absolute',
                                                    top: '3px',
                                                    left: '4px',
                                                    fontSize: '11px',
                                                    fontWeight: 400,
                                                    lineHeight: 1,
                                                    color: '#9ca3af',
                                                }}
                                                suppressHydrationWarning
                                            >
                                                {cell.day}
                                            </span>
                                        </td>
                                    );
                                }

                                const { isSold, isBooked, isMaintenance, base, final, hasDiscount, isToday } = cell;
                                const hasPrice = final > 0;

                                return (
                                    <td
                                        key={key}
                                        style={{
                                            border: '1px solid #1a1a1a',
                                            height: '76px',
                                            position: 'relative',
                                            verticalAlign: 'top',
                                            padding: 0,
                                            overflow: 'hidden',
                                            backgroundColor: '#ffffff',
                                        }}
                                    >
                                        {/* Date number in top-left */}
                                        <span
                                            style={{
                                                position: 'absolute',
                                                top: '3px',
                                                left: '4px',
                                                fontSize: '11px',
                                                fontWeight: isToday ? 700 : 400,
                                                lineHeight: 1,
                                                color: '#111827',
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
                                                /* State 2: Booked / Sold (Red Badge Icon from Logo.tsx) */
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
                                                            fontWeight: 400,
                                                            letterSpacing: '-0.2px',
                                                        }}
                                                    >
                                                        {formatPrice(base)}
                                                    </span>
                                                    <span
                                                        style={{
                                                            fontSize: '9.5px',
                                                            color: '#111827',
                                                            fontWeight: 400,
                                                            letterSpacing: '-0.2px',
                                                        }}
                                                    >
                                                        {formatPrice(final)}
                                                    </span>
                                                </div>
                                            ) : hasPrice ? (
                                                /* State 4: Normal Price (Dark rotated price) */
                                                <span
                                                    style={{
                                                        transform: 'rotate(-55deg)',
                                                        transformOrigin: 'center center',
                                                        fontSize: '9.5px',
                                                        fontWeight: 400,
                                                        letterSpacing: '-0.2px',
                                                        whiteSpace: 'nowrap',
                                                        color: '#111827',
                                                    }}
                                                >
                                                    {formatPrice(final)}
                                                </span>
                                            ) : null}
                                        </div>
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Bottom Bar: Legend on left, Last Update on right */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: '9px',
                    padding: '0 2px',
                    fontSize: '11px',
                    color: '#111827',
                }}
            >
                {/* Legend: Booked (badge) & Maintenance (X) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <div style={{ width: '15px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <IfBookIcon style={{ width: '100%', height: '100%' }} />
                        </div>
                        <span style={{ fontSize: '11px', color: '#111827', lineHeight: 1 }}>Booked</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <div style={{ width: '14px', height: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <IfMaintenanceIcon style={{ width: '100%', height: '100%' }} />
                        </div>
                        <span style={{ fontSize: '11px', color: '#111827', lineHeight: 1 }}>Maintenance</span>
                    </div>
                </div>

                {/* Last Update */}
                <div
                    style={{
                        fontSize: '10.5px',
                        color: '#111827',
                        whiteSpace: 'nowrap',
                    }}
                    suppressHydrationWarning
                >
                    Last Update : {lastUpdateText}
                </div>
            </div>
        </div>
    );
};

export default NewCalendar;