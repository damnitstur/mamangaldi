"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { VillaImage } from "@/components/villa-image";
import { cn } from "@/lib/utils";
import type { HeroCategoryItem } from "@/lib/villas-adapter";

export type { HeroCategoryItem };

function wrapIndex(index: number, length: number) {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

export interface HeroSectionProps {
  items: HeroCategoryItem[];
  className?: string;
}

export function HeroSection({ items, className }: HeroSectionProps) {
  const tHero = useTranslations("hero");
  const initialIndex = React.useMemo(() => {
    const idx = items.findIndex((it) => Boolean(it.image));
    return idx >= 0 ? idx : 0;
  }, [items]);

  const [activeIndex, setActiveIndex] = React.useState(initialIndex);

  const touchStartX = React.useRef<number | null>(null);
  const touchEndX = React.useRef<number | null>(null);

  const count = items.length;
  const safeActiveIndex = count > 0 ? wrapIndex(activeIndex, count) : 0;
  const activeItem = items[safeActiveIndex];

  const handlePrevSlide = React.useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => wrapIndex(prev - 1, count));
  }, [count]);

  const handleNextSlide = React.useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => wrapIndex(prev + 1, count));
  }, [count]);

  const gallerySlots = React.useMemo(() => {
    if (count === 0) return [];
    const offsets = [-2, -1, 0, 1, 2] as const;
    return offsets.map((offset) => {
      const idx = wrapIndex(safeActiveIndex + offset, count);
      return {
        offset,
        index: idx,
        item: items[idx],
      };
    });
  }, [safeActiveIndex, count, items]);

  const handleGalleryKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>
  ) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrevSlide();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNextSlide();
    }
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchEndX.current = null;
    touchStartX.current = event.targetTouches[0]?.clientX ?? null;
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    touchEndX.current = event.targetTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const distance = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 40;
    if (distance > minSwipeDistance) {
      handleNextSlide();
    } else if (distance < -minSwipeDistance) {
      handlePrevSlide();
    }
  };

  return (
    <section
      className={cn(
        "relative flex min-h-[calc(100svh-124px)] w-full flex-col justify-center overflow-hidden bg-background px-5 pt-2 pb-4 sm:px-10 md:min-h-[calc(100svh-140px)] lg:h-[calc(100svh-140px)] lg:px-14",
        className
      )}
    >
      {/* Main Content: Mobile Stack -> Desktop 3-Column Grid (pola responsif PuncakDrive) */}
      {activeItem && (
        <div className="mx-auto flex w-full max-w-[1320px] flex-1 min-h-0 flex-col items-center justify-center gap-6 py-4 sm:gap-8 lg:grid lg:grid-cols-[190px_1fr_210px] lg:items-center lg:gap-6 lg:py-4">
          {/* COL 1 — Vertical Villa List (Desktop only; mobile pakai swipe + dots) */}
          <nav
            aria-label={tHero("villaListAria")}
            className="hidden flex-col items-start gap-2.5 lg:flex"
          >
            {items.map((item, idx) => {
              const isActive = idx === safeActiveIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "cursor-pointer text-left text-[13px] uppercase tracking-[0.03em] transition-all duration-200",
                    isActive
                      ? "font-semibold text-foreground"
                      : "font-normal text-foreground/55 hover:text-foreground"
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* COL 2 — Showcase Galeri Villa (Touch Swipe aktif di mobile, stepped 5-slot di desktop) */}
          <div className="flex w-full flex-col items-center justify-center">
            <div
              role="region"
              aria-label={tHero("galleryAria")}
              tabIndex={0}
              onKeyDown={handleGalleryKeyDown}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className="flex w-full select-none items-center justify-center gap-3 outline-none sm:gap-4 xl:gap-5"
            >
              {gallerySlots.map(({ offset, index, item }) => {
                const isCenter = offset === 0;
                const isOuter = Math.abs(offset) === 2;

                const sizeClass = isCenter
                  ? "w-full max-w-[300px] aspect-square sm:w-64 sm:max-w-none md:w-72 xl:w-[316px]"
                  : isOuter
                    ? "hidden xl:block xl:size-[52px]"
                    : "hidden sm:block sm:size-28 md:size-32 xl:size-[152px]";

                const imageNode = (
                  <VillaImage
                    key={isCenter ? item.id : undefined}
                    src={item.image}
                    alt={item.imageAlt}
                    label={item.label}
                    seed={item.slug}
                    compact={!isCenter && !isOuter}
                    tiny={isOuter}
                    sizes={
                      isCenter
                        ? "(min-width: 1280px) 316px, (min-width: 768px) 288px, (min-width: 640px) 256px, 300px"
                        : isOuter
                          ? "52px"
                          : "152px"
                    }
                    priority={isCenter}
                    className={cn(
                      "transition-transform duration-300",
                      isCenter && "animate-in fade-in duration-300"
                    )}
                  />
                );

                if (isCenter) {
                  return (
                    <Link
                      key={`${offset}-${item.id}`}
                      href={`/villa/${item.slug}`}
                      aria-label={item.title}
                      className={cn(
                        "relative block shrink-0 overflow-hidden bg-muted transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        sizeClass
                      )}
                    >
                      {imageNode}
                    </Link>
                  );
                }

                return (
                  <button
                    key={`${offset}-${item.id}`}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-label={tHero("selectItemAria", { label: item.label })}
                    aria-pressed={false}
                    className={cn(
                      "relative shrink-0 cursor-pointer overflow-hidden bg-muted opacity-85 transition-all duration-300 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      sizeClass
                    )}
                  >
                    {imageNode}
                  </button>
                );
              })}
            </div>

            {/* Mobile & Tablet Carousel Dots Indicator */}
            {count > 1 && (
              <div className="mt-3 flex items-center justify-center gap-0.5 lg:hidden">
                {items.map((item, idx) => {
                  const isActive = idx === safeActiveIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={tHero("selectItemAria", { label: item.label })}
                      aria-current={isActive ? "true" : undefined}
                      className="inline-flex h-8 min-w-7 cursor-pointer items-center justify-center px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-full"
                    >
                      <span
                        className={cn(
                          "block h-1.5 rounded-full transition-all duration-300",
                          isActive
                            ? "w-6 bg-foreground"
                            : "w-1.5 bg-foreground/25 hover:bg-foreground/50"
                        )}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* COL 3 — Info Villa Aktif */}
          <div className="flex max-w-xs flex-col items-center text-center lg:max-w-none lg:items-start lg:text-left">
            <Link
              href={`/villa/${activeItem.slug}`}
              className="text-sm font-bold uppercase tracking-[0.04em] text-foreground underline-offset-4 hover:underline sm:text-[15px] lg:text-[13px]"
            >
              {activeItem.title}
            </Link>
            <p className="mt-1.5 text-[11px] font-normal uppercase tracking-[0.03em] text-foreground/75 sm:text-xs lg:mt-2 lg:text-[12px]">
              {activeItem.subtitle}
            </p>
            <p className="mt-1 text-xs font-medium text-foreground/90 lg:mt-2">
              {activeItem.priceLabel}
            </p>
            {activeItem.description && (
              <p className="mt-2.5 hidden line-clamp-3 text-xs leading-relaxed text-muted-foreground lg:block">
                {activeItem.description}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
