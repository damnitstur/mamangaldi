"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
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
import { cn } from "@/lib/utils";

export interface PropertyItem {
  id: string;
  name: string;
  slug: string;
  image: string;
  rating: number;
  reviewCount: number;
  maxGuests: number;
  highlight: string;
  bedrooms: number;
  originalPrice?: string;
  price: string;
}

export interface PropertyCategoryGroup {
  id: string;
  label: string;
  items: PropertyItem[];
}

function createSampleItems(prefix: string): PropertyItem[] {
  return Array.from({ length: 5 }, (_, index) => ({
    id: `${prefix}-${index + 1}`,
    name: "Villa ibu 1",
    slug: `${prefix}-villa-ibu-${index + 1}`,
    image: "/images/property-sample.png",
    rating: 4.8,
    reviewCount: 50,
    maxGuests: 20,
    highlight: "private pool",
    bedrooms: 4,
    originalPrice: "Rp. 1.200.000/night",
    price: "Rp. 1.200.000/night",
  }));
}

const DEFAULT_PROPERTY_GROUPS: PropertyCategoryGroup[] = [
  { id: "villa", label: "VILLA", items: createSampleItems("villa") },
  { id: "glamping", label: "GLAMPING", items: createSampleItems("glamping") },
  { id: "home-stay", label: "HOME STAY", items: createSampleItems("home-stay") },
  { id: "resort", label: "RESORT", items: createSampleItems("resort") },
];

function PropertyCarouselRow({ group }: { group: PropertyCategoryGroup }) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(true);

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
  }, [updateScrollState]);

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
      <h2 className="mb-4 text-xl font-medium uppercase tracking-[0.02em] text-foreground sm:text-2xl">
        {group.label}
      </h2>

      <div className="relative">
        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          className="flex gap-4 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {group.items.map((item) => (
            <Link
              key={item.id}
              href={`#property-${item.slug}`}
              className="group w-[252px] shrink-0 rounded-xl bg-white p-3 transition-colors hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-[272px]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-muted">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="(min-width: 640px) 248px, 228px"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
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
                    aria-label={`Rating ${item.rating} dari 5`}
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
                    <HugeiconsIcon icon={PoolIcon} size={14} strokeWidth={1.6} />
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
            aria-label={`Geser ${group.label} ke kiri`}
            className="absolute top-1/2 -left-3 z-10 size-9 -translate-y-1/2 rounded-full border-border bg-white text-foreground shadow-sm hover:bg-neutral-50"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={1.8} />
          </Button>
        )}

        {canScrollRight && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => scrollByCards("next")}
            aria-label={`Geser ${group.label} ke kanan`}
            className="absolute top-1/2 -right-3 z-10 size-9 -translate-y-1/2 rounded-full border-border bg-white text-foreground shadow-sm hover:bg-neutral-50"
          >
            <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={1.8} />
          </Button>
        )}
      </div>
    </div>
  );
}

export interface PropertySectionProps {
  groups?: PropertyCategoryGroup[];
}

export function PropertySection({
  groups = DEFAULT_PROPERTY_GROUPS,
}: PropertySectionProps) {
  const [activeCategory, setActiveCategory] = React.useState(
    groups[0]?.id ?? "villa"
  );

  const handleCategoryClick = (id: string) => {
    setActiveCategory(id);
    const target = document.getElementById(`property-group-${id}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section id="villa" className="scroll-mt-20 bg-[#F3F4F6] py-12 sm:py-16">
      <div className="mx-auto w-full max-w-[1140px] px-6 sm:px-10">
        <div
          role="tablist"
          aria-label="Kategori properti"
          className="mb-10 flex flex-wrap items-center gap-3"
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
                  "h-9 cursor-pointer rounded-full border px-5 text-xs font-medium uppercase tracking-[0.02em] transition-colors sm:text-sm",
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

        <div className="space-y-12">
          {groups.map((group) => (
            <PropertyCarouselRow key={group.id} group={group} />
          ))}
        </div>
      </div>
    </section>
  );
}
