"use client";

import * as React from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu01Icon } from "@hugeicons/core-free-icons";
import { LogoSingle } from "@/components/Logo";
import { VillaImage } from "@/components/villa-image";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { HeroCategoryItem } from "@/lib/villas-adapter";

export type { HeroCategoryItem };

const DEFAULT_NAV_LINKS = [
  { label: "Home", href: "/", active: true },
  { label: "Villa", href: "#villa", active: false },
  { label: "Calendar", href: "#calendar", active: false },
  { label: "Gallery", href: "#gallery", active: false },
  { label: "About", href: "#about", active: false },
];

function wrapIndex(index: number, length: number) {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

export interface HeroSectionProps {
  items: HeroCategoryItem[];
  className?: string;
}

export function HeroSection({ items, className }: HeroSectionProps) {
  const initialIndex = React.useMemo(() => {
    const idx = items.findIndex((it) => Boolean(it.image));
    return idx >= 0 ? idx : 0;
  }, [items]);

  const [activeIndex, setActiveIndex] = React.useState(initialIndex);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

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
        "relative flex min-h-[calc(100svh-68px)] w-full flex-col justify-between overflow-hidden bg-background px-5 pt-6 pb-4 sm:px-10 md:min-h-[calc(100svh-84px)] lg:h-[calc(100svh-84px)] lg:px-14",
        className
      )}
    >
      {/* Top Navbar */}
      <header className="mx-auto flex w-full max-w-[1320px] shrink-0 items-center justify-between md:justify-center">
        <div className="flex items-center gap-8 md:gap-9">
          <Link href="/" aria-label="Mamang Aldi Home" className="shrink-0">
            <LogoSingle height={24} />
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 md:flex lg:gap-9"
          >
            {DEFAULT_NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={cn(
                  "text-sm transition-colors",
                  link.active
                    ? "font-semibold text-foreground underline decoration-1 underline-offset-4"
                    : "font-normal text-foreground/80 hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}

            <Link
              href="#contact"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-8 rounded-full border-foreground/85 px-4 text-sm font-normal text-foreground hover:bg-foreground hover:text-background"
              )}
            >
              contact
            </Link>
          </nav>
        </div>

        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Buka menu navigasi"
              />
            }
          >
            <HugeiconsIcon icon={Menu01Icon} size={22} strokeWidth={1.75} />
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <LogoSingle height={20} />
                <span>Mamang Aldi</span>
              </SheetTitle>
            </SheetHeader>
            <nav
              aria-label="Navigasi mobile"
              className="flex flex-col gap-4 px-6 pt-2"
            >
              {DEFAULT_NAV_LINKS.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "text-base transition-colors",
                    link.active
                      ? "font-semibold text-foreground underline underline-offset-4"
                      : "text-foreground/75 hover:text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "mt-2 w-fit rounded-full border-foreground/85 px-5 font-normal"
                )}
              >
                contact
              </Link>
            </nav>
          </SheetContent>
        </Sheet>
      </header>

      {/* Main Content: Mobile Stack -> Desktop 3-Column Grid (mengikuti pola responsif PuncakDrive) */}
      {activeItem && (
        <div className="mx-auto flex w-full max-w-[1320px] flex-1 min-h-0 flex-col items-center justify-center gap-6 py-6 sm:gap-8 lg:grid lg:grid-cols-[190px_1fr_210px] lg:items-center lg:gap-6 lg:py-4">
          {/* COL 1 — Vertical Villa List (Desktop only; di layar kecil disembunyikan agar rapi & pakai swipe + dots) */}
          <nav
            aria-label="Daftar villa"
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
              aria-label="Galeri villa"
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

                // Di layar kecil (< sm), hanya tampilkan foto utama agar tidak overflow & tetap bersih.
                // Di tablet (sm..lg), tampilkan 3 slot (-1, 0, +1).
                // Di desktop lebar (xl+), tampilkan 5 slot penuh (-2, -1, 0, +1, +2).
                const sizeClass = isCenter
                  ? "w-full max-w-[300px] aspect-square sm:w-64 sm:max-w-none md:w-72 xl:w-[316px]"
                  : isOuter
                    ? "hidden xl:block xl:size-[52px]"
                    : "hidden sm:block sm:size-28 md:size-32 xl:size-[152px]";

                return (
                  <button
                    key={`${offset}-${item.id}`}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-label={`Pilih ${item.label}`}
                    aria-pressed={isCenter}
                    className={cn(
                      "relative shrink-0 overflow-hidden bg-muted transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      sizeClass,
                      isCenter
                        ? "cursor-default"
                        : "cursor-pointer opacity-85 hover:opacity-100"
                    )}
                  >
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
                  </button>
                );
              })}
            </div>

            {/* Mobile & Tablet Carousel Dots Indicator (menggantikan list kategori di layar kecil) */}
            {count > 1 && (
              <div className="mt-4 flex items-center justify-center gap-1.5 lg:hidden">
                {items.map((item, idx) => {
                  const isActive = idx === safeActiveIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Pilih ${item.label}`}
                      aria-current={isActive ? "true" : undefined}
                      className={cn(
                        "h-1.5 cursor-pointer rounded-full transition-all duration-300",
                        isActive
                          ? "w-6 bg-foreground"
                          : "w-1.5 bg-foreground/25 hover:bg-foreground/50"
                      )}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* COL 3 — Info Villa Aktif (Headline + Specs + Harga) */}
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
            {/* Deskripsi ringkas tampil di desktop saja agar layar kecil tetap bersih */}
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
