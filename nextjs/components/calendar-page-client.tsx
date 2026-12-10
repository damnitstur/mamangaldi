"use client";

import * as React from "react";
import { format } from "date-fns";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  MessageCircle,
  Users,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { VillaImage } from "@/components/villa-image";
import { cn } from "@/lib/utils";
import {
  formatRupiahNumber,
  type VillaDetail,
} from "@/lib/villa-detail-adapter";

const DEFAULT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6281234567890";

export interface CalendarPageClientProps {
  villas: VillaDetail[];
}

export function CalendarPageClient({ villas }: CalendarPageClientProps) {
  const t = useTranslations("calendarPage");
  const tCommon = useTranslations("common");
  const [selectedSlug, setSelectedSlug] = React.useState(
    villas[0]?.slug ?? ""
  );
  const [checkIn, setCheckIn] = React.useState<Date | undefined>();
  const [checkOut, setCheckOut] = React.useState<Date | undefined>();

  const activeVilla =
    villas.find((v) => v.slug === selectedSlug) ?? villas[0] ?? null;

  const todayKey = React.useMemo(
    () =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date()),
    []
  );

  const blockedSet = React.useMemo(
    () => new Set(activeVilla?.unavailableDates ?? []),
    [activeVilla]
  );

  const estimate = React.useMemo(() => {
    if (!activeVilla || !checkIn || !checkOut || checkOut <= checkIn) {
      return null;
    }

    const cur = new Date(checkIn);
    cur.setHours(0, 0, 0, 0);
    const end = new Date(checkOut);
    end.setHours(0, 0, 0, 0);

    let nights = 0;
    let total = 0;
    const conflicts: string[] = [];

    while (cur < end) {
      const yyyy = cur.getFullYear();
      const mm = String(cur.getMonth() + 1).padStart(2, "0");
      const dd = String(cur.getDate()).padStart(2, "0");
      const key = `${yyyy}-${mm}-${dd}`;
      if (blockedSet.has(key)) conflicts.push(key);

      const day = cur.getDay();
      let rate = activeVilla.pricing.weekday;
      if (day === 5) rate = activeVilla.pricing.friday || rate;
      else if (day === 6 || day === 0)
        rate = activeVilla.pricing.weekend || rate;

      total += rate;
      nights++;
      cur.setDate(cur.getDate() + 1);
    }

    return { nights, total, conflicts };
  }, [activeVilla, checkIn, checkOut, blockedSet]);

  if (!activeVilla) {
    return (
      <section className="mx-auto max-w-[1140px] px-5 py-16 text-center text-sm text-muted-foreground sm:px-10">
        {t("emptyState")}
      </section>
    );
  }

  const waMessageLines = [t("waGreeting", { name: activeVilla.name })];
  if (checkIn) waMessageLines.push(`Check-in: ${format(checkIn, "dd MMM yyyy")}`);
  if (checkOut)
    waMessageLines.push(`Check-out: ${format(checkOut, "dd MMM yyyy")}`);
  if (estimate && estimate.conflicts.length === 0) {
    waMessageLines.push(
      t("waEstimate", {
        nights: estimate.nights,
        total: formatRupiahNumber(estimate.total),
      })
    );
  }
  const waHref = `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    waMessageLines.join("\n")
  )}`;

  return (
    <div className="min-h-[70vh] bg-[#F3F4F6]">
      {/* Page Header */}
      <section className="border-b border-border bg-background py-10 sm:py-14">
        <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
          <p className="text-[11px] hidden font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {t("eyebrow")}
          </p>
          <h1 className="mt-2 text-2xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {t("subtitle")}
          </p>

          {/* Villa Selector Tabs */}
          <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0">
            {villas.map((v) => {
              const active = v.slug === activeVilla.slug;
              return (
                <button
                  key={v.slug}
                  type="button"
                  onClick={() => {
                    setSelectedSlug(v.slug);
                    setCheckIn(undefined);
                    setCheckOut(undefined);
                  }}
                  className={cn(
                    "h-8 px-4 lg:h-7 lg:px-2.5 shrink-0 cursor-pointer rounded-full border  text-xs font-medium uppercase tracking-[0.02em] transition-colors",
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-foreground/75 bg-transparent text-foreground hover:bg-foreground/5"
                  )}
                >
                  {v.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Calendar Workspace */}
      <section className="py-8 sm:py-12">
        <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px]">
            {/* Left: Interactive Calendar + Legend */}
            <div className="rounded-2xl border border-border bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-foreground" />
                  <h2 className="text-base font-semibold text-foreground">
                    {t("scheduleTitle", { name: activeVilla.name })}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full border border-foreground/30 bg-white" />
                    {t("legendAvailable")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-foreground" />
                    {t("legendSelected")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-muted-foreground/30" />
                    {t("legendBooked")}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex justify-center overflow-x-auto">
                <Calendar
                  mode="range"
                  numberOfMonths={2}
                  selected={
                    checkIn ? { from: checkIn, to: checkOut } : undefined
                  }
                  onSelect={(range) => {
                    setCheckIn(range?.from);
                    setCheckOut(range?.to);
                  }}
                  disabled={(date) => {
                    const yyyy = date.getFullYear();
                    const mm = String(date.getMonth() + 1).padStart(2, "0");
                    const dd = String(date.getDate()).padStart(2, "0");
                    const key = `${yyyy}-${mm}-${dd}`;
                    return key < todayKey || blockedSet.has(key);
                  }}
                  className="rounded-xl border border-border/70 p-3 w-full"
                />
              </div>

              {/* 3-Tier Tariff Summary */}
              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-border/70 pt-5 sm:grid-cols-3">
                <div className="rounded-xl bg-[#F9FAFB] p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {t("rateWeekday")}
                  </p>
                  <p className="mt-1 text-sm font-bold text-foreground">
                    {formatRupiahNumber(activeVilla.pricing.weekday)}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      {tCommon("perNight")}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-[#F9FAFB] p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {t("rateFriday")}
                  </p>
                  <p className="mt-1 text-sm font-bold text-foreground">
                    {formatRupiahNumber(activeVilla.pricing.friday)}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      {tCommon("perNight")}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-[#F9FAFB] p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {t("rateWeekend")}
                  </p>
                  <p className="mt-1 text-sm font-bold text-foreground">
                    {formatRupiahNumber(activeVilla.pricing.weekend)}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      {tCommon("perNight")}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Active Villa Summary + Live Estimate */}
            <aside className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-border bg-white p-4">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-muted">
                  <VillaImage
                    src={activeVilla.coverImage}
                    alt={activeVilla.name}
                    label={activeVilla.name}
                    seed={activeVilla.slug}
                    sizes="(min-width: 1024px) 330px, 95vw"
                  />
                </div>

                <div className="mt-3.5">
                  <h3 className="text-base font-semibold text-foreground">
                    {activeVilla.name}
                  </h3>
                  <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" />
                      {tCommon("maxGuests", { count: activeVilla.specs.maxGuests })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BedDouble className="size-3.5" />
                      {tCommon("bedroomsSimple", {
                        count: activeVilla.specs.bedrooms,
                      })}
                    </span>
                  </div>

                  {/* Selected Dates Summary */}
                  <div className="mt-4 rounded-xl border border-border/80 bg-[#FAFAFA] p-3.5 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          {t("checkInLabel")}
                        </p>
                        <p className="mt-0.5 font-semibold text-foreground">
                          {checkIn ? format(checkIn, "dd MMM yyyy") : t("selectDate")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          {t("checkOutLabel")}
                        </p>
                        <p className="mt-0.5 font-semibold text-foreground">
                          {checkOut ? format(checkOut, "dd MMM yyyy") : t("selectDate")}
                        </p>
                      </div>
                    </div>

                    {estimate && (
                      <div className="mt-3 border-t border-border/70 pt-3">
                        {estimate.conflicts.length > 0 ? (
                          <p className="font-medium text-red-600">
                            {t("conflictWarning", {
                              dates: estimate.conflicts.join(", "),
                            })}
                          </p>
                        ) : (
                          <div className="flex items-baseline justify-between">
                            <span className="text-muted-foreground">
                              {t("estimateNights", { nights: estimate.nights })}
                            </span>
                            <span className="text-base font-bold text-foreground">
                              {formatRupiahNumber(estimate.total)}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 text-xs font-semibold text-background transition-opacity hover:opacity-85"
                    >
                      <MessageCircle className="size-4" />
                      {t("bookViaWhatsapp")}
                    </a>
                    <Link
                      href={`/villa/${activeVilla.slug}`}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-border bg-white px-5 text-xs font-medium text-foreground transition-colors hover:bg-muted/60"
                    >
                      {tCommon("viewFullDetails")}
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
