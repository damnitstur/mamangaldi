'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Search, ChevronLeft, ChevronRight, LayoutGrid, List, X, Calendar } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Villa } from '@/app/types/villa';
import { fetchPublicAvailability } from '@/app/lib/public-api';
import { compareVillasElhafzFirst } from '@/app/lib/villa-sort';
import VillaCard from '@/app/components/VillaCard';
import VillasFilter from '@/app/components/VillasFilter';
import { Funnel } from 'lucide-react';

interface VillasClientProps {
  initialVillas: Villa[];
}

export default function VillasClient({ initialVillas }: VillasClientProps) {
  const searchParams = useSearchParams();
  const t = useTranslations('villasPage');

  // All villa data comes from SSG props — no client fetch needed
  const [allVillas] = useState<Villa[]>(initialVillas);
  const [filteredVillas, setFilteredVillas] = useState<Villa[]>(initialVillas);
  const [displayedVillas, setDisplayedVillas] = useState<Villa[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [priceType, setPriceType] = useState<'weekday' | 'friday' | 'weekend'>('weekday');
  const [priceFilter, setPriceFilter] = useState('all');
  const [capacityFilter, setCapacityFilter] = useState<string[]>([]);
  const [bedroomsFilter, setBedroomsFilter] = useState<string[]>([]);
  const [bathroomsFilter, setBathroomsFilter] = useState<string[]>([]);
  const [parkingFilter, setParkingFilter] = useState('all');
  const [viewFilter, setViewFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const perPage = 12;
  const checkInDate = searchParams.get('checkin') || '';
  const checkOutDate = searchParams.get('checkout') || '';
  const [availableVillaIds, setAvailableVillaIds] = useState<Set<string>>(new Set());
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);

  useEffect(() => {
    if (checkInDate && checkOutDate && allVillas.length > 0) {
      checkAvailability();
    } else {
      setAvailableVillaIds(new Set());
    }
  }, [checkInDate, checkOutDate, allVillas.length]);

  const uniqueViews = useMemo(() => {
    return [...new Set(allVillas.map(v => v.location?.pemandangan).filter((v): v is string => !!v && v.trim() !== ''))].sort();
  }, [allVillas]);

  const uniqueParking = useMemo(() => {
    return [...new Set(allVillas.map(v => v.location?.parkir).filter((p): p is string => !!p && p.trim() !== ''))].sort();
  }, [allVillas]);

  const uniqueCapacities = useMemo(() => {
    return [...new Set(allVillas.map(v => v.capacity).filter((c): c is number => typeof c === 'number' && c > 0))].sort((a, b) => a - b);
  }, [allVillas]);

  const uniqueBedrooms = useMemo(() => {
    return [...new Set(allVillas.map(v => v.bedrooms).filter((b): b is number => typeof b === 'number' && b > 0))].sort((a, b) => a - b);
  }, [allVillas]);

  const uniqueBathrooms = useMemo(() => {
    return [...new Set(allVillas.map(v => v.bathrooms).filter((b): b is number => typeof b === 'number' && b > 0))].sort((a, b) => a - b);
  }, [allVillas]);

  const priceRanges = useMemo(() => {
    const prices = allVillas.map(v => v.summaryPrice || 0).filter((p): p is number => p > 0);
    if (prices.length === 0) return [];
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const step = Math.ceil((maxPrice - minPrice) / 4);
    return Array.from({ length: 4 }, (_, i) => {
      const rangeMin = minPrice + step * i;
      const rangeMax = i === 3 ? maxPrice : minPrice + step * (i + 1) - 1;
      if (rangeMin > maxPrice) return null;
      const value = i === 0
        ? `under-${Math.ceil(rangeMax / 1000000)}m-${i}`
        : i === 3
          ? `over-${Math.floor(rangeMin / 1000000)}m-${i}`
          : `${Math.floor(rangeMin / 1000000)}m-${Math.ceil(rangeMax / 1000000)}m-${i}`;
      const label = i === 0
        ? `${t('under')} ${Math.ceil(rangeMax / 1000000)} ${t('million')}`
        : i === 3
          ? `${t('over')} ${Math.floor(rangeMin / 1000000)} ${t('million')}`
          : `${Math.floor(rangeMin / 1000000)} - ${Math.ceil(rangeMax / 1000000)} ${t('million')}`;
      return { value, label, min: rangeMin, max: rangeMax };
    }).filter(Boolean) as Array<{ value: string; label: string; min?: number; max?: number }>;
  }, [allVillas, t]);

  // YYYY-MM-DD shift tanpa jebakan timezone (operasi string tanggal murni).
  const shiftYMD = (ymd: string, delta: number): string => {
    const [y, m, d] = ymd.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + delta));
    return dt.toISOString().split('T')[0];
  };

  const checkAvailability = async () => {
    if (!checkInDate || !checkOutDate || allVillas.length === 0) return;
    setIsCheckingAvailability(true);
    try {
      // Sumber kebenaran: /api/availability — 1 request batch untuk semua villa.
      // API inklusif [start,end]; malam terakhir = checkout - 1.
      const endYmd = shiftYMD(checkOutDate, -1);
      if (endYmd < checkInDate) {
        setAvailableVillaIds(new Set(allVillas.map((v) => v.id)));
        return;
      }
      const res = await fetchPublicAvailability({
        ids: allVillas.map((v) => v.slug),
        start_date: checkInDate,
        end_date: endYmd,
      });
      const items: any[] = (res as any)?.data ?? [];
      if (items.length === 0) throw new Error('empty availability response');
      const availableIds = new Set<string>();
      for (const item of items) {
        const villa = allVillas.find((v) => v.slug === item.slug || String(v.id) === String(item.id));
        const free = item.is_available ?? (item.total_booked ?? 1) === 0;
        if (villa && free) availableIds.add(villa.id);
      }
      setAvailableVillaIds(availableIds);
    } catch {
      // Fallback: data lokal (index.json) bila API gagal — tanpa window kosong.
      // NOTE: data lokal hanya aproksimasi UI; setelah P1-full, booked_dates di
      // index.json TIDAK lagi dijamin fresh untuk perubahan tanggal.
      // Backend (POST /bookings 409 conflict check) tetap sumber kebenaran final.
      try {
        setAvailableVillaIds(fallbackApproximateAvailability());
      } catch {
        setAvailableVillaIds(new Set(allVillas.map((v) => v.id)));
      }
    } finally {
      setIsCheckingAvailability(false);
    }
  };

  // Logika lama (index.json lokal) — fallback aproksimasi + pembanding verifikasi.
  // JANGAN dianggap sumber kebenaran: konfirmasi final selalu di backend.
  const fallbackApproximateAvailability = (): Set<string> => {
    const datesInRange: string[] = [];
    const current = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    while (current < checkOut) {
      datesInRange.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }
    const availableIds = new Set<string>();
    allVillas.forEach((villa) => {
      const bookedList: string[] = (villa as any).bookedDates || (villa as any).booked_dates || [];
      const bookedDates = new Set(bookedList);
      if (!datesInRange.some((d) => bookedDates.has(d))) {
        availableIds.add(villa.id);
      }
    });
    return availableIds;
  };

  useEffect(() => { filterVillas(); }, [
    allVillas, searchQuery, sortBy, priceFilter, capacityFilter,
    bedroomsFilter, bathroomsFilter, parkingFilter, viewFilter,
    priceRanges, availableVillaIds,
  ]);

  useEffect(() => {
    const start = (currentPage - 1) * perPage;
    setDisplayedVillas(filteredVillas.slice(start, start + perPage));
  }, [filteredVillas, currentPage]);

  const filterVillas = () => {
    let filtered = [...allVillas];
    if (checkInDate && checkOutDate && availableVillaIds.size > 0) {
      filtered = filtered.filter(v => availableVillaIds.has(v.id));
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(v =>
        v.name.toLowerCase().includes(query) ||
        v.description?.toLowerCase().includes(query) ||
        v.location?.maps_text?.toLowerCase().includes(query)
      );
    }
    if (priceFilter !== 'all') {
      const parts = priceFilter.split('-');
      if (parts.length >= 3) {
        const minPrice = parseInt(parts[1]);
        const maxPrice = parseInt(parts[2]);
        filtered = filtered.filter(v => {
          const price = v.summaryPrice || 0;
          return price > 0 && price >= minPrice && price <= maxPrice;
        });
      }
    }
    if (capacityFilter.length > 0) {
      filtered = filtered.filter(v => capacityFilter.includes(v.capacity.toString()));
    }
    if (bedroomsFilter.length > 0) {
      filtered = filtered.filter(v => bedroomsFilter.includes((v.bedrooms || 0).toString()));
    }
    if (bathroomsFilter.length > 0) {
      filtered = filtered.filter(v => bathroomsFilter.includes((v.bathrooms || 0).toString()));
    }
    if (parkingFilter !== 'all') filtered = filtered.filter(v => v.location?.parkir === parkingFilter);
    if (viewFilter !== 'all') filtered = filtered.filter(v => v.location?.pemandangan === viewFilter);

    switch (sortBy) {
      case 'price-low':
        filtered.sort((a, b) => { const pa = a.summaryPrice || 0, pb = b.summaryPrice || 0; if (!pa && !pb) return compareVillasElhafzFirst(a, b); if (!pa) return 1; if (!pb) return -1; return pa - pb || compareVillasElhafzFirst(a, b); });
        break;
      case 'price-high':
        filtered.sort((a, b) => { const pa = a.summaryPrice || 0, pb = b.summaryPrice || 0; if (!pa && !pb) return compareVillasElhafzFirst(a, b); if (!pa) return 1; if (!pb) return -1; return pb - pa || compareVillasElhafzFirst(a, b); });
        break;
      case 'capacity':
        filtered.sort((a, b) => (b.capacity - a.capacity) || compareVillasElhafzFirst(a, b));
        break;
      default:
        filtered.sort(compareVillasElhafzFirst);
    }
    setFilteredVillas(filtered);
    setCurrentPage(1);
  };

  const hasActiveFilters = priceFilter !== 'all' || capacityFilter.length > 0 ||
    bedroomsFilter.length > 0 || bathroomsFilter.length > 0 ||
    parkingFilter !== 'all' || viewFilter !== 'all' || searchQuery !== '';

  const resetFilters = () => {
    setPriceFilter('all'); setPriceType('weekday'); setCapacityFilter([]);
    setBedroomsFilter([]); setBathroomsFilter([]); setParkingFilter('all');
    setViewFilter('all'); setSearchQuery(''); setCurrentPage(1);
    if (checkInDate || checkOutDate) {
      const url = new URL(window.location.href);
      url.searchParams.delete('checkin'); url.searchParams.delete('checkout');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const totalPages = Math.ceil(filteredVillas.length / perPage);
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  const handleApplyFilter = (filterState: any) => {
    setPriceFilter(`${filterState.priceType}-${filterState.priceRange[0]}-${filterState.priceRange[1]}`);
    setPriceType(filterState.priceType);
    setCapacityFilter(filterState.capacity);
    setBedroomsFilter(filterState.bedrooms);
    setBathroomsFilter(filterState.bathrooms);
    setParkingFilter(filterState.parking);
    setViewFilter(filterState.view);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex flex-col">
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Desktop Left Sidebar: Filter Terbuka Secara Default */}
            <aside className="hidden lg:block w-72 xl:w-80 shrink-0 sticky top-10">
              <div className="overflow-hidden">
                <div className="px-4 pb-2 border-b border-border flex items-center justify-between">
                  <h2 className="font-semibold text-base flex items-center gap-2 text-foreground">
                    <Funnel className="w-4 h-4" />
                    <span>{t('filter')}</span>
                  </h2>
                  {hasActiveFilters && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={resetFilters}
                      className="rounded"
                    >
                      {t('reset')}
                    </Button>
                  )}
                </div>
                <div className="max-h-[calc(100vh-10rem)] overflow-y-auto">
                  <VillasFilter
                    isOpen={true}
                    onClose={() => { }}
                    onReset={resetFilters}
                    onApply={handleApplyFilter}
                    allVillas={allVillas}
                    currentPriceFilter={priceFilter}
                    currentCapacityFilter={capacityFilter}
                    currentBedroomsFilter={bedroomsFilter}
                    currentBathroomsFilter={bathroomsFilter}
                    currentParkingFilter={parkingFilter}
                    currentViewFilter={viewFilter}
                    currentPriceType={priceType}
                    uniqueCapacities={uniqueCapacities}
                    uniqueBedrooms={uniqueBedrooms}
                    uniqueBathrooms={uniqueBathrooms}
                    uniqueParking={uniqueParking}
                    uniqueViews={uniqueViews}
                  />
                </div>
              </div>
            </aside>

            {/* Right Main Area: Content & Listings */}
            <div className="flex-1 min-w-0 w-full">
              <div className='flex flex-col gap-4'>
                {/* Controls bar: Mobile Sheet Trigger + Sort + View Mode */}
                <div className="flex justify-between items-center gap-2">
                  <div className="flex items-center gap-3 flex-1 sm:flex-initial">
                    {/* Mobile Only: Sheet Filter Trigger */}
                    <div className="lg:hidden">
                      <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
                        <SheetTrigger asChild>
                          <Button variant="outline" size="default" className="rounded">
                            <Funnel className="w-3.5 h-3.5" />
                          </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="w-[320px] sm:w-[380px] p-0 flex flex-col">
                          <SheetHeader className="p-4 border-b border-border flex flex-row items-center justify-between space-y-0 text-left">
                            <SheetTitle className="text-base font-semibold flex items-center gap-2">
                              <Funnel className="w-4 h-4" />
                              <span>{t('filter')}</span>
                            </SheetTitle>
                            {hasActiveFilters && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={resetFilters}
                                className="text-xs text-muted-foreground hover:text-foreground h-8 px-2 mr-6"
                              >
                                {t('reset')}
                              </Button>
                            )}
                          </SheetHeader>
                          <div className="flex-1 overflow-y-auto">
                            <VillasFilter
                              isOpen={isFilterOpen}
                              onClose={() => setIsFilterOpen(false)}
                              onReset={resetFilters}
                              onApply={(filters) => {
                                handleApplyFilter(filters);
                                setIsFilterOpen(false);
                              }}
                              allVillas={allVillas}
                              currentPriceFilter={priceFilter}
                              currentCapacityFilter={capacityFilter}
                              currentBedroomsFilter={bedroomsFilter}
                              currentBathroomsFilter={bathroomsFilter}
                              currentParkingFilter={parkingFilter}
                              currentViewFilter={viewFilter}
                              currentPriceType={priceType}
                              uniqueCapacities={uniqueCapacities}
                              uniqueBedrooms={uniqueBedrooms}
                              uniqueBathrooms={uniqueBathrooms}
                              uniqueParking={uniqueParking}
                              uniqueViews={uniqueViews}
                            />
                          </div>
                        </SheetContent>
                      </Sheet>
                    </div>

                    {/* Sort Dropdown */}
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className='rounded max-sm:hidden'>
                        <SelectValue placeholder={t('sortBy')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="name">{t('sortByName')}</SelectItem>
                        <SelectItem value="price-low">{t('sortByPriceLow')}</SelectItem>
                        <SelectItem value="price-high">{t('sortByPriceHigh')}</SelectItem>
                        <SelectItem value="capacity">{t('sortByCapacity')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-4 w-full">
                    <form onSubmit={e => { e.preventDefault(); setCurrentPage(1); }} >
                      <InputGroup className="w-full rounded">
                        <InputGroupAddon>
                          <Search />
                        </InputGroupAddon>
                        <InputGroupInput
                          placeholder={t('searchPlaceholder')}
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                        />
                        <InputGroupAddon align="inline-end">
                          {filteredVillas.length} {t('results')}
                        </InputGroupAddon>
                      </InputGroup>
                    </form>

                  </div>
                  {/* View Mode Toggle: Grid / List */}
                  <div className="flex gap-2 items-center">
                    <Button
                      variant={viewMode === 'list' ? 'default' : 'ghost'}
                      size="icon"
                      onClick={() => setViewMode('list')}
                      aria-label="List View"
                      className='rounded'
                    >
                      <List />
                    </Button>
                    <Button
                      variant={viewMode === 'card' ? 'default' : 'ghost'}
                      size="icon"
                      onClick={() => setViewMode('card')}
                      aria-label="Grid View"
                      className='rounded'
                    >
                      <LayoutGrid />
                    </Button>
                  </div>

                </div>
                {(hasActiveFilters || (checkInDate && checkOutDate)) && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <Badge variant="secondary" className="text-sm px-3 py-1.5 bg-muted text-foreground whitespace-nowrap">
                        {[
                          checkInDate && checkOutDate ? t('dateFilter') : null,
                          priceFilter !== 'all' ? t('priceFilter') : null,
                          capacityFilter.length > 0 ? t('capacityFilter') : null,
                          bedroomsFilter.length > 0 ? t('bedroomsFilter') : null,
                          bathroomsFilter.length > 0 ? t('bathroomsFilter') : null,
                          parkingFilter !== 'all' ? t('parkingFilter') : null,
                          viewFilter !== 'all' ? t('viewFilter') : null,
                        ].filter(Boolean).length} {t('filtersActive')}
                      </Badge>
                      <Button variant="ghost" size="xs" onClick={resetFilters} >
                        <X /><span className="hidden sm:inline">{t('reset')}</span>
                      </Button>
                    </div>
                  </div>
                )}
                {checkInDate && checkOutDate && (
                  <div className="mb-6 flex items-center gap-3 overflow-x-auto scrollbar-hide">
                    <Badge variant="default" className="text-sm px-4 py-2 bg-primary text-primary-foreground">
                      <Calendar className="w-4 h-4 mr-2" />
                      {new Date(checkInDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} - {new Date(checkOutDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </Badge>
                    {isCheckingAvailability && <Badge variant="secondary" className="text-sm px-3 py-2">{t('checkingAvailability')}</Badge>}
                    <Button variant="ghost" size="sm" onClick={() => { const url = new URL(window.location.href); url.searchParams.delete('checkin'); url.searchParams.delete('checkout'); window.history.replaceState({}, '', url.toString()); window.location.reload(); }} className="h-8 text-muted-foreground hover:text-foreground">
                      <X className="w-4 h-4 mr-1" />
                    </Button>
                  </div>
                )}
                {filteredVillas.length === 0 ? (
                  <div className="text-center py-20 lg:py-24 border border-border rounded-3xl bg-card">
                    <div className="max-w-md mx-auto px-4">
                      <svg className="mx-auto h-16 w-16 text-muted-foreground mb-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <h3 className="text-xl sm:text-2xl font-semibold text-foreground mb-3">{t('noVillasFound')}</h3>
                      <p className="text-base text-muted-foreground mb-8 leading-relaxed">{t('adjustFilters')}</p>
                      <Button onClick={() => { resetFilters(); setSortBy('name'); }} className="h-11 px-6">{t('resetFilters')}</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    {viewMode === 'card' ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {displayedVillas.map(villa => <VillaCard key={villa.id} villa={villa} variant="card" priceType={priceType} />)}
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {displayedVillas.map(villa => <VillaCard key={villa.id} villa={villa} variant="list" priceType={priceType} />)}
                      </div>
                    )}
                    {totalPages > 1 && (
                      <div className="mt-12">
                        <div className="flex items-center justify-center gap-4">
                          <Button variant="outline" size="icon" onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage <= 1} className="border-border hover:bg-accent disabled:opacity-50"><ChevronLeft /></Button>
                          <div className="flex flex-wrap gap-2 justify-center">
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                              let pageNum: number;
                              if (totalPages <= 5) pageNum = i + 1;
                              else if (currentPage <= 3) pageNum = i + 1;
                              else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                              else pageNum = currentPage - 2 + i;
                              return (
                                <Button key={pageNum} variant={currentPage === pageNum ? 'default' : 'outline'} size="icon" onClick={() => handlePageChange(pageNum)} className={currentPage === pageNum ? 'bg-primary text-primary-foreground' : 'border-border hover:bg-accent'}>{pageNum}</Button>
                              );
                            })}
                          </div>
                          <Button variant="outline" size="icon" onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage >= totalPages} className="border-border hover:bg-accent disabled:opacity-50"><ChevronRight /></Button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
