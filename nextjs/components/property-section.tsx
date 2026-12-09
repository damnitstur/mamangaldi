"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  BedDoubleIcon,
  PoolIcon,
  StarIcon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { VillaImage } from "@/components/villa-image";
import { cn } from "@/lib/utils";
import type {
  PropertyCategoryGroup,
  PropertyItem,
} from "@/lib/villas-adapter";

export type { PropertyCategoryGroup, PropertyItem };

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

function PropertyCarouselRow({
  group,
  hasOriginalItems,
  isDateFiltered,
}: {
  group: PropertyCategoryGroup;
  hasOriginalItems: boolean;
  isDateFiltered: boolean;
}) {
  const tSection = useTranslations("propertySection");
  const tCommon = useTranslations("common");
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const updateScrollState = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (!el) return;
    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(el);
    return () => resizeObserver.disconnect();
  }, [updateScrollState, group.items.length]);

  const scrollByCards = (direction: "prev" | "next") => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = Math.max(288, Math.floor(el.clientWidth * 0.75));
    el.scrollBy({
      left: direction === "next" ? amount : -amount,
      behavior: "smooth",
    });
  };

  return (
    <div id={`property-group-${group.id}`} className="scroll-mt-24">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-medium uppercase tracking-[0.02em] text-foreground sm:text-2xl">
          {group.label}
        </h2>
        {!hasOriginalItems && (
          <span className="rounded-full border border-foreground/20 bg-white px-3 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
            {tCommon("comingSoon")}
          </span>
        )}
      </div>

      {!hasOriginalItems ? (
        <div className="flex flex-col items-start justify-between gap-2 rounded-xl border border-dashed border-foreground/15 bg-white/80 px-6 py-7 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-foreground">
              {tSection("categoryComingSoonTitle", {
                category: group.label.toLowerCase(),
              })}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {group.description ||
                tSection("categoryComingSoonFallback", {
                  category: group.label.toLowerCase(),
                })}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-muted px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.04em] text-foreground/70">
            {tCommon("comingSoonEn")}
          </span>
        </div>
      ) : group.items.length === 0 && isDateFiltered ? (
        <div className="rounded-xl border border-border bg-white px-6 py-7 text-sm text-muted-foreground">
          {tSection("allBookedForDates", {
            category: group.label.toLowerCase(),
          })}
        </div>
      ) : (
        <div className="relative">
          <div
            ref={scrollRef}
            onScroll={updateScrollState}
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {group.items.map((item) => (
              <Link
                key={item.id}
                href={`/villa/${item.slug}`}
                className="group w-[252px] shrink-0 snap-start rounded-xl bg-white p-3 transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-[272px]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-muted">
                  <VillaImage
                    src={item.image}
                    alt={item.name}
                    label={item.name}
                    seed={item.slug}
                    sizes="(min-width: 640px) 248px, 228px"
                    className="transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>

                <div className="mt-2.5">
                  <h3 className="truncate text-[15px] font-medium leading-snug text-foreground">
                    {item.name}
                  </h3>

                  <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {item.rating.toFixed(1)}
                    </span>
                    <span
                      className="inline-flex items-center gap-0.5 text-amber-400"
                      aria-label={tCommon("ratingOutOf", {
                        rating: item.rating.toFixed(1),
                      })}
                    >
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

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-foreground/80">
                    <span className="inline-flex items-center gap-1">
                      <HugeiconsIcon
                        icon={UserMultipleIcon}
                        size={14}
                        strokeWidth={1.6}
                      />
                      {item.maxGuests}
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
                      {item.bedrooms}
                    </span>
                  </div>

                  {item.originalPrice && (
                    <p className="mt-1.5 text-[11px] leading-tight text-red-500 line-through">
                      {item.originalPrice}
                    </p>
                  )}
                  <p className="mt-0.5 text-[13px] font-medium leading-tight text-foreground">
                    {item.price}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {canScrollLeft && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => scrollByCards("prev")}
              aria-label={tSection("scrollLeftAria", { label: group.label })}
              className="absolute top-1/2 -left-3 z-10 hidden size-9 -translate-y-1/2 rounded-full border-border bg-white text-foreground shadow-sm hover:bg-neutral-50 sm:inline-flex"
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={18}
                strokeWidth={1.8}
              />
            </Button>
          )}

          {canScrollRight && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => scrollByCards("next")}
              aria-label={tSection("scrollRightAria", { label: group.label })}
              className="absolute top-1/2 -right-3 z-10 hidden size-9 -translate-y-1/2 rounded-full border-border bg-white text-foreground shadow-sm hover:bg-neutral-50 sm:inline-flex"
            >
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={18}
                strokeWidth={1.8}
              />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export interface PropertySectionProps {
  groups: PropertyCategoryGroup[];
  dateFilter?: { checkIn?: Date; checkOut?: Date };
  onClearDateFilter?: () => void;
}

export function PropertySection({
  groups,
  dateFilter,
  onClearDateFilter,
}: PropertySectionProps) {
  const tSection = useTranslations("propertySection");
  const isDateFiltered = Boolean(dateFilter?.checkIn);

  const displayGroups = React.useMemo(() => {
    return groups.map((group) => {
      const hasOriginalItems = group.items.length > 0;
      const filteredItems = isDateFiltered
        ? group.items.filter((item) =>
            isRangeAvailable(
              item.unavailableDates,
              dateFilter?.checkIn,
              dateFilter?.checkOut
            )
          )
        : group.items;

      return {
        group: { ...group, items: filteredItems },
        hasOriginalItems,
      };
    });
  }, [groups, isDateFiltered, dateFilter?.checkIn, dateFilter?.checkOut]);

  const [activeCategory, setActiveCategory] = React.useState(
    groups[0]?.id ?? "villa"
  );

  // Scroll-spy agar tab kategori aktif mengikuti section yang sedang dilihat
  React.useEffect(() => {
    if (groups.length === 0) return;

    const elements = groups
      .map((g) => document.getElementById(`property-group-${g.id}`))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible[0]?.target.id) {
          const id = visible[0].target.id.replace("property-group-", "");
          setActiveCategory(id);
        }
      },
      {
        rootMargin: "-110px 0px -60% 0px",
        threshold: 0,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [groups]);

  const handleCategoryClick = (id: PropertyCategoryGroup["id"]) => {
    setActiveCategory(id);
    const target = document.getElementById(`property-group-${id}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section id="villa" className="scroll-mt-20 bg-[#F3F4F6] py-10 sm:py-16">
      <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
        <div className="mb-8 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label={tSection("categoriesAria")}
            className="flex items-center gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:gap-3 sm:overflow-visible sm:pb-0"
          >
            {groups.map((group) => {
              const isActive = group.id === activeCategory;
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleCategoryClick(group.id)}
                  className={cn(
                    "h-9 shrink-0 cursor-pointer rounded-full border px-4 text-xs font-medium uppercase tracking-[0.02em] transition-colors sm:px-5 sm:text-sm",
                    isActive
                      ? "border-foreground bg-foreground text-background"
                      : "border-foreground/80 bg-transparent text-foreground hover:bg-foreground/5"
                  )}
                >
                  {group.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4">
            {isDateFiltered && onClearDateFilter && (
              <button
                type="button"
                onClick={onClearDateFilter}
                className="w-fit cursor-pointer text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                {tSection("resetDateFilter")}
              </button>
            )}
            <Link
              href="/villa-puncak"
              className="hidden shrink-0 text-xs font-medium uppercase tracking-[0.04em] text-foreground underline-offset-4 hover:underline sm:inline-flex"
            >
              {tSection("allVillaPuncak")}
            </Link>
          </div>
        </div>

        <div className="space-y-10 sm:space-y-12">
          {displayGroups.map(({ group, hasOriginalItems }) => (
            <PropertyCarouselRow
              key={group.id}
              group={group}
              hasOriginalItems={hasOriginalItems}
              isDateFiltered={isDateFiltered}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
