"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu01Icon } from "@hugeicons/core-free-icons";
import { LogoSingle } from "@/components/Logo";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export interface HeroCategoryItem {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
}

const DEFAULT_NAV_LINKS = [
  { label: "Home", href: "/", active: true },
  { label: "Villa", href: "#villa", active: false },
  { label: "Calendar", href: "#calendar", active: false },
  { label: "Gallery", href: "#gallery", active: false },
  { label: "About", href: "#about", active: false },
];

const DEFAULT_HERO_ITEMS: HeroCategoryItem[] = [
  {
    id: "villa-kategori-1",
    label: "VILLA KATEGORI 1",
    title: "YOUR TEXT HERE",
    subtitle: "YOUR TEXT HERE",
    image: "/images/villa-sample.png",
    imageAlt: "Villa Kategori 1",
  },
  {
    id: "villa-kategori-2",
    label: "VILLA KATEGORI 2",
    title: "YOUR TEXT HERE",
    subtitle: "YOUR TEXT HERE",
    image: "/images/villa-sample.png",
    imageAlt: "Villa Kategori 2",
  },
  {
    id: "villa-kategori-3",
    label: "VILLA KATEGORI 3",
    title: "YOUR TEXT HERE",
    subtitle: "YOUR TEXT HERE",
    image: "/images/villa-sample.png",
    imageAlt: "Villa Kategori 3",
  },
  {
    id: "villa-kategori-4",
    label: "VILLA KATEGORI 4",
    title: "YOUR TEXT HERE",
    subtitle: "YOUR TEXT HERE",
    image: "/images/villa-sample.png",
    imageAlt: "Villa Kategori 4",
  },
  {
    id: "villa-kategori-5",
    label: "VILLA KATEGORI 5",
    title: "YOUR TEXT HERE",
    subtitle: "YOUR TEXT HERE",
    image: "/images/villa-sample.png",
    imageAlt: "Villa Kategori 5",
  },
  {
    id: "villa-kategori-6",
    label: "VILLA KATEGORI 6",
    title: "YOUR TEXT HERE",
    subtitle: "YOUR TEXT HERE",
    image: "/images/villa-sample.png",
    imageAlt: "Villa Kategori 6",
  },
];

function wrapIndex(index: number, length: number) {
  return ((index % length) + length) % length;
}

export interface HeroSectionProps {
  items?: HeroCategoryItem[];
  className?: string;
}

export function HeroSection({
  items = DEFAULT_HERO_ITEMS,
  className,
}: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const count = items.length;
  const activeItem = items[activeIndex] ?? items[0];

  const gallerySlots = React.useMemo(() => {
    const offsets = [-2, -1, 0, 1, 2] as const;
    return offsets.map((offset) => {
      const idx = wrapIndex(activeIndex + offset, count);
      return {
        offset,
        index: idx,
        item: items[idx],
      };
    });
  }, [activeIndex, count, items]);

  const handleGalleryKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>
  ) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setActiveIndex((prev) => wrapIndex(prev - 1, count));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setActiveIndex((prev) => wrapIndex(prev + 1, count));
    }
  };

  return (
    <section
      className={cn(
        "flex min-h-[calc(100dvh-84px)] flex-col justify-between bg-background px-6 pt-7 pb-4 sm:px-10 lg:px-14",
        className
      )}
    >
      <header className="mx-auto flex w-full max-w-[1320px] items-center justify-between md:justify-center">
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

      <div className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col justify-center gap-8 py-8 lg:grid lg:grid-cols-[180px_1fr_180px] lg:items-center lg:gap-6">
        <nav
          aria-label="Kategori villa"
          className="hidden flex-col items-start gap-2.5 lg:flex"
        >
          {items.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "cursor-pointer text-left text-[13px] uppercase tracking-[0.02em] transition-colors",
                  isActive
                    ? "font-semibold text-foreground"
                    : "font-normal text-foreground/65 hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div
          role="region"
          aria-label="Galeri villa"
          tabIndex={0}
          onKeyDown={handleGalleryKeyDown}
          className="flex items-center justify-center gap-3 outline-none sm:gap-4 xl:gap-5"
        >
          {gallerySlots.map(({ offset, index, item }) => {
            const isCenter = offset === 0;
            const isOuter = Math.abs(offset) === 2;

            const sizeClass = isCenter
              ? "size-56 sm:size-72 xl:size-[316px]"
              : isOuter
                ? "hidden size-11 sm:block sm:size-12 xl:size-[52px]"
                : "size-20 sm:size-32 xl:size-[152px]";

            return (
              <button
                key={`${offset}-${item.id}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Pilih ${item.label}`}
                aria-pressed={isCenter}
                className={cn(
                  "relative shrink-0 overflow-hidden bg-muted transition-opacity duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  sizeClass,
                  isCenter
                    ? "cursor-default"
                    : "cursor-pointer opacity-90 hover:opacity-100"
                )}
              >
                <Image
                  src={item.image}
                  alt={item.imageAlt}
                  fill
                  sizes={
                    isCenter
                      ? "(min-width: 1280px) 316px, (min-width: 640px) 288px, 224px"
                      : isOuter
                        ? "52px"
                        : "152px"
                  }
                  priority={isCenter}
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>

        <div className="flex flex-col items-center text-center">
          <h1 className="text-[13px] font-bold uppercase tracking-[0.02em] text-foreground">
            {activeItem.title}
          </h1>
          <p className="mt-2 text-[13px] font-normal uppercase tracking-[0.02em] text-foreground/80">
            {activeItem.subtitle}
          </p>
        </div>

        <nav
          aria-label="Kategori villa mobile"
          className="flex items-center gap-4 overflow-x-auto pb-1 lg:hidden"
        >
          {items.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "shrink-0 cursor-pointer text-xs uppercase tracking-[0.02em] transition-colors",
                  isActive
                    ? "font-semibold text-foreground underline underline-offset-4"
                    : "font-normal text-foreground/65 hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
