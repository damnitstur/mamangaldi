"use client";

import * as React from "react";
import { format } from "date-fns";
import { useTranslations } from "next-intl";
import { ChevronLeft } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CalendarCheckIn01Icon,
  CalendarCheckOut01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { Link } from "@/i18n/navigation";
import { LogoSingle } from "@/components/Logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { BookingSearchBar } from "@/components/booking-search-bar";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export interface VillaDetailHeaderProps {
  unavailableDates: string[];
  checkIn?: Date;
  checkOut?: Date;
  onCheckInChange: (date: Date | undefined) => void;
  onCheckOutChange: (date: Date | undefined) => void;
  onSearch: (params: { checkIn?: Date; checkOut?: Date }) => void;
}

export function VillaDetailHeader({
  unavailableDates,
  checkIn,
  checkOut,
  onCheckInChange,
  onCheckOutChange,
  onSearch,
}: VillaDetailHeaderProps) {
  const t = useTranslations("villaDetail");
  const tSearch = useTranslations("searchBar");
  const [mobileCheckInOpen, setMobileCheckInOpen] = React.useState(false);
  const [mobileCheckOutOpen, setMobileCheckOutOpen] = React.useState(false);

  const today = React.useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  }, []);

  const blockedSet = React.useMemo(
    () => new Set(unavailableDates),
    [unavailableDates]
  );

  const isBlocked = React.useCallback(
    (date: Date) => {
      if (blockedSet.size === 0) return false;
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, "0");
      const dd = String(date.getDate()).padStart(2, "0");
      return blockedSet.has(`${yyyy}-${mm}-${dd}`);
    },
    [blockedSet]
  );

  const handleMobileCheckIn = (date: Date | undefined) => {
    onCheckInChange(date);
    if (date && checkOut && checkOut <= date) {
      onCheckOutChange(undefined);
    }
    setMobileCheckInOpen(false);
    if (date) {
      setMobileCheckOutOpen(true);
    }
  };

  const handleMobileCheckOut = (date: Date | undefined) => {
    onCheckOutChange(date);
    setMobileCheckOutOpen(false);
  };

  return (
    <>
      {/* Desktop Top Black Bar (sesuai single page.png) */}
      <div className="sticky top-0 z-40 hidden bg-black md:block">
        <div className="relative mx-auto flex w-full max-w-[1140px] items-center justify-center px-6 py-2.5 sm:px-10">
          <Link
            href="/"
            aria-label={t("backHomeAria")}
            className="absolute left-6 hidden items-center gap-2 text-white/90 transition-opacity hover:opacity-75 md:flex sm:left-10"
          >
            <LogoSingle height={20} variant="white" />
            <span className="flex flex-col leading-none">
              <span className="text-[8px] font-medium tracking-tight text-white/75">
                Mamang
              </span>
              <span className="text-[12px] font-bold tracking-tight">Aldi</span>
            </span>
          </Link>

          <BookingSearchBar
            expanded
            unavailableDates={unavailableDates}
            checkIn={checkIn}
            checkOut={checkOut}
            onCheckInChange={onCheckInChange}
            onCheckOutChange={onCheckOutChange}
            onSearch={onSearch}
            className="max-w-[500px] lg:max-w-[540px]"
          />

          <div className="absolute right-6 hidden md:block sm:right-10">
            <LanguageSwitcher variant="dark" />
          </div>
        </div>
      </div>

      {/* Mobile Header + Horizontal Search Strip (sesuai iPhone 13 & 14 - 1.png) */}
      <div className="sticky top-0 z-40 bg-white md:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link
            href="/"
            aria-label={t("backAria")}
            className="inline-flex size-9 items-center justify-center rounded-full border border-border/70 bg-white text-foreground shadow-sm transition-colors active:bg-muted"
          >
            <ChevronLeft className="size-5" />
          </Link>

          <Link
            href="/"
            aria-label="Mamang Aldi"
            className="flex items-center gap-1.5 text-foreground"
          >
            <LogoSingle height={24} variant="monochrome" />
            <span className="flex flex-col leading-none">
              <span className="text-[7px] font-medium tracking-tight text-foreground/80">
                Mamang
              </span>
              <span className="text-[13px] font-bold tracking-tight">Aldi</span>
            </span>
          </Link>

          <LanguageSwitcher variant="light" />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearch({ checkIn, checkOut });
          }}
          className="grid grid-cols-3 divide-x divide-border border-y border-border bg-white"
        >
          <Popover open={mobileCheckInOpen} onOpenChange={setMobileCheckInOpen}>
            <PopoverTrigger
              type="button"
              className="flex h-12 items-center justify-center gap-1.5 px-2 text-[11px] font-normal uppercase tracking-[0.03em] text-foreground transition-colors active:bg-muted/60"
            >
              <HugeiconsIcon
                icon={CalendarCheckIn01Icon}
                size={16}
                strokeWidth={1.6}
                className="shrink-0"
              />
              <span className="truncate">
                {checkIn ? format(checkIn, "dd MMM") : tSearch("checkIn")}
              </span>
            </PopoverTrigger>
            <PopoverContent align="start" side="bottom" sideOffset={6} className="w-auto max-w-[calc(100vw-1rem)] overflow-x-auto p-2">
              <Calendar
                mode="single"
                selected={checkIn}
                onSelect={handleMobileCheckIn}
                disabled={(date) => date < today || isBlocked(date)}
              />
            </PopoverContent>
          </Popover>

          <Popover open={mobileCheckOutOpen} onOpenChange={setMobileCheckOutOpen}>
            <PopoverTrigger
              type="button"
              className="flex h-12 items-center justify-center gap-1.5 px-2 text-[11px] font-normal uppercase tracking-[0.03em] text-foreground transition-colors active:bg-muted/60"
            >
              <HugeiconsIcon
                icon={CalendarCheckOut01Icon}
                size={16}
                strokeWidth={1.6}
                className="shrink-0"
              />
              <span className="truncate">
                {checkOut ? format(checkOut, "dd MMM") : tSearch("checkOut")}
              </span>
            </PopoverTrigger>
            <PopoverContent align="center" side="bottom" sideOffset={6} className="w-auto max-w-[calc(100vw-1rem)] overflow-x-auto p-2">
              <Calendar
                mode="single"
                selected={checkOut}
                onSelect={handleMobileCheckOut}
                disabled={(date) => {
                  const minDate = checkIn
                    ? new Date(
                        checkIn.getFullYear(),
                        checkIn.getMonth(),
                        checkIn.getDate() + 1
                      )
                    : today;
                  return date < minDate;
                }}
              />
            </PopoverContent>
          </Popover>

          <button
            type="submit"
            className="flex h-12 cursor-pointer items-center justify-center gap-1.5 px-2 text-[11px] font-normal uppercase tracking-[0.03em] text-foreground transition-colors active:bg-muted/60"
          >
            <HugeiconsIcon
              icon={Search01Icon}
              size={16}
              strokeWidth={1.6}
              className="shrink-0"
            />
            <span>{tSearch("search")}</span>
          </button>
        </form>
      </div>
    </>
  );
}
