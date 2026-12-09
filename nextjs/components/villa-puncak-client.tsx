"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  BedDoubleIcon,
  PoolIcon,
  StarIcon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { BookingSearchBar } from "@/components/booking-search-bar";
import { VillaImage } from "@/components/villa-image";
import { cn } from "@/lib/utils";
import type {
  PropertyCategoryGroup,
  PropertyItem,
} from "@/lib/villas-adapter";

function isRangeAvailable(
  unavailableDates: string[],
  checkIn?: Date,
  checkOut?: Date
): boolean {
  if (!checkIn || unavailableDates.length === 0) return true;
  const blocked = new Set(unavailableDates);

  const start = new Date(checkIn);
  start.setHours(0, 0, 0, 0);

  const end =
    checkOut && checkOut > start ? new Date(checkOut) : new Date(start);
  end.setHours(0, 0, 0, 0);
  if (end.getTime() === start.getTime()) {
    end.setDate(end.getDate() + 1);
  }

  const cur = new Date(start);
  while (cur < end) {
    const yyyy = cur.getFullYear();
    const mm = String(cur.getMonth() + 1).padStart(2, "0");
    const dd = String(cur.getDate()).padStart(2, "0");
    if (blocked.has(`${yyyy}-${mm}-${dd}`)) {
      return false;
    }
    cur.setDate(cur.getDate() + 1);
  }
  return true;
}

type SortKey = "default" | "price-asc" | "rating-desc" | "capacity-desc";

export interface VillaPuncakClientProps {
  groups: PropertyCategoryGroup[];
  initialType?: string;
}

export function VillaPuncakClient({
  groups,
  initialType,
}: VillaPuncakClientProps) {
  const t = useTranslations("villaPuncak");
  const tCommon = useTranslations("common");
  const validInitialType =
    initialType && groups.some((g) => g.id === initialType)
      ? initialType
      : "all";

  const [selectedType, setSelectedType] = React.useState<string>(validInitialType);
  const [query, setQuery] = React.useState("");
  const [minGuests, setMinGuests] = React.useState<number>(0);
  const [sortBy, setSortBy] = React.useState<SortKey>("default");
  const [checkIn, setCheckIn] = React.useState<Date | undefined>();
  const [checkOut, setCheckOut] = React.useState<Date | undefined>();

  const allItems = React.useMemo(() => {
    const list: PropertyItem[] = [];
    for (const g of groups) {
      for (const item of g.items) {
        list.push(item);
      }
    }
    return list;
  }, [groups]);

  const selectedGroup = React.useMemo(
    () => groups.find((g) => g.id === selectedType) ?? null,
    [groups, selectedType]
  );

  const filteredItems = React.useMemo(() => {
    let base =
      selectedType === "all" ? allItems : (selectedGroup?.items ?? []);

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      base = base.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.highlight.toLowerCase().includes(q)
      );
    }

    if (minGuests > 0) {
      base = base.filter((item) => item.maxGuests >= minGuests);
    }

    if (checkIn) {
      base = base.filter((item) =>
        isRangeAvailable(item.unavailableDates, checkIn, checkOut)
      );
    }

    const sorted = base.slice();
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => (a.priceNumber || 9e9) - (b.priceNumber || 9e9));
    } else if (sortBy === "rating-desc") {
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    } else if (sortBy === "capacity-desc") {
      sorted.sort((a, b) => b.maxGuests - a.maxGuests);
    }
    return sorted;
  }, [allItems, selectedType, selectedGroup, query, minGuests, checkIn, checkOut, sortBy]);

  const hasActiveFilter =
    Boolean(query.trim()) ||
    minGuests > 0 ||
    Boolean(checkIn) ||
    sortBy !== "default";

  const resetFilters = () => {
    setQuery("");
    setMinGuests(0);
    setCheckIn(undefined);
    setCheckOut(undefined);
    setSortBy("default");
  };

  const isEmptyTaxonomy =
    selectedType !== "all" &&
    selectedGroup !== null &&
    selectedGroup.items.length === 0;

  return (
    <div className="min-h-[70vh] bg-[#F3F4F6]">
      {/* Top Editorial Header + Date Bar */}
      <section className="border-b border-border bg-background py-10 sm:py-14">
        <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {t("eyebrow")}
          </p>
          <h1 className="mt-2 text-2xl font-medium tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {t("subtitle")}
          </p>

          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <BookingSearchBar
              checkIn={checkIn}
              checkOut={checkOut}
              onCheckInChange={setCheckIn}
              onCheckOutChange={setCheckOut}
              onSearch={({ checkIn: ci, checkOut: co }) => {
                setCheckIn(ci);
                setCheckOut(co);
              }}
              className="max-w-full lg:max-w-[460px]"
            />

            <div className="relative w-full lg:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="h-10 w-full rounded-xl border border-foreground/25 bg-background pr-3 pl-9 text-xs text-foreground placeholder:text-muted-foreground focus:border-foreground focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Filters + Results Grid */}
      <section className="py-8 sm:py-12">
        <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
          {/* Category Tabs + Controls */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label={t("filterCategoriesAria")}
              className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedType === "all"}
                onClick={() => setSelectedType("all")}
                className={cn(
                  "h-9 shrink-0 cursor-pointer rounded-full border px-4 text-xs font-medium uppercase tracking-[0.02em] transition-colors",
                  selectedType === "all"
                    ? "border-foreground bg-foreground text-background"
                    : "border-foreground/75 bg-transparent text-foreground hover:bg-foreground/5"
                )}
              >
                {t("allTab", { count: allItems.length })}
              </button>
              {groups.map((group) => {
                const active = selectedType === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedType(group.id)}
                    className={cn(
                      "h-9 shrink-0 cursor-pointer rounded-full border px-4 text-xs font-medium uppercase tracking-[0.02em] transition-colors",
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-foreground/75 bg-transparent text-foreground hover:bg-foreground/5"
                    )}
                  >
                    {group.label} ({group.items.length})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1.5 text-xs">
                <SlidersHorizontal className="size-3.5 text-muted-foreground" />
                <select
                  aria-label={t("capacityFilterAria")}
                  value={minGuests}
                  onChange={(e) => setMinGuests(Number(e.target.value))}
                  className="cursor-pointer bg-transparent text-xs font-medium text-foreground focus:outline-none"
                >
                  <option value={0}>{t("allCapacities")}</option>
                  <option value={10}>{t("guestsPlus", { count: 10 })}</option>
                  <option value={15}>{t("guestsPlus", { count: 15 })}</option>
                  <option value={20}>{t("guestsPlus", { count: 20 })}</option>
                  <option value={25}>{t("guestsPlus", { count: 25 })}</option>
                </select>
              </div>

              <div className="inline-flex items-center rounded-full border border-border bg-white px-3 py-1.5 text-xs">
                <select
                  aria-label={t("sortAria")}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="cursor-pointer bg-transparent text-xs font-medium text-foreground focus:outline-none"
                >
                  <option value="default">{t("sortDefault")}</option>
                  <option value="price-asc">{t("sortPriceAsc")}</option>
                  <option value="rating-desc">{t("sortRatingDesc")}</option>
                  <option value="capacity-desc">{t("sortCapacityDesc")}</option>
                </select>
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-white px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                  {tCommon("reset")}
                </button>
              )}
            </div>
          </div>

          {/* Results */}
          <div className="mt-8">
            {isEmptyTaxonomy ? (
              <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed border-foreground/15 bg-white px-6 py-10 sm:flex-row sm:items-center">
                <div>
                  <span className="inline-block rounded-full bg-muted px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                    {t("comingSoonBadge")}
                  </span>
                  <h2 className="mt-2 text-lg font-medium text-foreground">
                    {t("comingSoonTitle", {
                      category: selectedGroup?.label.toLowerCase() ?? "",
                    })}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {selectedGroup?.description || t("comingSoonFallback")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedType("all")}
                  className="h-9 shrink-0 cursor-pointer rounded-full bg-foreground px-5 text-xs font-medium text-background transition-opacity hover:opacity-85"
                >
                  {t("viewAllVillas")}
                </button>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-border bg-white px-6 py-12 text-center">
                <p className="text-sm font-medium text-foreground">
                  {t("noResultsTitle")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t("noResultsSubtitle")}
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 h-9 cursor-pointer rounded-full border border-foreground px-5 text-xs font-medium text-foreground hover:bg-foreground hover:text-background"
                >
                  {t("resetFilter")}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((item) => (
                  <Link
                    key={item.id}
                    href={`/villa/${item.slug}`}
                    className="group flex flex-col rounded-xl bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] bg-muted">
                      <VillaImage
                        src={item.image}
                        alt={item.name}
                        label={item.name}
                        seed={item.slug}
                        sizes="(min-width: 1024px) 340px, (min-width: 640px) 46vw, 94vw"
                        className="transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="mt-3 flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="truncate text-base font-medium text-foreground">
                            {item.name}
                          </h2>
                          <span className="shrink-0 rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                            {item.propertyType.replace(/-/g, " ")}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {item.rating.toFixed(1)}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-amber-400">
                            {Array.from({ length: 5 }, (_, starIdx) => (
                              <HugeiconsIcon
                                key={starIdx}
                                icon={StarIcon}
                                size={10}
                                strokeWidth={1.5}
                                fill="currentColor"
                              />
                            ))}
                          </span>
                          <span>({item.reviewCount})</span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-foreground/80">
                          <span className="inline-flex items-center gap-1">
                            <HugeiconsIcon
                              icon={UserMultipleIcon}
                              size={14}
                              strokeWidth={1.6}
                            />
                            {item.maxGuests} {tCommon("guests")}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <HugeiconsIcon
                              icon={PoolIcon}
                              size={14}
                              strokeWidth={1.6}
                            />
                            {item.highlight}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <HugeiconsIcon
                              icon={BedDoubleIcon}
                              size={14}
                              strokeWidth={1.6}
                            />
                            {tCommon("bedroomsShort", { count: item.bedrooms })}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex items-end justify-between border-t border-border/70 pt-3">
                        <div>
                          {item.originalPrice && (
                            <p className="text-[11px] leading-tight text-red-500 line-through">
                              {item.originalPrice}
                            </p>
                          )}
                          <p className="text-sm font-semibold text-foreground">
                            {item.price}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-foreground/75 transition-colors group-hover:text-foreground">
                          {tCommon("viewDetails")} →
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
