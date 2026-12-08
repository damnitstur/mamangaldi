'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { format } from 'date-fns';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
} from 'lucide-react';
import {
    useReactTable,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    getFilteredRowModel,
    flexRender,
    ColumnDef,
    SortingState,
    PaginationState,
} from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { Villa } from '@/app/types/villa';
import {
    categorizeSearchResults,
} from '@/app/lib/booking-calculator';
import { BookingSearchFilters, BookingSearchResult } from '@/app/types/booking-plan';
import BookingSearchForm from './BookingSearchForm';
import BookingSearchResults from './BookingSearchResults';
import VillaFilterDialog from './VillaFilterDialog';
import ComparisonTable from './ComparisonTable';

interface BookingPlanPageProps {
    villas: Villa[];
}

export default function BookingPlanPage({ villas }: BookingPlanPageProps) {
    const t = useTranslations('bookingPlan') as any;

    // Input state - Initialize with empty values
    const [filters, setFilters] = useState<BookingSearchFilters>({
        budget: 0,
        checkIn: '',
        checkOut: '',
        capacity: 0,
    });

    // Results state
    const [matches, setMatches] = useState<BookingSearchResult[]>([]);
    const [recommendations, setRecommendations] = useState<BookingSearchResult[]>([]);
    const [hasSearched, setHasSearched] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);

    // Table state
    const [sorting, setSorting] = useState<SortingState>([]);
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [rowSelection, setRowSelection] = useState({});

    // Filter dialog state
    const [isFilterDialogOpen, setIsFilterDialogOpen] = useState(false);
    const [dialogSearchTerm, setDialogSearchTerm] = useState('');

    // Validation
    const validateInputs = (): boolean => {
        const errorsFound: string[] = [];

        if (filters.budget <= 0) {
            errorsFound.push(t('errors.budgetRequired'));
        }

        if (!filters.checkIn) {
            errorsFound.push(t('errors.checkinRequired'));
        }

        if (!filters.checkOut) {
            errorsFound.push(t('errors.checkoutRequired'));
        }

        if (filters.checkIn && filters.checkOut) {
            const checkIn = new Date(filters.checkIn);
            const checkOut = new Date(filters.checkOut);

            if (checkIn >= checkOut) {
                errorsFound.push(t('errors.checkoutAfterCheckin'));
            }

            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (checkIn < today) {
                errorsFound.push(t('errors.checkinPast'));
            }
        }

        if (filters.capacity <= 0 || filters.capacity > 200) {
            errorsFound.push(t('errors.capacityInvalid'));
        }

        setErrors(errorsFound);
        return errorsFound.length === 0;
    };

    // Handle search
    const handleSearch = () => {
        if (!validateInputs()) return;

        const { matches: exactMatches, recommendations: recs } = categorizeSearchResults(
            villas,
            filters.checkIn,
            filters.checkOut,
            filters.budget,
            filters.capacity,
            500000
        );

        setMatches(exactMatches);
        setRecommendations(recs);
        setHasSearched(true);
    };

    // Handle filter change
    const handleFilterChange = (field: keyof BookingSearchFilters, value: any) => {
        setFilters((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    // Table columns definition
    const columns: ColumnDef<Villa>[] = useMemo(
        () => [
            {
                id: 'select',
                header: ({ table }) => {
                    const checkboxRef = useRef<HTMLInputElement>(null);
                    useEffect(() => {
                        if (checkboxRef.current) {
                            checkboxRef.current.indeterminate = table.getIsSomeRowsSelected();
                        }
                    }, [table.getIsSomeRowsSelected()]);
                    return (
                        <input
                            ref={checkboxRef}
                            type="checkbox"
                            checked={table.getIsAllRowsSelected()}
                            onChange={(e) => {
                                e.stopPropagation();
                                table.toggleAllRowsSelected(e.target.checked);
                            }}
                            className="rounded border-gray-300"
                        />
                    );
                },
                cell: ({ row }) => (
                    <input
                        type="checkbox"
                        checked={row.getIsSelected()}
                        disabled={!row.getCanSelect()}
                        onChange={(e) => {
                            e.stopPropagation();
                            row.toggleSelected(e.target.checked);
                        }}
                        className="rounded border-gray-300 cursor-pointer"
                    />
                ),
                size: 50,
                enableSorting: false,
                enableColumnFilter: false,
            },
            {
                accessorKey: 'name',
                header: ({ column }) => (
                    <button
                        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                        className="flex items-center gap-2 hover:text-green-500"
                    >
                        {t('table.villa')}
                        {column.getIsSorted() === 'asc' && <ArrowUp className="w-4 h-4" />}
                        {column.getIsSorted() === 'desc' && <ArrowDown className="w-4 h-4" />}
                        {column.getIsSorted() === false && <ArrowUpDown className="w-4 h-4 text-muted-foreground" />}
                    </button>
                ),
                cell: (info) => info.getValue(),
            },
            {
                accessorKey: 'capacity',
                header: ({ column }) => (
                    <button
                        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                        className="flex items-center justify-end gap-2 hover:text-green-500"
                    >
                        {t('table.capacity')}
                        {column.getIsSorted() === 'asc' && <ArrowUp className="w-4 h-4" />}
                        {column.getIsSorted() === 'desc' && <ArrowDown className="w-4 h-4" />}
                        {column.getIsSorted() === false && <ArrowUpDown className="w-4 h-4 text-muted-foreground" />}
                    </button>
                ),
                cell: (info) => (
                    <Badge variant="secondary" className="ml-auto block w-fit">
                        {info.getValue() as number} {t('results.guests')}
                    </Badge>
                ),
            },
            {
                accessorKey: 'pricing.weekday',
                header: ({ column }) => (
                    <button
                        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                        className="flex items-center justify-end gap-2 hover:text-green-500"
                    >
                        {t('table.weekday')}
                        {column.getIsSorted() === 'asc' && <ArrowUp className="w-4 h-4" />}
                        {column.getIsSorted() === 'desc' && <ArrowDown className="w-4 h-4" />}
                        {column.getIsSorted() === false && <ArrowUpDown className="w-4 h-4 text-muted-foreground" />}
                    </button>
                ),
                cell: (info) => {
                    const { formatPrice } = require('@/app/lib/booking-calculator');
                    return <span className="text-right block">{formatPrice(info.getValue() as number)}</span>;
                },
            },
            {
                accessorKey: 'pricing.friday',
                header: ({ column }) => (
                    <button
                        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                        className="flex items-center justify-end gap-2 hover:text-green-500"
                    >
                        {t('table.friday')}
                        {column.getIsSorted() === 'asc' && <ArrowUp className="w-4 h-4" />}
                        {column.getIsSorted() === 'desc' && <ArrowDown className="w-4 h-4" />}
                        {column.getIsSorted() === false && <ArrowUpDown className="w-4 h-4 text-muted-foreground" />}
                    </button>
                ),
                cell: (info) => {
                    const { formatPrice } = require('@/app/lib/booking-calculator');
                    return <span className="text-right block">{formatPrice(info.getValue() as number)}</span>;
                },
            },
            {
                accessorKey: 'pricing.weekend',
                header: ({ column }) => (
                    <button
                        onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
                        className="flex items-center justify-end gap-2 hover:text-green-500"
                    >
                        {t('table.weekend')}
                        {column.getIsSorted() === 'asc' && <ArrowUp className="w-4 h-4" />}
                        {column.getIsSorted() === 'desc' && <ArrowDown className="w-4 h-4" />}
                        {column.getIsSorted() === false && <ArrowUpDown className="w-4 h-4 text-muted-foreground" />}
                    </button>
                ),
                cell: (info) => {
                    const { formatPrice } = require('@/app/lib/booking-calculator');
                    return <span className="text-right block">{formatPrice(info.getValue() as number)}</span>;
                },
            },
        ],
        [t]
    );

    // Table instance with row selection enabled
    const table = useReactTable({
        data: villas,
        columns,
        state: {
            sorting,
            pagination,
            rowSelection,
        },
        onSortingChange: setSorting,
        onPaginationChange: setPagination,
        onRowSelectionChange: setRowSelection,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        enableRowSelection: true,
    });

    // Get selected villas from table
    const selectedVillasFromTable = useMemo(() => {
        return table.getSelectedRowModel().rows.map((row) => row.original.id).filter((id): id is string => !!id);
    }, [table.getSelectedRowModel().rows]);

    // Reset table filters
    const handleResetFilters = () => {
        setRowSelection({});
        setSorting([]);
        setPagination({ pageIndex: 0, pageSize: 10 });
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-background to-muted/50 py-6 sm:py-8 px-3 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                {/* Header - Full Width */}
                <div className="mb-6 sm:mb-8">
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight mb-2">{t('title')}</h1>
                    <p className="text-sm sm:text-base lg:text-lg text-muted-foreground">{t('description')}</p>
                </div>

                {/* Main Content - Mobile First: Stack vertically, Desktop: Side by side */}
                <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 lg:gap-6">
                    {/* Search Form - Mobile Full Width, Desktop 1/3 */}
                    <div className="w-full lg:sticky lg:top-8 lg:h-fit lg:basis-1/3">
                        <BookingSearchForm
                            filters={filters}
                            errors={errors}
                            onFilterChange={handleFilterChange}
                            onSearch={handleSearch}
                        />
                    </div>

                    {/* Results - Mobile Full Width, Desktop 2/3 */}
                    <div className='w-full lg:basis-2/3'>
                        {/* Results Section */}
                        {hasSearched && (
                            <>
                                <BookingSearchResults
                                    matches={matches}
                                    recommendations={recommendations}
                                    filters={filters}
                                    onTryAgain={() => setHasSearched(false)}
                                />

                                {/* Comparison Table */}
                                <ComparisonTable
                                    table={table}
                                    selectedVillasCount={selectedVillasFromTable.length}
                                    onOpenFilterDialog={() => setIsFilterDialogOpen(true)}
                                    onResetFilters={handleResetFilters}
                                    hasSearched={true}
                                />
                            </>
                        )}

                        {/* Show Table Even If Not Searched */}
                        {!hasSearched && (
                            <ComparisonTable
                                table={table}
                                selectedVillasCount={selectedVillasFromTable.length}
                                onOpenFilterDialog={() => setIsFilterDialogOpen(true)}
                                onResetFilters={handleResetFilters}
                                hasSearched={false}
                            />
                        )}
                    </div>
                </div>
            </div>

            {/* Villa Filter Dialog */}
            <VillaFilterDialog
                open={isFilterDialogOpen}
                onOpenChange={setIsFilterDialogOpen}
                villas={villas}
                selectedVillas={new Set(selectedVillasFromTable)}
                onSelectedVillasChange={(newSelected) => {
                    // Convert Set of villa IDs to rowSelection object
                    const newRowSelection: Record<string, boolean> = {};
                    villas.forEach((villa, index) => {
                        if (villa.id && newSelected.has(villa.id)) {
                            newRowSelection[index] = true;
                        }
                    });
                    setRowSelection(newRowSelection);
                }}
                searchTerm={dialogSearchTerm}
                onSearchTermChange={setDialogSearchTerm}
            />
        </div>
    );
}
