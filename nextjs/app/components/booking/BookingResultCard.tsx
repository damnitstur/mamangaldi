'use client';

import { useTranslations } from 'next-intl';
import { ChevronRight, Users, BedDouble } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/app/lib/booking-calculator';
import { BookingSearchResult } from '@/app/types/booking-plan';

interface ResultCardProps {
    result: BookingSearchResult;
    budget: number;
}

export default function BookingResultCard({ result }: ResultCardProps) {
    const t = useTranslations('bookingPlan') as any;
    const { villa, averagePrice, isExactMatch, reason } = result;

    return (
        <Card className="group relative overflow-hidden hover:shadow-xl transition-all duration-300">

            {/* TOP BADGE */}
            <div className="absolute top-2 sm:top-3 right-2 sm:right-3 z-10">
                {isExactMatch ? (
                    <Badge className="bg-green-600 text-white text-xs">
                        Cocok banget
                    </Badge>
                ) : (
                    <Badge variant="secondary" className="text-xs">
                        Alternatif
                    </Badge>
                )}
            </div>

            <CardContent className="p-4 sm:p-5 space-y-3 sm:space-y-4">

                {/* TITLE */}
                <div>
                    <h3 className="text-base sm:text-lg font-semibold leading-tight">
                        {villa.name}
                    </h3>
                </div>

                {/* MAIN PRICE */}
                <div>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                        Mulai dari
                    </p>
                    <p className="text-xl sm:text-2xl font-bold">
                        {formatPrice(averagePrice)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        per malam
                    </p>
                </div>

                {/* QUICK INFO */}
                <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                        <Users className="w-4 h-4 flex-shrink-0" />
                        <span>{villa.capacity} orang</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <BedDouble className="w-4 h-4 flex-shrink-0" />
                        <span>{villa.bedrooms} kamar</span>
                    </div>
                </div>

                {/* REASON */}
                {reason && (
                    <div className="text-xs sm:text-sm bg-muted p-2 sm:p-3 rounded-lg">
                        {reason}
                    </div>
                )}

                <Separator />

                {/* PRICE BREAKDOWN (SECONDARY INFO) */}
                <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
                    <div className='col-[1/1]'>
                        <p className="text-muted-foreground">Min–Kam</p>
                        <p className="font-semibold">{formatPrice(villa.pricing.weekday)}</p>
                    </div>
                    <div className='col-[2/2]'>
                        <p className="text-muted-foreground">Jumat</p>
                        <p className="font-semibold">{formatPrice(villa.pricing.friday)}</p>
                    </div>
                    <div className='col-span-full'>
                        <p className="text-muted-foreground">Sabtu</p>
                        <p className="font-semibold">{formatPrice(villa.pricing.weekend)}</p>
                    </div>
                </div>

                {/* CTA */}
                <Button
                    className="w-full mt-2 h-10 sm:h-11 font-semibold text-sm sm:text-base"
                    variant={isExactMatch ? 'default' : 'outline'}
                >
                    {isExactMatch ? 'Booking sekarang' : 'Lihat detail'}
                    <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
            </CardContent>
        </Card>
    );
}