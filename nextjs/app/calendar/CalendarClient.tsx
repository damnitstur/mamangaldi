'use client';

import { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { CalendarControls } from '@/app/components/calendar/CalendarControls';
import { CalendarGrid } from '@/app/components/calendar/CalendarGrid';
import { VillaData } from '@/app/components/calendar/index';
import { dummyVillas } from '@/app/components/calendar/dummyData';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

interface CalendarClientProps {
  initialVillas: VillaData[];
}

export default function CalendarClient({ initialVillas }: CalendarClientProps) {
  const t = useTranslations('calendarPage');

  const [allVillas] = useState<VillaData[]>(initialVillas);
  const [activeMonth, setActiveMonth] = useState(new Date().getMonth());

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const displayVillas = allVillas.length > 0 ? allVillas : dummyVillas;

  const filteredVillas = useMemo(() => {
    if (!searchQuery.trim()) {
      return displayVillas;
    }
    const query = searchQuery.toLowerCase().trim();
    return displayVillas.filter(villa =>
      villa.name.toLowerCase().includes(query) ||
      villa.slug?.toLowerCase().includes(query)
    );
  }, [displayVillas, searchQuery]);

  const totalPages = Math.ceil(filteredVillas.length / itemsPerPage);

  const paginatedVillas = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredVillas.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredVillas, currentPage, itemsPerPage]);

  return (
    <main className="min-h-screen bg-background relative py-12 lg:py-4 overflow-hidden">
      <div className="relative max-w-7xl mx-auto flex pb-4 border-b items-end">
        <div className='flex flex-col gap-4 lg:flex-row w-full justify-between px-4 lg:px-8'>
          <div className="text-left lg:text-center relative z-10">
            <span className="text-xl tracking-tight">
              {t('title')}
            </span>
          </div>

          {/* Calendar Controls */}
          <CalendarControls
            activeMonth={activeMonth}
            setActiveMonth={setActiveMonth}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            villaCount={paginatedVillas.length}
            totalVillaCount={filteredVillas.length}
          />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <section>
          {/* Calendar Grid */}
          <CalendarGrid
            villas={paginatedVillas}
            activeMonth={activeMonth}
          />

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-8 flex justify-center">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>

                  {/* Page Numbers with Ellipsis */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page, idx, arr) => {
                    const showPage =
                      page === 1 ||
                      page === totalPages ||
                      (page >= currentPage - 1 && page <= currentPage + 1);

                    const prevPage = arr[idx - 1];
                    const showEllipsis = prevPage && page !== prevPage + 1;

                    if (!showPage && showEllipsis) {
                      return (
                        <PaginationItem key={`ellipsis-${page}`}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      );
                    }

                    if (!showPage) return null;

                    return (
                      <PaginationItem key={page}>
                        <PaginationLink
                          onClick={() => setCurrentPage(page)}
                          isActive={currentPage === page}
                          className="cursor-pointer"
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}

                  <PaginationItem>
                    <PaginationNext
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
