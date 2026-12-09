"use client";

import * as React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { VillaImage } from "@/components/villa-image";
import { cn } from "@/lib/utils";
import type { VillaGalleryPhoto } from "@/lib/villa-detail-adapter";

export interface VillaGalleryMosaicProps {
  villaName: string;
  villaSlug: string;
  photos: VillaGalleryPhoto[];
}

const ALL_CATEGORY_KEY = "__all__";

export function VillaGalleryMosaic({
  villaName,
  villaSlug,
  photos,
}: VillaGalleryMosaicProps) {
  const t = useTranslations("villaDetail.gallery");
  const [mobileActiveIdx, setMobileActiveIdx] = React.useState(0);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [lightboxIdx, setLightboxIdx] = React.useState(0);
  const [activeCategory, setActiveCategory] =
    React.useState<string>(ALL_CATEGORY_KEY);

  const touchStartX = React.useRef<number | null>(null);
  const touchEndX = React.useRef<number | null>(null);

  const categories = React.useMemo(() => {
    const unique = Array.from(new Set(photos.map((p) => p.category).filter(Boolean)));
    return [ALL_CATEGORY_KEY, ...unique];
  }, [photos]);

  const filteredPhotos = React.useMemo(() => {
    if (activeCategory === ALL_CATEGORY_KEY) return photos;
    return photos.filter((p) => p.category === activeCategory);
  }, [photos, activeCategory]);

  const openLightboxAt = (index: number) => {
    if (photos.length === 0) return;
    setActiveCategory(ALL_CATEGORY_KEY);
    setLightboxIdx(Math.max(0, Math.min(index, photos.length - 1)));
    setLightboxOpen(true);
  };

  React.useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
      } else if (e.key === "ArrowRight") {
        setLightboxIdx((prev) =>
          filteredPhotos.length > 0 ? (prev + 1) % filteredPhotos.length : 0
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIdx((prev) =>
          filteredPhotos.length > 0
            ? (prev - 1 + filteredPhotos.length) % filteredPhotos.length
            : 0
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, filteredPhotos.length]);

  const handleMobileSwipeStart = (e: React.TouchEvent) => {
    touchEndX.current = null;
    touchStartX.current = e.targetTouches[0]?.clientX ?? null;
  };
  const handleMobileSwipeMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0]?.clientX ?? null;
  };
  const handleMobileSwipeEnd = () => {
    if (
      touchStartX.current === null ||
      touchEndX.current === null ||
      photos.length <= 1
    )
      return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 40) {
      setMobileActiveIdx((prev) => (prev + 1) % photos.length);
    } else if (diff < -40) {
      setMobileActiveIdx((prev) => (prev - 1 + photos.length) % photos.length);
    }
  };

  // Jika villa belum memiliki foto sama sekali, tampilkan branded placeholder rapi
  if (photos.length === 0) {
    return (
      <div className="mx-auto w-full max-w-[1140px] md:px-6 md:pt-5 sm:md:px-10">
        <div className="relative aspect-[16/9] w-full overflow-hidden md:h-[360px] md:aspect-auto md:rounded-2xl">
          <VillaImage
            src={null}
            alt={villaName}
            label={villaName}
            seed={villaSlug}
          />
        </div>
      </div>
    );
  }

  const mainPhoto = photos[0];
  const rightPhotos = photos.slice(1, 7);
  const mobilePhoto = photos[mobileActiveIdx] ?? mainPhoto;
  const currentLightboxPhoto = filteredPhotos[lightboxIdx] ?? filteredPhotos[0];

  return (
    <>
      {/* ── DESKTOP BENTO MOSAIC (1 besar kiri + 3x2 kanan, sesuai single page.png) ── */}
      <div className="mx-auto hidden w-full max-w-[1140px] px-6 pt-5 md:block sm:px-10">
        <div
          className={cn(
            "grid gap-2",
            rightPhotos.length > 0 ? "grid-cols-12" : "grid-cols-1"
          )}
        >
          {/* Main Hero Left Photo */}
          <div
            className={cn(
              "group relative h-[340px] overflow-hidden rounded-xl bg-muted lg:h-[380px]",
              rightPhotos.length > 0 ? "col-span-5" : "col-span-1"
            )}
          >
            <button
              type="button"
              onClick={() => openLightboxAt(0)}
              className="relative block h-full w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={t("viewMainPhotoAria", { name: villaName })}
            >
              <Image
                src={mainPhoto.url}
                alt={mainPhoto.alt}
                fill
                priority
                sizes="(min-width: 1140px) 480px, 45vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </button>

            <button
              type="button"
              onClick={() => openLightboxAt(0)}
              className="absolute right-3 bottom-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-blue-200/80 bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-[#2563EB] shadow-sm backdrop-blur-xs transition-colors hover:bg-white"
            >
              <Images className="size-3.5" />
              <span>{t("viewAllPhotos", { count: photos.length })}</span>
            </button>
          </div>

          {/* Right 3x2 Thumbnail Mosaic */}
          {rightPhotos.length > 0 && (
            <div
              className={cn(
                "col-span-7 grid h-[340px] gap-2 lg:h-[380px]",
                rightPhotos.length >= 5
                  ? "grid-cols-3 grid-rows-2"
                  : rightPhotos.length >= 3
                    ? "grid-cols-2 grid-rows-2"
                    : rightPhotos.length === 2
                      ? "grid-cols-2 grid-rows-1"
                      : "grid-cols-1 grid-rows-1"
              )}
            >
              {rightPhotos.map((photo, idx) => {
                const realIdx = idx + 1;
                const isLastVisible =
                  idx === rightPhotos.length - 1 && photos.length > 7;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => openLightboxAt(realIdx)}
                    aria-label={t("viewPhotoAria", {
                      index: realIdx + 1,
                      name: villaName,
                    })}
                    className="group relative h-full w-full cursor-pointer overflow-hidden rounded-xl bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Image
                      src={photo.thumbnailUrl}
                      alt={photo.alt}
                      fill
                      sizes="(min-width: 1140px) 220px, 20vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {isLastVisible && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-semibold text-white transition-colors group-hover:bg-black/55">
                        {t("morePhotos", { count: photos.length - 7 })}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── MOBILE FULL-BLEED PHOTO + BLACK FILMSTRIP (sesuai iPhone 13 & 14 - 1.png) ── */}
      <div className="md:hidden">
        <div
          className="relative aspect-[4/3] w-full select-none overflow-hidden bg-muted"
          onTouchStart={handleMobileSwipeStart}
          onTouchMove={handleMobileSwipeMove}
          onTouchEnd={handleMobileSwipeEnd}
        >
          <button
            type="button"
            onClick={() => openLightboxAt(mobileActiveIdx)}
            className="relative block h-full w-full text-left"
            aria-label={t("zoomPhotoAria", {
              index: mobileActiveIdx + 1,
              total: photos.length,
            })}
          >
            <Image
              key={mobilePhoto.id}
              src={mobilePhoto.url}
              alt={mobilePhoto.alt}
              fill
              priority
              sizes="100vw"
              className="object-cover animate-in fade-in duration-200"
            />
          </button>

          <button
            type="button"
            onClick={() => openLightboxAt(mobileActiveIdx)}
            className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs"
          >
            <Images className="size-3" />
            <span>
              {mobileActiveIdx + 1}/{photos.length}
            </span>
          </button>
        </div>

        {/* Filmstrip Thumbnail Strip */}
        {photos.length > 1 && (
          <div className="bg-black px-1 py-1">
            <div className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {photos.map((photo, idx) => {
                const isActive = idx === mobileActiveIdx;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setMobileActiveIdx(idx)}
                    aria-label={t("selectPhotoAria", { index: idx + 1 })}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "relative h-14 w-[74px] shrink-0 overflow-hidden transition-opacity",
                      isActive
                        ? "opacity-100 ring-2 ring-white ring-inset"
                        : "opacity-65 hover:opacity-90"
                    )}
                  >
                    <Image
                      src={photo.thumbnailUrl}
                      alt={photo.alt}
                      fill
                      sizes="74px"
                      className="object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── FULLSCREEN LIGHTBOX MODAL ── */}
      {lightboxOpen && currentLightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("galleryDialogAria", { name: villaName })}
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{villaName}</p>
              <p className="text-xs text-white/65">
                {lightboxIdx + 1} / {filteredPhotos.length} •{" "}
                {currentLightboxPhoto.category}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label={t("closeGalleryAria")}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Category Filter Chips */}
          {categories.length > 2 && (
            <div className="flex items-center gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6">
              {categories.map((cat) => {
                const isActive = cat === activeCategory;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat);
                      setLightboxIdx(0);
                    }}
                    className={cn(
                      "shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      isActive
                        ? "bg-white text-black"
                        : "bg-white/10 text-white/80 hover:bg-white/20"
                    )}
                  >
                    {cat === ALL_CATEGORY_KEY ? t("allCategory") : cat}
                  </button>
                );
              })}
            </div>
          )}

          {/* Main Lightbox Image */}
          <div className="relative flex flex-1 items-center justify-center px-4 py-2 sm:px-14">
            <div className="relative h-full max-h-[72vh] w-full max-w-5xl">
              <Image
                key={currentLightboxPhoto.id}
                src={currentLightboxPhoto.url}
                alt={currentLightboxPhoto.alt}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            {filteredPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx(
                      (prev) =>
                        (prev - 1 + filteredPhotos.length) %
                        filteredPhotos.length
                    )
                  }
                  aria-label={t("prevPhotoAria")}
                  className="absolute left-2 inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs transition-colors hover:bg-white/25 sm:left-5"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((prev) => (prev + 1) % filteredPhotos.length)
                  }
                  aria-label={t("nextPhotoAria")}
                  className="absolute right-2 inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-xs transition-colors hover:bg-white/25 sm:right-5"
                >
                  <ChevronRight className="size-6" />
                </button>
              </>
            )}
          </div>

          {/* Bottom Filmstrip */}
          {filteredPhotos.length > 1 && (
            <div className="flex justify-center gap-1.5 overflow-x-auto px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {filteredPhotos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className={cn(
                    "relative h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded transition-opacity",
                    idx === lightboxIdx
                      ? "opacity-100 ring-2 ring-white"
                      : "opacity-50 hover:opacity-80"
                  )}
                >
                  <Image
                    src={photo.thumbnailUrl}
                    alt={photo.alt}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
