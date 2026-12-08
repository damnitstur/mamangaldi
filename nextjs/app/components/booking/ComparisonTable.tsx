'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { RotateCcw, Sliders, ChevronLeft, ChevronRight as ChevronRightIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useReactTable, Table as ReactTable } from '@tanstack/react-table';
import { flexRender } from '@tanstack/react-table';

interface ComparisonTableProps {
    table: ReactTable<any>;
    selectedVillasCount: number;
    onOpenFilterDialog: () => void;
    onResetFilters: () => void;
    hasSearched: boolean;
}

export default function ComparisonTable({
    table,
    selectedVillasCount,
    onOpenFilterDialog,
    onResetFilters,
    hasSearched,
}: ComparisonTableProps) {
    const t = useTranslations('bookingPlan') as any;

    return (
        <Card className="mt-6 sm:mt-8">
            <CardHeader className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <CardTitle className="text-lg sm:text-xl">{t('table.title')}</CardTitle>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={onOpenFilterDialog}
                            className="gap-2 text-xs sm:text-sm"
                        >
                            <Sliders className="w-4 h-4 flex-shrink-0" />
                            <span className="hidden sm:inline">{t('table.filterVillas')}</span>
                            <span className="sm:hidden">Filter</span>
                        </Button>
                        {selectedVillasCount > 0 && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={onResetFilters}
                                className="gap-2 text-xs sm:text-sm"
                            >
                                <RotateCcw className="w-4 h-4 flex-shrink-0" />
                                <span className="hidden sm:inline">{t('table.resetFilters')}</span>
                                <span className="sm:hidden">Reset</span>
                            </Button>
                        )}
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 pt-4 sm:pt-6">
                <div className="overflow-x-auto -mx-4 sm:mx-0">
                    <div className="min-w-full inline-block sm:block px-4 sm:px-0">
                        <Table>
                            <TableHeader>
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <TableRow key={headerGroup.id}>
                                        {headerGroup.headers.map((header) => (
                                            <TableHead key={header.id} className="font-bold">
                                                {header.isPlaceholder
                                                    ? null
                                                    : flexRender(
                                                        header.column.columnDef.header,
                                                        header.getContext()
                                                    )}
                                            </TableHead>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableHeader>
                            <TableBody>
                                {table.getRowModel().rows.map((row) => (
                                    <TableRow key={row.id} className="hover:bg-muted/50">
                                        {row.getVisibleCells().map((cell) => (
                                            <TableCell key={cell.id} className={['capacity', 'pricing.weekday', 'pricing.friday', 'pricing.weekend'].includes(cell.column.id) ? 'text-right' : ''}>
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </div>

                {/* Pagination Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-6 pt-6 border-t">
                    <div className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap overflow-hidden text-ellipsis">
                        <span className="hidden sm:inline">{t('table.showing')} </span>
                        {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
                        <span className="hidden sm:inline"> {t('table.to')}</span> {' '}
                        {Math.min(
                            (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                            table.getFilteredRowModel().rows.length
                        )}
                        <span className="hidden sm:inline"> {t('table.of')} {table.getFilteredRowModel().rows.length} {t('table.villas')}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                            className="gap-1"
                        >
                            <ChevronLeft className="w-4 h-4" />
                            <span className="hidden sm:inline">{t('table.previous')}</span>
                        </Button>
                        <div className="flex items-center gap-2 px-2 text-xs sm:text-sm">
                            <span className="whitespace-nowrap">
                                {t('table.page')} {table.getState().pagination.pageIndex + 1}/{table.getPageCount()}
                            </span>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                            className="gap-1"
                        >
                            <span className="hidden sm:inline">{t('table.next')}</span>
                            <ChevronRightIcon className="w-4 h-4" />
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
