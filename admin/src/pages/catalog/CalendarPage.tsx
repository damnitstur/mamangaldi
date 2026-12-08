import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ProtectedPage } from '@/components/ProtectedPage';
import titles from '@/config/titles.json';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  AlertCircle,
} from 'lucide-react';
import CalendarEventComponent from '@/components/Calendar/CalendarEvent';
import { useCalendarGrid } from '@/hooks/queries/useCalendarGrid';
import '@/css/calendar-event.css';

export default function CalendarPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const today = new Date();
  const calendarTitles = titles.pages.calendar;
  const monthNames = calendarTitles.months;

  // ─── State ───────────────────────────────────────────────
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedVillas, setSelectedVillas] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // ─── Server State (TanStack Query) ────────────────────────
  const { properties, events, isLoading, isError, error, refetch } = useCalendarGrid(month, year, searchQuery);

  // ─── Effects ─────────────────────────────────────────────
  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [user, authLoading, navigate]);

  // Sync default selections when properties are loaded
  useEffect(() => {
    if (properties.length > 0 && selectedVillas.length === 0) {
      setSelectedVillas(properties.map((v) => String(v.id)));
    }
  }, [properties, selectedVillas]);

  // ─── Navigation ──────────────────────────────────────────
  const handlePrevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  };

  if (!user) return null;

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout title={calendarTitles.pageTitle || 'Calendar'} contentClassName="flex flex-col gap-0 pb-24">

        {/* ═══ Toolbar ═══ */}
        <div className="flex flex-col gap-3 pb-2 pb-0 lg:p-4 border-b border-border ">

          {/* Row 1: Month nav & selectors */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button size="icon" variant="outline" onClick={handlePrevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-semibold min-w-max">
                {monthNames[month]} {year}
              </span>
              <Button size="icon" variant="outline" onClick={handleNextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center gap-2 w-full">
              {/* Month/Year quick select */}
              <Select value={String(month)} onValueChange={(v) => setMonth(parseInt(v))}>
                <SelectTrigger className="w-full lg:w-fit">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthNames.map((m, idx) => (
                    <SelectItem key={idx} value={String(idx)}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={String(year)} onValueChange={(v) => setYear(parseInt(v))}>
                <SelectTrigger className="w-full lg:w-fit">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 10 }, (_, i) => year - 5 + i).map((y) => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Separator orientation="vertical" className="h-6 mx-1 hidden sm:block" />

              {/* Search Bar directly inline */}
              <div className="relative w-full lg:w-60">
                <Input
                  id="search"
                  placeholder={calendarTitles.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full"
                />
              </div>

              {/* Villa Filter Dropdown (Popover) */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Villa Filter</span>
                    {selectedVillas.length < properties.length && (
                      <span className="ml-1 px-1.5 py-0.2 bg-primary text-primary-foreground rounded-full text-[10px] font-bold">
                        {selectedVillas.length}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-4" align="end">
                  <div className="grid gap-3">
                    <div className="flex items-center justify-between border-b pb-2">
                      <Label className="font-semibold text-sm">{calendarTitles.villasLabel}</Label>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const filtered = properties.filter((v) =>
                            v.nama_villa?.toLowerCase().includes(searchQuery.toLowerCase())
                          );
                          setSelectedVillas(
                            selectedVillas.length === filtered.length
                              ? []
                              : filtered.map((v) => String(v.id))
                          );
                        }}
                        className="h-6 text-xs px-2"
                      >
                        {selectedVillas.length === properties.length
                          ? calendarTitles.clearButton
                          : calendarTitles.selectAllButton}
                      </Button>
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {properties
                        .filter((v) =>
                          v.nama_villa?.toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map((villa) => (
                          <div key={String(villa.id)} className="flex items-center gap-2.5 py-1">
                            <Checkbox
                              id={`filter-${villa.id}`}
                              checked={selectedVillas.includes(String(villa.id))}
                              onCheckedChange={() =>
                                setSelectedVillas((prev) =>
                                  prev.includes(String(villa.id))
                                    ? prev.filter((id) => id !== String(villa.id))
                                    : [...prev, String(villa.id)]
                                )
                              }
                            />
                            <Label htmlFor={`filter-${villa.id}`} className="cursor-pointer text-sm font-normal">
                              {villa.nama_villa}
                            </Label>
                          </div>
                        ))}

                      {properties.filter((v) =>
                        v.nama_villa?.toLowerCase().includes(searchQuery.toLowerCase())
                      ).length === 0 && (
                          <p className="text-xs text-muted-foreground text-center py-2">
                            Tidak ada properti yang cocok
                          </p>
                        )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>

        {/* ═══ Content ═══ */}
        <div className="flex-1 overflow-y-auto p-0 lg:p-4">
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{calendarTitles.errorLoadingData}</AlertTitle>
              <AlertDescription>
                <p className="mt-1 text-sm">{(error as any)?.message || String(error)}</p>
                <Button size="sm" variant="outline" onClick={() => refetch()} className="mt-3">
                  {titles.general.refresh}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-4 py-16">
              <Skeleton className="h-12 w-12 rounded-full" />
              <Skeleton className="h-4 w-48" />
            </div>
          ) : (
            <CalendarEventComponent
              year={year}
              month={month}
              villas={properties}
              selectedVillas={selectedVillas}
              events={events}
              onRefresh={refetch}
            />
          )}
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
