'use client';

import { useTranslations } from 'next-intl';
import { format } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { AlertCircle, CheckCircle2, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/app/lib/booking-calculator';
import { BookingSearchFilters, BookingSearchResult } from '@/app/types/booking-plan';
import BookingResultCard from './BookingResultCard';

interface BookingSearchResultsProps {
    matches: BookingSearchResult[];
    recommendations: BookingSearchResult[];
    filters: BookingSearchFilters;
    onTryAgain: () => void;
}

export default function BookingSearchResults({
    matches,
    recommendations,
    filters,
    onTryAgain,
}: BookingSearchResultsProps) {
    const t = useTranslations('bookingPlan') as any;

    const totalResults = matches.length + recommendations.length;

    return (
        <>
            {/* Summary Card */}
            <Card className="mb-6 sm:mb-8 bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
                <CardContent className="pt-4 sm:pt-6">
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground uppercase">
                                {t('results.budget')}
                            </p>
                            <p className="text-base sm:text-lg font-bold">{formatPrice(filters.budget)}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground uppercase">
                                {t('results.dates')}
                            </p>
                            <p className="text-xs sm:text-sm font-semibold">
                                {format(new Date(filters.checkIn), 'MMM dd', { locale: idLocale })} -{' '}
                                {format(new Date(filters.checkOut), 'MMM dd', { locale: idLocale })}
                            </p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground uppercase">
                                {t('results.capacity')}
                            </p>
                            <p className="text-base sm:text-lg font-bold">{filters.capacity} {t('results.guests')}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground uppercase">
                                {t('results.found')}
                            </p>
                            <p className="text-base sm:text-lg font-bold ">{totalResults} {t('results.villas')}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Exact Matches Section */}
            {matches.length > 0 && (
                <div className="mb-6 sm:mb-8">
                    <div className="flex items-center gap-2 mb-4">
                        <CheckCircle2 className="w-5 sm:w-6 h-5 sm:h-6 text-green-600 flex-shrink-0" />
                        <h2 className="text-lg sm:text-2xl font-bold">{t('results.matchYourBudget')}</h2>
                        <Badge className="bg-green-600 text-white text-xs">{matches.length}</Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">{matches.map((result) => (
                        <BookingResultCard key={result.villa.id} result={result} budget={filters.budget} />
                    ))}
                    </div>
                </div>
            )}

            {/* Recommendations Section */}
            {recommendations.length > 0 && matches.length === 0 && (
                <div className="mb-6 sm:mb-8">
                    <div className="flex items-center gap-2 mb-4">
                        <TrendingDown className="w-5 sm:w-6 h-5 sm:h-6 text-amber-600 flex-shrink-0" />
                        <h2 className="text-lg sm:text-2xl font-bold">{t('results.recommendations')}</h2>
                        <Badge variant="outline" className="text-xs">{recommendations.length}</Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                        {recommendations.map((result) => (
                            <BookingResultCard key={result.villa.id} result={result} budget={filters.budget} />
                        ))}
                    </div>
                </div>
            )}

            {/* No Results */}
            {matches.length === 0 && recommendations.length === 0 && (
                <Card className="mb-6 sm:mb-8 border-l-4 border-l-amber-500">
                    <CardContent className="pt-6 sm:pt-8 pb-6 sm:pb-8">
                        <div className="text-center space-y-4">
                            <AlertCircle className="w-10 sm:w-12 h-10 sm:h-12 text-amber-600 mx-auto" />
                            <h3 className="text-lg sm:text-xl font-bold">{t('results.noResults')}</h3>
                            <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto">
                                {t('results.noResultsDescription')}
                            </p>
                            <Button variant="outline" onClick={onTryAgain}>
                                {t('results.tryAgain')}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}
        </>
    );
}
