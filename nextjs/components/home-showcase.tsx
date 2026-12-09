"use client";

import * as React from "react";
import { Link } from "@/i18n/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  InstagramIcon,
  TiktokIcon,
  WhatsappBusinessIcon,
} from "@hugeicons/core-free-icons";
import { LogoSingle } from "@/components/Logo";
import { BookingSearchBar } from "@/components/booking-search-bar";
import { HeroSection, type HeroCategoryItem } from "@/components/hero-section";
import {
  PropertySection,
  type PropertyCategoryGroup,
} from "@/components/property-section";
import { cn } from "@/lib/utils";

const SOCIAL_LINKS = [
  {
    label: "TikTok",
    href: "https://www.tiktok.com",
    icon: TiktokIcon,
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com",
    icon: InstagramIcon,
  },
  {
    label: "WhatsApp",
    href: "https://wa.me",
    icon: WhatsappBusinessIcon,
  },
];

export interface HomeShowcaseProps {
  heroItems: HeroCategoryItem[];
  propertyGroups: PropertyCategoryGroup[];
}

export function HomeShowcase({
  heroItems,
  propertyGroups,
}: HomeShowcaseProps) {
  const sentinelRef = React.useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [dateFilter, setDateFilter] = React.useState<{
    checkIn?: Date;
    checkOut?: Date;
  }>({});

  React.useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsExpanded(!entry.isIntersecting && entry.boundingClientRect.top <= 120);
      },
      {
        rootMargin: "-120px 0px 0px 0px",
        threshold: 0,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const handleSearch = (params: { checkIn?: Date; checkOut?: Date }) => {
    setDateFilter(params);
    const target = document.getElementById("villa");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="relative">
      <HeroSection items={heroItems} />

      <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />

      <div
        className={cn(
          "sticky top-0 z-40 transition-colors duration-300",
          isExpanded ? "bg-black" : "bg-background"
        )}
      >
        <div
          className={cn(
            "relative mx-auto flex w-full max-w-[1320px] flex-col items-center justify-center gap-4 px-5 transition-[padding] duration-300 sm:px-10 md:flex-row lg:px-14",
            isExpanded ? "py-3.5" : "py-4 md:py-5"
          )}
        >
          {/* Desktop Left Logo (hilang halus saat sticky bar melebar) */}
          <Link
            href="/"
            aria-label="Mamang Aldi"
            aria-hidden={isExpanded}
            tabIndex={isExpanded ? -1 : undefined}
            className={cn(
              "hidden items-center gap-2 text-foreground transition-opacity duration-300 md:absolute md:left-10 md:flex lg:left-14",
              isExpanded ? "pointer-events-none opacity-0" : "opacity-100"
            )}
          >
            <LogoSingle height={26} variant="monochrome" />
            <span className="flex flex-col leading-none">
              <span className="text-[8px] font-medium tracking-tight text-foreground/80">
                Mamang
              </span>
              <span className="text-[13px] font-bold tracking-tight">Aldi</span>
            </span>
          </Link>

          {/* Search Bar: disembunyikan di Hero mobile (< md) seperti PuncakDrive agar layar kecil rapi;
              muncul otomatis saat sticky bar aktif (scroll ke katalog) & selalu tampil di md+ */}
          <div
            className={cn(
              "w-full justify-center",
              isExpanded ? "flex" : "hidden md:flex"
            )}
          >
            <BookingSearchBar expanded={isExpanded} onSearch={handleSearch} />
          </div>

          {/* Desktop Right Socials */}
          <div
            aria-hidden={isExpanded}
            className={cn(
              "hidden items-center gap-3.5 text-foreground transition-opacity duration-300 md:absolute md:right-10 md:flex lg:right-14",
              isExpanded ? "pointer-events-none opacity-0" : "opacity-100"
            )}
          >
            {SOCIAL_LINKS.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                tabIndex={isExpanded ? -1 : undefined}
                className="transition-opacity hover:opacity-65"
              >
                <HugeiconsIcon
                  icon={social.icon}
                  size={20}
                  strokeWidth={1.6}
                />
              </a>
            ))}
          </div>

          {/* Mobile Hero Footer Bar: Logo kiri + Social kanan (rapi seperti PuncakDrive) */}
          {!isExpanded && (
            <div className="flex w-full items-center justify-between md:hidden">
              <Link
                href="/"
                aria-label="Mamang Aldi"
                className="flex items-center gap-2 text-foreground"
              >
                <LogoSingle height={24} variant="monochrome" />
                <span className="flex flex-col leading-none">
                  <span className="text-[8px] font-medium tracking-tight text-foreground/80">
                    Mamang
                  </span>
                  <span className="text-[13px] font-bold tracking-tight">
                    Aldi
                  </span>
                </span>
              </Link>

              <div className="flex items-center gap-3.5 text-foreground">
                {SOCIAL_LINKS.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="transition-opacity hover:opacity-65"
                  >
                    <HugeiconsIcon
                      icon={social.icon}
                      size={20}
                      strokeWidth={1.6}
                    />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <PropertySection
        groups={propertyGroups}
        dateFilter={dateFilter}
        onClearDateFilter={() => setDateFilter({})}
      />
    </div>
  );
}
