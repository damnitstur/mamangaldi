'use client';

import { useState, useRef, useEffect, useId } from 'react';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Search } from 'lucide-react';

interface AvailabilitySectionProps {
  content?: {
    headline?: string;
    description?: string;
    searchButton?: string;
  };
}

export default function AvailabilitySection({
  content: propContent,
}: AvailabilitySectionProps = {}) {
  const t = useTranslations('availability');
  const tHomepage = useTranslations('homepage');
  const pathname = usePathname();
  const fallbackContent = tHomepage.raw('availabilitySection');
  const content = propContent || fallbackContent;
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [isSticky, setIsSticky] = useState(false);
  const formSectionRef = useRef<HTMLElement | null>(null);

  // Auto-convert input type based on value
  useEffect(() => {
    if (checkIn) {
      // Keep as date if has value
    }
  }, [checkIn]);

  useEffect(() => {
    if (checkOut) {
      // Keep as date if has value
    }
  }, [checkOut]);

  // Generate unique IDs for inputs
  const checkInId = useId();
  const checkOutId = useId();
  const searchButtonId = useId();

  // Extract locale from pathname
  const segments = pathname?.split('/') || [];
  const locale = ['id', 'en', 'ar'].includes(segments[1]) ? segments[1] : 'id';

  const handleSearch = () => {
    if (!checkIn || !checkOut) {
      alert(t('alert.selectDates'));
      return;
    }

    // Validate dates
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    if (checkInDate >= checkOutDate) {
      alert(t('alert.checkoutAfterCheckin'));
      return;
    }

    const params = new URLSearchParams({
      checkin: checkIn,
      checkout: checkOut,
    });

    // Redirect to /villas page with date filters and locale prefix
    window.location.href = `/villas?${params.toString()}`;
  };

  const setQuickDate = (type: 'tomorrow' | 'weekend' | 'nextMonth') => {
    const today = new Date();
    let checkInDate: Date;
    let checkOutDate: Date;

    switch (type) {
      case 'tomorrow':
        checkInDate = new Date(today);
        checkInDate.setDate(checkInDate.getDate() + 1);
        checkOutDate = new Date(checkInDate);
        checkOutDate.setDate(checkOutDate.getDate() + 1);
        break;
      case 'weekend':
        checkInDate = new Date(today);
        checkInDate.setDate(checkInDate.getDate() + 7);
        checkOutDate = new Date(checkInDate);
        checkOutDate.setDate(checkOutDate.getDate() + 2);
        break;
      case 'nextMonth':
        checkInDate = new Date(today);
        checkInDate.setMonth(checkInDate.getMonth() + 1);
        checkOutDate = new Date(checkInDate);
        checkOutDate.setDate(checkOutDate.getDate() + 3);
        break;
    }

    setCheckIn(checkInDate.toISOString().split('T')[0]);
    setCheckOut(checkOutDate.toISOString().split('T')[0]);
  };

  return (
    <>
      {/* Header Section - Static, tidak sticky */}
      <section id="availability-section" className="py-4 lg:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-left lg:text-center mb-6">
              <h2 className="text-xl lg:text-4xl font-bold text-foreground mb-2">
                {content.headline}
              </h2>
              <p className="text-muted-foreground text-sm/4">{content.description}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Form Section - Sticky, hanya form */}
      <section
        ref={formSectionRef}
        className="sticky bottom-0 z-45 w-full transition-all duration-500 ease-out"
      >
        {isSticky ? (
          // Compact: hanya input dan button saat sticky, full width
          <div className="sticky-form-wrapper bg-white/0 backdrop-blur-sm border-t border-border py-3 w-full left-0 right-0">
            <div className="container mx-auto px-4">
              <div className="max-w-4xl mx-auto">
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <Label htmlFor={checkInId} className="sr-only">
                      {t('checkInDate')}
                    </Label>
                    <Input
                      id={checkInId}
                      type="date"
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="h-9 text-sm w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
                      aria-label={t('checkInDate')}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Label htmlFor={checkOutId} className="sr-only">
                      {t('checkOutDate')}
                    </Label>
                    <Input
                      id={checkOutId}
                      type="date"
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      min={checkIn || new Date().toISOString().split('T')[0]}
                      className="h-9 text-sm w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
                      aria-label={t('checkOutDate')}
                    />
                  </div>
                  <Button
                    id={searchButtonId}
                    onClick={handleSearch}
                    size="icon"
                    aria-label={t('search')}
                  >
                    <Search  aria-hidden="true" />
                    <span className="hidden sm:inline">{content.searchButton}</span>
                    <span className="sm:hidden">{t('search')}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              {/* Full layout: desktop dengan labels, mobile compact */}
              <div className="bg-card border border-border rounded-lg  p-2 sm:p-4">
                {/* Mobile: Compact horizontal layout dengan placeholder */}
                <div className="flex sm:hidden items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <Label htmlFor={`${checkInId}-mobile`} className="sr-only">
                      {t('checkInDate')}
                    </Label>
                    <div className="relative">
                      <Input
                        id={`${checkInId}-mobile`}
                        type="date"
                        value={checkIn}
                        onChange={(e) => setCheckIn(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className={`h-10 text-sm w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left ${checkIn
                          ? '[&::-webkit-datetime-edit]:opacity-100'
                          : '[&::-webkit-datetime-edit]:opacity-0 [&:focus::-webkit-datetime-edit]:opacity-100'
                          }`}
                        aria-label={t('checkInDate')}
                      />
                      {!checkIn && (
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm pointer-events-none select-none">
                          {t('checkInDate')}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <Label htmlFor={`${checkOutId}-mobile`} className="sr-only">
                      {t('checkOutDate')}
                    </Label>
                    <div className="relative">
                      <Input
                        id={`${checkOutId}-mobile`}
                        type="date"
                        value={checkOut}
                        onChange={(e) => setCheckOut(e.target.value)}
                        min={checkIn || new Date().toISOString().split('T')[0]}
                          className={`h-10 text-sm w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left ${checkOut
                          ? '[&::-webkit-datetime-edit]:opacity-100'
                          : '[&::-webkit-datetime-edit]:opacity-0 [&:focus::-webkit-datetime-edit]:opacity-100'
                          }`}
                        aria-label={t('checkOutDate')}
                      />
                      {!checkOut && (
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm pointer-events-none select-none">
                          {t('checkOutDate')}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <Button
                      onClick={handleSearch}
                      className="h-10 px-4"
                      size="sm"
                      aria-label={t('search')}
                    >
                      <Search className="w-4 h-4 sm:mr-2" aria-hidden="true" />
                      <span className="hidden xs:inline">{t('search')}</span>
                    </Button>
                  </div>
                </div>

                {/* Desktop: Grid layout dengan labels */}
                <div className="hidden sm:grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor={`${checkInId}-desktop`}
                      className="text-sm font-medium text-foreground sr-only"
                    >
                      {t('checkInDate')}
                    </Label>
                    <Input
                      id={`${checkInId}-desktop`}
                      type="date"
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor={`${checkOutId}-desktop`}
                      className="text-sm sr-only font-medium text-foreground"
                    >
                      {t('checkOutDate')}
                    </Label>
                    <Input
                      id={`${checkOutId}-desktop`}
                      type="date"
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      min={checkIn || new Date().toISOString().split('T')[0]}
                      className="w-full min-w-0 appearance-none [&::-webkit-date-and-time-value]:text-left"
                    />
                  </div>
                  <div className="space-y-2">
                    <span
                      className="text-sm font-medium sr-only text-foreground pointer-events-none"
                      aria-hidden="true"
                    >
                      Action
                    </span>
                    <Button
                      onClick={handleSearch}
                      className="w-full h-10"
                      size="default"
                      aria-label={t('search')}
                    >
                      <Search className="w-4 h-4 mr-2" aria-hidden="true" />
                      {content.searchButton}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Quick Dates Section - Static, tidak sticky */}
      {!isSticky && (
        <section className="py-8">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="bg-card border border-border rounded-lg  p-6">
                <p className="text-sm text-muted-foreground mb-3">{t('quickOptions')}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => setQuickDate('tomorrow')}>
                    {t('tomorrow')}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setQuickDate('weekend')}>
                    {t('nextWeekend')}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setQuickDate('nextMonth')}>
                    {t('nextMonth')}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
