"use client";

import * as React from "react";
import { format } from "date-fns";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CalendarCheckIn01Icon,
  CalendarCheckOut01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface BookingSearchBarProps {
  className?: string;
  expanded?: boolean;
  unavailableDates?: string[];
  checkIn?: Date;
  checkOut?: Date;
  onCheckInChange?: (date: Date | undefined) => void;
  onCheckOutChange?: (date: Date | undefined) => void;
  onSearch?: (params: { checkIn?: Date; checkOut?: Date }) => void;
}

export function BookingSearchBar({
  className,
  expanded = false,
  unavailableDates,
  checkIn: controlledCheckIn,
  checkOut: controlledCheckOut,
  onCheckInChange,
  onCheckOutChange,
  onSearch,
}: BookingSearchBarProps) {
  const tSearch = useTranslations("searchBar");
  const [internalCheckIn, setInternalCheckIn] = React.useState<Date | undefined>();
  const [internalCheckOut, setInternalCheckOut] = React.useState<Date | undefined>();
  const [checkInOpen, setCheckInOpen] = React.useState(false);
  const [checkOutOpen, setCheckOutOpen] = React.useState(false);

  const checkIn = controlledCheckIn !== undefined ? controlledCheckIn : internalCheckIn;
  const checkOut = controlledCheckOut !== undefined ? controlledCheckOut : internalCheckOut;

  const setCheckIn = (date: Date | undefined) => {
    setInternalCheckIn(date);
    onCheckInChange?.(date);
  };

  const setCheckOut = (date: Date | undefined) => {
    setInternalCheckOut(date);
    onCheckOutChange?.(date);
  };

  const blockedSet = React.useMemo(
    () => new Set(unavailableDates ?? []),
    [unavailableDates]
  );

  const isDateBlocked = React.useCallback(
    (date: Date) => {
      if (blockedSet.size === 0) return false;
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, "0");
      const dd = String(date.getDate()).padStart(2, "0");
      return blockedSet.has(`${yyyy}-${mm}-${dd}`);
    },
    [blockedSet]
  );

  const today = React.useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return now;
  }, []);

  const handleSelectCheckIn = (date: Date | undefined) => {
    setCheckIn(date);
    if (date && checkOut && checkOut <= date) {
      setCheckOut(undefined);
    }
    setCheckInOpen(false);
    if (date) {
      setCheckOutOpen(true);
    }
  };

  const handleSelectCheckOut = (date: Date | undefined) => {
    setCheckOut(date);
    setCheckOutOpen(false);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch?.({ checkIn, checkOut });
  };

  const popoverSide = expanded ? "bottom" : "top";

  const segmentBase = cn(
    "inline-flex items-center justify-center gap-1.5 font-normal uppercase tracking-[0.03em] transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 cursor-pointer whitespace-nowrap",
    expanded
      ? "h-10 sm:h-9 px-3 sm:px-4 text-[11px] sm:text-xs"
      : "h-10 px-3 sm:px-5 text-[11px] sm:text-xs"
  );

  const dateSegmentStyle = expanded
    ? "flex-1 border border-transparent bg-white text-foreground hover:bg-neutral-100"
    : "flex-1 border border-foreground/15 bg-background text-foreground hover:bg-muted/60";

  const searchSegmentStyle = expanded
    ? "shrink-0 border border-transparent bg-[#3B7BF6] text-white hover:bg-[#2F6CE6] min-w-[88px] sm:min-w-[104px]"
    : "shrink-0 border border-foreground/15 bg-background text-foreground hover:bg-foreground hover:text-background min-w-[92px] sm:min-w-[114px]";

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "flex w-full items-center",
        expanded ? "max-w-[540px] gap-1" : "max-w-[420px] gap-[3px]",
        className
      )}
      aria-label={tSearch("ariaLabel")}
    >
      <Popover open={checkInOpen} onOpenChange={setCheckInOpen}>
        <PopoverTrigger
          type="button"
          className={cn(
            segmentBase,
            dateSegmentStyle,
            expanded ? "rounded-l-lg" : "rounded-l-xl"
          )}
        >
          <HugeiconsIcon
            icon={CalendarCheckIn01Icon}
            size={expanded ? 15 : 17}
            strokeWidth={1.6}
            className="shrink-0"
          />
          <span>{checkIn ? format(checkIn, "dd MMM yy") : tSearch("checkIn")}</span>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          side={popoverSide}
          sideOffset={8}
          className="w-auto max-w-[calc(100vw-1rem)] overflow-x-auto p-2"
        >
          <Calendar
            mode="single"
            selected={checkIn}
            onSelect={handleSelectCheckIn}
            disabled={(date) => date < today || isDateBlocked(date)}
          />
        </PopoverContent>
      </Popover>

      <Popover open={checkOutOpen} onOpenChange={setCheckOutOpen}>
        <PopoverTrigger
          type="button"
          className={cn(segmentBase, dateSegmentStyle, "rounded-none")}
        >
          <HugeiconsIcon
            icon={CalendarCheckOut01Icon}
            size={expanded ? 15 : 17}
            strokeWidth={1.6}
            className="shrink-0"
          />
          <span>{checkOut ? format(checkOut, "dd MMM yy") : tSearch("checkOut")}</span>
        </PopoverTrigger>
        <PopoverContent
          align="center"
          side={popoverSide}
          sideOffset={8}
          className="w-auto max-w-[calc(100vw-1rem)] overflow-x-auto p-2"
        >
          <Calendar
            mode="single"
            selected={checkOut}
            onSelect={handleSelectCheckOut}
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
        className={cn(
          segmentBase,
          searchSegmentStyle,
          expanded ? "rounded-r-lg" : "rounded-r-xl"
        )}
      >
        <HugeiconsIcon
          icon={Search01Icon}
          size={expanded ? 15 : 17}
          strokeWidth={1.6}
          className="shrink-0"
        />
        <span>{tSearch("search")}</span>
      </button>
    </form>
  );
}
