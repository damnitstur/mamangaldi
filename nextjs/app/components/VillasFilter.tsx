'use client';

import { useState, useMemo, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Users, BedDouble, Bath, Car, MountainSnow } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Field,
    FieldLabel,
    FieldSet,
    FieldLegend,
    FieldGroup,
} from '@/components/ui/field';
import { Checkbox } from '@/components/ui/checkbox';
import { Villa } from '@/app/types/villa';

interface VillasFilterProps {
    isOpen: boolean;
    onClose: () => void;
    onReset: () => void;
    onApply: (filters: FilterState) => void;
    allVillas: Villa[];
    currentPriceFilter: string;
    currentCapacityFilter: string[] | string;
    currentBedroomsFilter: string[] | string;
    currentBathroomsFilter: string[] | string;
    currentParkingFilter: string;
    currentViewFilter: string;
    currentPriceType: 'weekday' | 'friday' | 'weekend';
    uniqueCapacities: number[];
    uniqueBedrooms: number[];
    uniqueBathrooms: number[];
    uniqueParking: string[];
    uniqueViews: string[];
}

export interface FilterState {
    priceType: PriceType;
    priceRange: [number, number];
    capacity: string[];
    bedrooms: string[];
    bathrooms: string[];
    parking: string;
    view: string;
}

type PriceType = 'weekday' | 'friday' | 'weekend';

const normalizeToArray = (val: string[] | string | undefined): string[] => {
    if (!val || val === 'all') return [];
    if (Array.isArray(val)) return val;
    return [val];
};

export default function VillasFilter({
    isOpen,
    onClose,
    onReset,
    onApply,
    allVillas,
    currentPriceFilter,
    currentCapacityFilter,
    currentBedroomsFilter,
    currentBathroomsFilter,
    currentParkingFilter,
    currentViewFilter,
    currentPriceType,
    uniqueCapacities,
    uniqueBedrooms,
    uniqueBathrooms,
    uniqueParking,
    uniqueViews,
}: VillasFilterProps) {
    const t = useTranslations('villasPage');
    const [listPriceType, setListPriceType] = useState<PriceType>(currentPriceType || 'weekday');
    const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000000]);
    const [capacityFilter, setCapacityFilter] = useState<string[]>(() => normalizeToArray(currentCapacityFilter));
    const [bedroomsFilter, setBedroomsFilter] = useState<string[]>(() => normalizeToArray(currentBedroomsFilter));
    const [bathroomsFilter, setBathroomsFilter] = useState<string[]>(() => normalizeToArray(currentBathroomsFilter));
    const [parkingFilter, setParkingFilter] = useState(currentParkingFilter || 'all');
    const [viewFilter, setViewFilter] = useState(currentViewFilter || 'all');

    // Generate price ranges untuk setiap kategori
    const priceStats = useMemo(() => {
        const weekdayPrices = allVillas
            .map((v) => v.pricing?.weekday || 0)
            .filter((p) => p > 0)
            .sort((a, b) => a - b);

        const fridayPrices = allVillas
            .map((v) => v.pricing?.friday || 0)
            .filter((p) => p > 0)
            .sort((a, b) => a - b);

        const weekendPrices = allVillas
            .map((v) => v.pricing?.weekend || 0)
            .filter((p) => p > 0)
            .sort((a, b) => a - b);

        const stats = {
            weekday: {
                min: weekdayPrices[0] || 0,
                max: weekdayPrices[weekdayPrices.length - 1] || 0,
            },
            friday: {
                min: fridayPrices[0] || 0,
                max: fridayPrices[fridayPrices.length - 1] || 0,
            },
            weekend: {
                min: weekendPrices[0] || 0,
                max: weekendPrices[weekendPrices.length - 1] || 0,
            },
        };

        return stats;
    }, [allVillas]);

    const currentStats = priceStats[listPriceType];

    // Sync external props with local state when filters are reset or updated outside
    useEffect(() => {
        setCapacityFilter(normalizeToArray(currentCapacityFilter));
        setBedroomsFilter(normalizeToArray(currentBedroomsFilter));
        setBathroomsFilter(normalizeToArray(currentBathroomsFilter));
        setParkingFilter(currentParkingFilter || 'all');
        setViewFilter(currentViewFilter || 'all');
        setListPriceType(currentPriceType || 'weekday');

        const activeStats = priceStats[currentPriceType || 'weekday'];
        if (currentPriceFilter === 'all' && activeStats) {
            setPriceRange([activeStats.min, activeStats.max]);
        }
    }, [
        currentCapacityFilter,
        currentBedroomsFilter,
        currentBathroomsFilter,
        currentParkingFilter,
        currentViewFilter,
        currentPriceType,
        currentPriceFilter,
        priceStats,
    ]);

    const isFilterActive = useMemo(() => {
        const activeStats = priceStats[listPriceType];
        const isPriceChanged =
            listPriceType !== 'weekday' ||
            (activeStats && (
                priceRange[0] > activeStats.min ||
                priceRange[1] < activeStats.max
            ));
        const isCapacityChanged = capacityFilter.length > 0;
        const isBedroomsChanged = bedroomsFilter.length > 0;
        const isBathroomsChanged = bathroomsFilter.length > 0;
        const isParkingChanged = parkingFilter !== 'all';
        const isViewChanged = viewFilter !== 'all';
        const isPropActive =
            currentPriceFilter !== 'all' ||
            normalizeToArray(currentCapacityFilter).length > 0 ||
            normalizeToArray(currentBedroomsFilter).length > 0 ||
            normalizeToArray(currentBathroomsFilter).length > 0 ||
            currentParkingFilter !== 'all' ||
            currentViewFilter !== 'all';

        return (
            Boolean(isPriceChanged) ||
            isCapacityChanged ||
            isBedroomsChanged ||
            isBathroomsChanged ||
            isParkingChanged ||
            isViewChanged ||
            isPropActive
        );
    }, [
        listPriceType,
        priceRange,
        priceStats,
        capacityFilter,
        bedroomsFilter,
        bathroomsFilter,
        parkingFilter,
        viewFilter,
        currentPriceFilter,
        currentCapacityFilter,
        currentBedroomsFilter,
        currentBathroomsFilter,
        currentParkingFilter,
        currentViewFilter,
    ]);

    const handleRangeChange = (index: number, value: number) => {
        const newRange: [number, number] = [...priceRange] as [number, number];
        newRange[index] = value;

        // Pastikan min tidak lebih besar dari max
        if (index === 0 && value <= newRange[1]) {
            setPriceRange(newRange);
        } else if (index === 1 && value >= newRange[0]) {
            setPriceRange(newRange);
        }
    };

    const handleCapacityToggle = (cap: string) => {
        setCapacityFilter((prev) =>
            prev.includes(cap) ? prev.filter((c) => c !== cap) : [...prev, cap]
        );
    };

    const handleBedroomsToggle = (bed: string) => {
        setBedroomsFilter((prev) =>
            prev.includes(bed) ? prev.filter((b) => b !== bed) : [...prev, bed]
        );
    };

    const handleBathroomsToggle = (bath: string) => {
        setBathroomsFilter((prev) =>
            prev.includes(bath) ? prev.filter((b) => b !== bath) : [...prev, bath]
        );
    };

    const handleApplyFilter = () => {
        onApply({
            priceType: listPriceType,
            priceRange,
            capacity: capacityFilter,
            bedrooms: bedroomsFilter,
            bathrooms: bathroomsFilter,
            parking: parkingFilter,
            view: viewFilter,
        });
        onClose();
    };

    const handleReset = () => {
        setListPriceType('weekday');
        if (priceStats.weekday) {
            setPriceRange([priceStats.weekday.min, priceStats.weekday.max]);
        }
        setCapacityFilter([]);
        setBedroomsFilter([]);
        setBathroomsFilter([]);
        setParkingFilter('all');
        setViewFilter('all');
        onReset();
    };

    return (
        <>
            <div className="flex-1 overflow-y-auto no-scrollbar px-6 py-6 space-y-8">
                {/* Price Section */}
                <FieldSet>
                    <FieldLegend variant="label" className="font-semibold text-muted-foreground text-sm capitalize tracking-wide">
                        {t('price')}
                    </FieldLegend>

                    <div className="flex gap-2">
                        {(['weekday', 'friday', 'weekend'] as const).map((type) => (
                            <Button
                                key={type}
                                variant={listPriceType === type ? 'default' : 'outline'}
                                size="xs"
                                onClick={() => {
                                    setListPriceType(type);
                                    const stats = priceStats[type];
                                    setPriceRange([stats.min, stats.max]);
                                }}
                            >
                                {t(type)}
                            </Button>
                        ))}
                    </div>

                    <FieldGroup className="gap-4 pt-2">
                        <Field>
                            <FieldLabel className="text-xs text-muted-foreground mb-2 block">
                                {t('minPrice')}: {(priceRange[0] / 1000000).toFixed(2)} {t('million')}
                            </FieldLabel>
                            <input
                                type="range"
                                min={currentStats.min}
                                max={currentStats.max}
                                value={priceRange[0]}
                                onChange={(e) => handleRangeChange(0, parseInt(e.target.value))}
                                className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                        </Field>

                        <Field>
                            <FieldLabel className="text-xs text-muted-foreground mb-2 block">
                                {t('maxPrice')}: {(priceRange[1] / 1000000).toFixed(2)} {t('million')}
                            </FieldLabel>
                            <input
                                type="range"
                                min={currentStats.min}
                                max={currentStats.max}
                                value={priceRange[1]}
                                onChange={(e) => handleRangeChange(1, parseInt(e.target.value))}
                                className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                            />
                        </Field>

                        <div className="text-sm text-foreground font-medium pt-1">
                            {(priceRange[0] / 1000000).toFixed(2)} - {(priceRange[1] / 1000000).toFixed(2)} {t('million')}
                        </div>
                    </FieldGroup>
                </FieldSet>

                {/* Capacity Section */}
                {uniqueCapacities.length > 0 && (
                    <FieldSet>
                        <FieldLegend variant="label" className="font-semibold text-muted-foreground text-sm capitalize tracking-wide">
                            {t('capacityFilter')}
                        </FieldLegend>
                        <FieldGroup data-slot="checkbox-group" className="grid grid-cols-2 gap-2.5">
                            {uniqueCapacities.map((cap) => {
                                const id = `capacity-${cap}`;
                                const isChecked = capacityFilter.includes(cap.toString());
                                return (
                                    <Field
                                        key={cap}
                                        orientation="horizontal"
                                        className="items-center gap-2.5 transition-colors cursor-pointer"
                                    >
                                        <Checkbox
                                            id={id}
                                            checked={isChecked}
                                            onCheckedChange={() => handleCapacityToggle(cap.toString())}
                                        />
                                        <FieldLabel
                                            htmlFor={id}
                                            className="text-xs font-normal cursor-pointer flex items-center gap-1.5 flex-1 select-none"
                                        >
                                            <Users className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                            <span>{cap} {t('people')}</span>
                                        </FieldLabel>
                                    </Field>
                                );
                            })}
                        </FieldGroup>
                    </FieldSet>
                )}

                {/* Bedrooms Section */}
                {uniqueBedrooms.length > 0 && (
                    <FieldSet>
                        <FieldLegend variant="label" className="font-semibold text-muted-foreground text-sm capitalize tracking-wide">
                            {t('bedrooms')}
                        </FieldLegend>
                        <FieldGroup data-slot="checkbox-group" className="grid grid-cols-2 gap-2.5">
                            {uniqueBedrooms.map((bed) => {
                                const id = `bedroom-${bed}`;
                                const isChecked = bedroomsFilter.includes(bed.toString());
                                return (
                                    <Field
                                        key={bed}
                                        orientation="horizontal"
                                        className="items-center gap-2.5 transition-colors cursor-pointer"
                                    >
                                        <Checkbox
                                            id={id}
                                            checked={isChecked}
                                            onCheckedChange={() => handleBedroomsToggle(bed.toString())}
                                        />
                                        <FieldLabel
                                            htmlFor={id}
                                            className="text-xs font-normal cursor-pointer flex items-center gap-1.5 flex-1 select-none"
                                        >
                                            <BedDouble className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                            <span>{bed} {t('bedrooms')}</span>
                                        </FieldLabel>
                                    </Field>
                                );
                            })}
                        </FieldGroup>
                    </FieldSet>
                )}

                {/* Bathrooms Section */}
                {uniqueBathrooms.length > 0 && (
                    <FieldSet>
                        <FieldLegend variant="label" className="font-semibold text-muted-foreground text-sm capitalize tracking-wide">
                            {t('bathrooms')}
                        </FieldLegend>
                        <FieldGroup data-slot="checkbox-group" className="grid grid-cols-1 gap-2.5">
                            {uniqueBathrooms.map((bath) => {
                                const id = `bathroom-${bath}`;
                                const isChecked = bathroomsFilter.includes(bath.toString());
                                return (
                                    <Field
                                        key={bath}
                                        orientation="horizontal"
                                        className="items-center gap-2.5 transition-colors cursor-pointer"
                                    >
                                        <Checkbox
                                            id={id}
                                            checked={isChecked}
                                            onCheckedChange={() => handleBathroomsToggle(bath.toString())}
                                        />
                                        <FieldLabel
                                            htmlFor={id}
                                            className="text-xs font-normal cursor-pointer flex items-center gap-1.5 flex-1 select-none"
                                        >
                                            <Bath className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                            <span>{bath} {t('bathrooms')}</span>
                                        </FieldLabel>
                                    </Field>
                                );
                            })}
                        </FieldGroup>
                    </FieldSet>
                )}

                {/* Parking Section */}
                {uniqueParking.length > 0 && (
                    <FieldSet>
                        <FieldLegend variant="label" className="font-semibold text-muted-foreground text-sm capitalize tracking-wide">
                            {t('parkingFilter')}
                        </FieldLegend>
                        <div className="grid grid-cols-2 gap-2">
                            {uniqueParking.map((parking) => (
                                <Button
                                    key={parking}
                                    variant={parkingFilter === parking ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => setParkingFilter(parkingFilter === parking ? 'all' : parking)}
                                    className="justify-center text-xs py-2 h-auto rounded"
                                >
                                    <Car className="w-3 h-3" />
                                    {parking}
                                </Button>
                            ))}
                        </div>
                    </FieldSet>
                )}

                {/* Views Section */}
                {uniqueViews.length > 0 && (
                    <FieldSet>
                        <FieldLegend variant="label" className="font-semibold text-muted-foreground text-sm capitalize tracking-wide">
                            {t('viewType')}
                        </FieldLegend>
                        <div className="flex overflow-x-auto gap-2 py-1">
                            {uniqueViews.map((view) => (
                                <Button
                                    key={view}
                                    variant={viewFilter === view ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => setViewFilter(viewFilter === view ? 'all' : view)}
                                    className="text-xs py-2 shrink-0 rounded"
                                >
                                    <MountainSnow className="w-3 h-3" />
                                    {view}
                                </Button>
                            ))}
                        </div>
                    </FieldSet>
                )}
            </div>

            <div className="border-t border-border p-4 sm:p-5 sticky bottom-0 bg-card flex gap-3 items-center">
                {isFilterActive && (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleReset}
                        className="flex-1 h-11 text-sm font-medium rounded"
                    >
                        {t('reset')}
                    </Button>
                )}
                <Button
                    type="button"
                    onClick={handleApplyFilter}
                    className={`${isFilterActive ? 'flex-1' : 'w-full'} h-11 rounded text-sm font-medium`}
                >
                    {t('apply')}
                </Button>
            </div>
        </>
    );
}

