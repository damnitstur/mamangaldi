'use client';

import React, { useState, useMemo } from 'react';
import { type DateRange } from 'react-day-picker';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from '@/components/ui/button';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    InputGroupText,
} from "@/components/ui/input-group"
import { Calendar, CalendarDayButton } from '@/components/ui/calendar';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    SelectLabel,
    SelectGroup
} from "@/components/ui/select"
import {
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSeparator,
    FieldSet,
} from '@/components/ui/field';
import { CircleSmall } from 'lucide-react';
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { VillaData, HargaFormat } from './types';
import { formatYMD, formatHargaSingkat, getPriceInfo, isPastDate } from './utils';
import { useRef } from 'react';
import { BOOKING_ADMINS, type BookingAdmin } from '@/app/lib/booking-admins';
interface SingleVillaCalendarProps {
    villaData: VillaData;
    villaSlug: string;
    hargaFormat?: HargaFormat;
}

export const SingleVillaCalendar: React.FC<SingleVillaCalendarProps> = ({
    villaData,
    villaSlug,
    hargaFormat = 'jt',
}) => {
    const today = new Date();
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);

    // Booking form data
    const [bookingData, setBookingData] = useState({
        customerName: '',
        capacity: '1',
        selectedAdmin: '',
    });

    // Resolve booked dates & maintenance dates
    const bookedDates = useMemo(() => new Set(villaData.bookedDates || (villaData as any).booked_dates || []), [villaData]);
    const maintenanceDates = useMemo(() => new Set((villaData as any).maintenanceDates || (villaData as any).maintenance_dates || []), [villaData]);

    // Check if legend is visible (triggered by date selection)
    const isLegendVisible = !!(dateRange?.from && dateRange?.to);

    // Check if device is mobile
    const isMobile = useIsMobile();

    const admins: BookingAdmin[] = BOOKING_ADMINS;

    const handleDateRangeChange = (newRange: DateRange | undefined) => {
        // Only allow valid date ranges
        if (newRange?.from && newRange?.to) {
            // Prevent selecting past dates
            if (isPastDate(newRange.from, today) || isPastDate(newRange.to, today)) {
                return;
            }

            // Prevent selecting booked or maintenance dates
            const from = newRange.from;
            const to = newRange.to;
            for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
                const formatted = formatYMD(d);
                if (bookedDates.has(formatted) || maintenanceDates.has(formatted)) {
                    return;
                }
            }
        }
        setDateRange(newRange);
    };

    const handleBookingSubmit = async () => {
        if (!dateRange?.from || !dateRange?.to || !bookingData.customerName.trim() || !bookingData.capacity || !bookingData.selectedAdmin) {
            return;
        }

        const selectedAdmin = admins.find(a => a.id === bookingData.selectedAdmin);
        if (!selectedAdmin) return;

        // Direct WhatsApp flow (API booking disabled)

        // Format message for WhatsApp
        const checkInFormatted = format(dateRange.from!, 'dd MMMM yyyy', { locale: id });
        const checkOutFormatted = format(dateRange.to!, 'dd MMMM yyyy', { locale: id });

        const message = `halo admin aku ${bookingData.customerName}, infoin aku villa berikut\n${villaData.name}\nCheck-in : ${checkInFormatted}\nCheck-out : ${checkOutFormatted}\nKapasitas : ${bookingData.capacity} orang`;

        // Open WhatsApp
        const whatsappUrl = `${selectedAdmin.whatsappUrl}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');

        // Reset form
        setDateRange(undefined);
        setBookingData({ customerName: '', capacity: '1', selectedAdmin: admins[0]?.id || '' });
    };
    const containerRef = useRef<HTMLDivElement>(null)

    const isBookingComplete = dateRange?.from && dateRange?.to && bookingData.customerName.trim() && bookingData.capacity && bookingData.selectedAdmin;
    return (
        <div ref={containerRef} className="w-full flex flex-col gap-4 relative p-2.5">

            {/*header*/}
            <div className="relative">
                <div className="container text-center flex flex-col justify-center items-center">
                    <span className="text-2xl font-bold capitalize">{villaData.name}</span>

                </div>
            </div>
            {/* Calendar Component */}
            <Card className="w-full p-0">
                <CardContent className="p-0">
                    <Calendar
                        mode="range"
                        selected={dateRange}
                        onSelect={handleDateRangeChange}
                        numberOfMonths={isMobile ? 1 : 2}
                        captionLayout="dropdown"
                        className="[--cell-size:--spacing(10)] md:[--cell-size:--spacing(12)] w-full"
                        disabled={(date) =>
                            isPastDate(date, today) || bookedDates.has(formatYMD(date)) || maintenanceDates.has(formatYMD(date))
                        }
                        components={{
                            DayButton: ({ children, modifiers, day, ...props }) => {
                                const isWeekend = day.date.getDay() === 0 || day.date.getDay() === 6;
                                const priceInfo = getPriceInfo(day.date, villaData);
                                const isPastDay = isPastDate(day.date, today);
                                const dateYMD = formatYMD(day.date);
                                const isMaintenance = maintenanceDates.has(dateYMD);
                                const isBooked = bookedDates.has(dateYMD);

                                const dateStyle = !isPastDay && isMaintenance
                                    ? 'text-amber-600 font-bold'
                                    : !isPastDay && isBooked
                                    ? 'line-through text-red-600 font-bold'
                                    : '';

                                return (
                                    <CalendarDayButton day={day} modifiers={modifiers} {...props}>
                                        <span className={dateStyle}>
                                            {children}
                                        </span>
                                        {!modifiers.outside && (
                                            !isPastDay && isMaintenance ? (
                                                <div className="text-[9px] mt-1 font-bold text-amber-600 uppercase tracking-tight">
                                                    Maint
                                                </div>
                                            ) : (
                                                <div className={`text-xs mt-1 ${priceInfo.discount ? 'text-green-600 font-bold' : 'text-foreground'} ${dateStyle}`}>
                                                    {formatHargaSingkat(priceInfo.final, hargaFormat)}
                                                </div>
                                            )
                                        )}
                                    </CalendarDayButton>
                                );
                            },
                        }}
                    />
                    <CardFooter className="justify-center border-t pt-4 pb-2 mt-4">
                        <div className="flex flex-col gap-4 text-xs sm:text-sm">
                            <div className='flex gap-4 sm:gap-6 flex-wrap justify-center'>
                                <div className="flex items-center gap-1.5">
                                    <CircleSmall className='text-destructive' />
                                    <span className="text-muted-foreground">Booked / Terisi</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <CircleSmall className='text-amber-500' />
                                    <span className="text-muted-foreground">Maintenance</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <CircleSmall className='text-green-600' />
                                    <span className="text-muted-foreground">Promo / Diskon</span>
                                </div>
                            </div>
                            <div className='text-center text-muted-foreground text-xs'>
                                <small>Pilih tanggal untuk melihat estimasi dan memesan</small>
                            </div>
                        </div>
                    </CardFooter>
                </CardContent>
            </Card>

            {/* Booking Legend & Form - Only show when dates selected */}
            {isLegendVisible && (
                <Card className="w-full">
                    <CardContent>
                        <FieldGroup>
                            <FieldSet>
                                <FieldLegend>Informasi Booking</FieldLegend>
                                <FieldDescription>
                                    {dateRange?.from && dateRange?.to && (
                                        <div className='flex flex-col pl-4 border-l-2 border-l-secondary'>
                                            <div className='flex gap-2'>
                                                <span >Check-in:</span>
                                                <span className="font-semibold">{dateRange.from.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                            </div>
                                            <div className='flex gap-2'>
                                                <span >Check-out:</span>
                                                <span className="font-semibold">{dateRange.to.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                            </div>
                                            <span>({Math.ceil((dateRange.to.getTime() - dateRange.from.getTime()) / (1000 * 60 * 60 * 24))} malam)</span>
                                        </div>
                                    )}
                                </FieldDescription>
                                <FieldSeparator />
                                <FieldGroup>
                                    <Field>
                                        <FieldLabel className='sr-only'>Nama kamu</FieldLabel>
                                        <InputGroup>
                                            <InputGroupInput
                                                placeholder="Tulis nama kamu..."
                                                value={bookingData.customerName}
                                                onChange={(e) => setBookingData({ ...bookingData, customerName: e.target.value })}
                                            />
                                            <InputGroupAddon>
                                                <InputGroupText>Nama</InputGroupText>
                                            </InputGroupAddon>
                                        </InputGroup>

                                    </Field>
                                    <Field>
                                        <FieldLabel className='sr-only'>Kapasitas</FieldLabel>
                                        <InputGroup>
                                            <InputGroupInput
                                                type="number"
                                                min="1"
                                                placeholder="Jumlah orang"
                                                value={bookingData.capacity}
                                                onChange={(e) => setBookingData({ ...bookingData, capacity: e.target.value })}
                                            />
                                            <InputGroupAddon>
                                                <InputGroupText>Kapasitas</InputGroupText>
                                            </InputGroupAddon>
                                            <InputGroupAddon align="inline-end">
                                                orang
                                            </InputGroupAddon>
                                        </InputGroup>
                                    </Field>

                                    <Field>
                                        <FieldLabel>Pilih Admin</FieldLabel>
                                        <Select
                                            value={bookingData.selectedAdmin}
                                            onValueChange={(value) =>
                                                setBookingData({ ...bookingData, selectedAdmin: value })
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Pilih admin..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    <SelectLabel>Pilih admin</SelectLabel>
                                                    {admins.map((admin) => (
                                                        <SelectItem key={admin.id} value={admin.id}>
                                                            {admin.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </Field>
                                    {/* Submit Button Field */}
                                    <Field>
                                        <Button
                                            onClick={handleBookingSubmit}
                                            disabled={!isBookingComplete}
                                            className="disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 w-full"
                                            size="lg"
                                        >
                                            Chat WhatsApp
                                        </Button>
                                    </Field>
                                </FieldGroup>
                            </FieldSet>
                        </FieldGroup>

                    </CardContent>
                </Card >
            )}

            {/* Padding to prevent content being hidden */}
            <div className="h-8" />
        </div >
    );
};

export default SingleVillaCalendar;
