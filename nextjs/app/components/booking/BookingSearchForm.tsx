'use client';

import { useTranslations } from 'next-intl';
import { format } from 'date-fns';
import {
    DollarSign,
    Calendar,
    Users,
    Search as SearchIcon,
    AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Field,
    FieldDescription,
    FieldLabel,
} from "@/components/ui/field"
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from "@/components/ui/input-group"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BookingSearchFilters } from '@/app/types/booking-plan';

interface BookingSearchFormProps {
    filters: BookingSearchFilters;
    errors: string[];
    onFilterChange: (field: keyof BookingSearchFilters, value: any) => void;
    onSearch: () => void;
}

export default function BookingSearchForm({
    filters,
    errors,
    onFilterChange,
    onSearch,
}: BookingSearchFormProps) {
    const t = useTranslations('bookingPlan') as any;

    // Format number to Rupiah format (1000000 -> 1.000.000)
    const formatRupiah = (value: number): string => {
        if (!value) return '';
        return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    };

    // Parse Rupiah format back to number (1.000.000 -> 1000000)
    const parseRupiah = (value: string): number => {
        const cleaned = value.replace(/\./g, '');
        return parseInt(cleaned) || 0;
    };

    // Validation: Check if all required fields are filled
    const isFormValid =
        filters.budget > 0 &&
        filters.checkIn &&
        filters.checkOut &&
        filters.capacity > 0 &&
        errors.length === 0;

    // Calculate minimum checkout date (next day after checkin)
    const minCheckoutDate = filters.checkIn
        ? (() => {
            const date = new Date(filters.checkIn);
            date.setDate(date.getDate() + 1);
            return date;
        })()
        : new Date();

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-xl sm:text-2xl flex items-center gap-2">
                    <SearchIcon className="w-5 sm:w-6 h-5 sm:h-6" />
                    {t('searchForm.title')}
                </CardTitle>
                <CardDescription className='sr-only'>{t('searchForm.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 gap-6 mb-6">
                    {/* Budget Input */}
                    <Field className="max-w-sm">
                        <FieldLabel htmlFor="budget-input" >
                            {t('searchForm.budget')}
                        </FieldLabel>
                        <InputGroup>
                            <InputGroupInput
                                id="budget-input"
                                type="text"
                                inputMode="numeric"
                                placeholder="1.000.000"
                                value={formatRupiah(filters.budget)}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                    const numericValue = parseRupiah(e.target.value);
                                    onFilterChange('budget', numericValue);
                                }}
                            />
                            <InputGroupAddon align="inline-start">
                                <span className="text-muted-foreground text-sm font-medium">Rp</span>
                            </InputGroupAddon>
                        </InputGroup>
                    </Field>

                    {/* Check-in Input */}
                    <Field className="max-w-sm">
                        <FieldLabel htmlFor="checkin-input" >
                            {t('searchForm.checkin')}
                        </FieldLabel>
                        <InputGroup>
                            <InputGroupInput
                                id="checkin-input"
                                type="date"
                                value={filters.checkIn}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => onFilterChange('checkIn', e.target.value)}
                                className="w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
                            />
                            <InputGroupAddon align="inline-start">
                                <Calendar className="w-4 h-4 " />
                            </InputGroupAddon>
                        </InputGroup>
                    </Field>

                    {/* Check-out Input */}
                    <Field className="max-w-sm">
                        <FieldLabel htmlFor="checkout-input" >
                            {t('searchForm.checkout')}
                        </FieldLabel>
                        <InputGroup>
                            <InputGroupInput
                                id="checkout-input"
                                type="date"
                                value={filters.checkOut}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => onFilterChange('checkOut', e.target.value)}
                                min={format(minCheckoutDate, 'yyyy-MM-dd')}
                                className="w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
                            />
                            <InputGroupAddon align="inline-start">
                                <Calendar className="w-4 h-4 " />
                            </InputGroupAddon>
                        </InputGroup>
                    </Field>

                    {/* Capacity Input */}
                    <Field className="max-w-sm">
                        <FieldLabel htmlFor="capacity-input" >
                            {t('searchForm.capacity')}
                        </FieldLabel>
                        <InputGroup>
                            <InputGroupInput
                                id="capacity-input"
                                type="number"
                                placeholder="4"
                                min="1"
                                max="200"
                                value={filters.capacity || ''}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => onFilterChange('capacity', parseInt(e.target.value) || 1)}
                            />
                            <InputGroupAddon align="inline-start">
                                <Users className="w-4 h-4 " />
                            </InputGroupAddon>
                        </InputGroup>
                    </Field>
                </div>

                {/* Error Messages */}
                {errors.length > 0 && (
                    <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                        <div className="flex gap-3">
                            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                                {errors.map((error, idx) => (
                                    <p key={idx} className="text-sm text-destructive font-medium">
                                        {error}
                                    </p>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Search Button */}
                <Button
                    onClick={onSearch}
                    disabled={!isFormValid}
                    size="lg"
                    className="w-full h-12 text-base font-semibold rounded-lg shadow-lg shadow-primary/20"
                >
                    <SearchIcon className="w-5 h-5 mr-2" />
                    {t('searchForm.button')}
                </Button>
            </CardContent>
        </Card>
    );
}
