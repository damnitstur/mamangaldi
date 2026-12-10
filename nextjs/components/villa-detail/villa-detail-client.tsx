"use client";

import * as React from "react";
import { format } from "date-fns";
import { useLocale, useTranslations } from "next-intl";
import {
  Award,
  Bath,
  BedDouble,
  Building2,
  Car,
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  Flame,
  Gamepad2,
  Home,
  MapPin,
  MessageCircle,
  Mic,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Trees,
  Tv,
  Users,
  UtensilsCrossed,
  Waves,
  Wifi,
  Wind,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { VillaDetailHeader } from "@/components/villa-detail/villa-detail-header";
import { VillaGalleryMosaic } from "@/components/villa-detail/villa-gallery-mosaic";
import { cn } from "@/lib/utils";
import {
  formatRupiahNumber,
  type VillaDetail,
  type VillaHighlightItem,
} from "@/lib/villa-detail-adapter";

const DEFAULT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6281234567890";

function getFacilityIcon(key: string) {
  switch (key) {
    case "private_pool":
      return Waves;
    case "wifi":
      return Wifi;
    case "ac":
      return Wind;
    case "water_heater":
      return Bath;
    case "kitchen_set":
      return UtensilsCrossed;
    case "smart_tv":
      return Tv;
    case "karaoke":
      return Mic;
    case "alat_bbq":
      return Flame;
    case "biliard":
    case "tenis":
      return Gamepad2;
    case "gathering_space":
      return Users;
    case "playground":
    case "mountain_view":
    case "rooftop":
      return Trees;
    default:
      return Check;
  }
}

function getHighlightIcon(kind: VillaHighlightItem["icon"]) {
  switch (kind) {
    case "pool":
      return Waves;
    case "location":
      return MapPin;
    case "award":
      return Award;
    case "shield":
      return ShieldCheck;
    case "sparkles":
    default:
      return Sparkles;
  }
}

function calculateStayEstimate(
  checkIn: Date | undefined,
  checkOut: Date | undefined,
  pricing: VillaDetail["pricing"],
  unavailableDates: string[]
) {
  if (!checkIn || !checkOut || checkOut <= checkIn) return null;

  const blockedSet = new Set(unavailableDates);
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
    const dateKey = `${yyyy}-${mm}-${dd}`;
    if (blockedSet.has(dateKey)) {
      conflicts.push(dateKey);
    }
    const day = cur.getDay();
    let nightRate = pricing.weekday;
    if (day === 5) nightRate = pricing.friday || pricing.weekday;
    else if (day === 6 || day === 0) nightRate = pricing.weekend || pricing.weekday;

    total += nightRate;
    nights++;
    cur.setDate(cur.getDate() + 1);
  }

  return { nights, total, conflicts };
}

export interface VillaDetailClientProps {
  villa: VillaDetail;
}

export function VillaDetailClient({ villa }: VillaDetailClientProps) {
  const locale = useLocale();
  const t = useTranslations("villaDetail");
  const tCommon = useTranslations("common");
  const tCalendar = useTranslations("calendarPage");
  const [checkIn, setCheckIn] = React.useState<Date | undefined>();
  const [checkOut, setCheckOut] = React.useState<Date | undefined>();
  const [activeTab, setActiveTab] = React.useState("informasi-umum");
  const [showAllFacilities, setShowAllFacilities] = React.useState(false);
  const [aboutExpanded, setAboutExpanded] = React.useState(false);
  const [showAllReviews, setShowAllReviews] = React.useState(false);
  const [openFaqId, setOpenFaqId] = React.useState<string | null>(
    villa.faqs[0]?.id ?? null
  );
  const [copiedLink, setCopiedLink] = React.useState(false);

  const navTabs = React.useMemo(() => {
    const base = [
      { id: "informasi-umum", label: t("tabs.overview") },
      ...(villa.rooms.length > 0 ? [{ id: "kamar", label: t("tabs.rooms") }] : []),
      { id: "fasilitas", label: t("tabs.facilities") },
      { id: "penawaran", label: t("tabs.pricing") },
      { id: "ulasan", label: t("tabs.reviews") },
      { id: "lokasi", label: t("tabs.location") },
      ...(villa.faqs.length > 0 ? [{ id: "faq", label: t("tabs.faq") }] : []),
    ];
    return base;
  }, [villa.rooms.length, villa.faqs.length, t]);

  React.useEffect(() => {
    const elements = navTabs
      .map((t) => document.getElementById(t.id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveTab(visible[0].target.id);
        }
      },
      { rootMargin: "-140px 0px -60% 0px", threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [navTabs]);

  const scrollToSection = (id: string) => {
    setActiveTab(id);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSearch = () => {
    scrollToSection("penawaran");
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: villa.name, url });
      } else if (navigator.clipboard && url) {
        await navigator.clipboard.writeText(url);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
    } catch {
      // ignore cancel
    }
  };

  const stayEstimate = React.useMemo(
    () =>
      calculateStayEstimate(
        checkIn,
        checkOut,
        villa.pricing,
        villa.unavailableDates
      ),
    [checkIn, checkOut, villa.pricing, villa.unavailableDates]
  );

  const blockedSet = React.useMemo(
    () => new Set(villa.unavailableDates),
    [villa.unavailableDates]
  );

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

  const visibleFacilities = showAllFacilities
    ? villa.facilities
    : villa.facilities.slice(0, 8);

  const reviewsWithText = villa.reviews.filter((r) => r.text.length > 0);
  const sidebarReviews = showAllReviews
    ? villa.reviews
    : (reviewsWithText.length > 0 ? reviewsWithText : villa.reviews).slice(0, 4);

  const ratingScores = React.useMemo(() => {
    const base = Math.min(5, Math.max(3.5, villa.rating));
    const pct = Math.round((base / 5) * 100);
    return [
      { label: t("scoreComfort"), score: base.toFixed(1), pct },
      {
        label: t("scoreCleanliness"),
        score: Math.min(5, base + 0.1).toFixed(1),
        pct: Math.min(100, pct + 2),
      },
      { label: t("scoreFacilities"), score: base.toFixed(1), pct },
      {
        label: t("scoreLocation"),
        score: Math.min(5, base + 0.1).toFixed(1),
        pct: Math.min(100, pct + 2),
      },
    ];
  }, [villa.rating, t]);

  const whatsappBookingHref = React.useMemo(() => {
    const lines = [t("waGreeting", { name: villa.name })];
    if (checkIn) lines.push(`Check-in: ${format(checkIn, "dd MMM yyyy")}`);
    if (checkOut) lines.push(`Check-out: ${format(checkOut, "dd MMM yyyy")}`);
    if (stayEstimate) {
      lines.push(
        t("waEstimate", {
          nights: stayEstimate.nights,
          total: formatRupiahNumber(stayEstimate.total),
        })
      );
    }
    lines.push(t("waQuestion"));
    return `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [villa.name, checkIn, checkOut, stayEstimate, t]);

  const hasMoreAboutContent =
    Boolean(villa.operations.additionalNotes) ||
    villa.pros.length > 0 ||
    villa.cons.length > 0 ||
    villa.operations.houseRules.length > 0 ||
    villa.operations.cancellationPolicy.length > 0;

  return (
    <div className="min-h-screen bg-[#F9FAFB] pb-12 md:pb-16">
      {/* Top Bar (Desktop black search bar / Mobile white back+logo + horizontal strip) */}
      <VillaDetailHeader
        unavailableDates={villa.unavailableDates}
        checkIn={checkIn}
        checkOut={checkOut}
        onCheckInChange={setCheckIn}
        onCheckOutChange={setCheckOut}
        onSearch={handleSearch}
      />

      {/* Photo Gallery Mosaic (Desktop 1+6 bento / Mobile full-bleed + black filmstrip) */}
      <VillaGalleryMosaic
        villaName={villa.name}
        villaSlug={villa.slug}
        photos={villa.gallery}
      />

      {/* Main Content Container */}
      <div className="mx-auto w-full max-w-[1140px] px-4 pt-4 sm:px-10 md:pt-5">
        {/* ── STICKY SECTION NAV + PRICE CTA BAR (sesuai single page.png) ── */}
        <div className="sticky top-[109px] z-30 mb-4 rounded-xl border border-border bg-white px-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] md:top-[74px] md:px-5">
          <div className="flex items-center justify-between gap-4">
            <nav
              aria-label={t("detailNavAria")}
              className="flex items-center gap-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {navTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => scrollToSection(tab.id)}
                    className={cn(
                      "shrink-0 cursor-pointer border-b-2 py-3.5 text-xs font-medium whitespace-nowrap transition-colors sm:text-[13px]",
                      isActive
                        ? "border-[#2563EB] font-semibold text-[#2563EB]"
                        : "border-transparent text-foreground/75 hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="hidden shrink-0 items-center gap-3 md:flex">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] text-muted-foreground">
                  {tCommon("startingShort")}
                </span>
                <span className="text-base font-semibold text-[#E12D39] lg:text-lg">
                  {villa.pricing.startingPriceCompact}
                </span>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection("penawaran")}
                className="h-9 cursor-pointer rounded-full bg-[#2563EB] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                {t("viewOffers")}
              </button>
            </div>
          </div>
        </div>

        {/* ── MAIN 2-COLUMN LAYOUT (Kiri konten utama, Kanan kartu rating & ulasan) ── */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_310px]">
          {/* LEFT COLUMN */}
          <div className="min-w-0 space-y-4">
            {/* 1. TITLE & ADDRESS CARD */}
            <section
              id="informasi-umum"
              className="scroll-mt-44 rounded-xl border border-border bg-white p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  <Home className="size-3.5" />
                  {villa.propertyTypeLabel}
                </span>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={t("shareAria")}
                  title={copiedLink ? t("linkCopied") : t("shareLink")}
                  className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-white text-foreground transition-colors hover:bg-muted"
                >
                  {copiedLink ? (
                    <Check className="size-4 text-emerald-600" />
                  ) : (
                    <Share2 className="size-4" />
                  )}
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {villa.name}
                </h1>
                <span
                  className="inline-flex items-center gap-0.5 text-amber-500"
                  aria-label={tCommon("ratingOutOf", {
                    rating: villa.rating.toFixed(1),
                  })}
                >
                  {Array.from({ length: 5 }, (_, idx) => (
                    <Star
                      key={idx}
                      className={cn(
                        "size-3.5",
                        idx < Math.round(villa.rating)
                          ? "fill-amber-500 text-amber-500"
                          : "fill-muted text-muted-foreground/30"
                      )}
                    />
                  ))}
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                {villa.location.address}{" "}
                <button
                  type="button"
                  onClick={() => scrollToSection("lokasi")}
                  className="ml-1 inline cursor-pointer font-semibold uppercase tracking-[0.02em] text-[#2563EB] hover:underline"
                >
                  {t("propertyLocationBtn")}
                </button>
              </p>

              {/* Quick Specs Row */}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border/70 pt-3.5 text-xs text-foreground/85">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="size-3.5 text-muted-foreground" />
                  {tCommon("maxGuests", { count: villa.specs.maxGuests })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BedDouble className="size-3.5 text-muted-foreground" />
                  {tCommon("bedrooms", { count: villa.specs.bedrooms })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Bath className="size-3.5 text-muted-foreground" />
                  {tCommon("bathrooms", { count: villa.specs.bathrooms })}
                </span>
                {villa.specs.totalArea && (
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="size-3.5 text-muted-foreground" />
                    {villa.specs.totalArea} m² ·{" "}
                    {tCommon("floors", { count: villa.specs.floorCount })}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-3.5 text-muted-foreground" />
                  {t("checkInOutSpec", {
                    checkIn: villa.operations.checkinTime,
                    checkOut: villa.operations.checkoutTime,
                  })}
                </span>
              </div>
            </section>

            {/* 2. SOROTAN (HIGHLIGHTS) CARD — sesuai single page.png */}
            {villa.highlights.length > 0 && (
              <section className="rounded-xl border border-border bg-white p-5">
                <h2 className="text-base font-bold text-foreground">
                  {t("highlightsTitle")}
                </h2>

                <div className="mt-4 space-y-4">
                  {villa.highlights.map((hl) => {
                    const IconComp = getHighlightIcon(hl.icon);
                    return (
                      <div key={hl.id} className="flex items-start gap-3.5">
                        <div className="relative flex size-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                          <IconComp className="size-5 stroke-[1.6]" />
                          <span className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full border-2 border-white bg-emerald-500 text-white">
                            <Check className="size-2.5 stroke-[3]" />
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 pt-0.5">
                          <p className="text-[13px] leading-snug text-foreground">
                            <strong className="font-semibold">{hl.title}</strong>
                            {" — "}
                            <span className="text-foreground/80">
                              {hl.description}
                            </span>
                          </p>
                          {hl.quote && (
                            <p className="mt-1 text-xs italic text-muted-foreground">
                              &ldquo;{hl.quote}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 3. FASILITAS CARD — sesuai single page.png */}
            {villa.facilities.length > 0 && (
              <section
                id="fasilitas"
                className="scroll-mt-44 rounded-xl border border-border bg-white p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-foreground">
                    {t("facilitiesTitle")}
                  </h2>
                  {villa.facilities.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setShowAllFacilities((prev) => !prev)}
                      className="cursor-pointer text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      {showAllFacilities
                        ? t("showCompact")
                        : t("showAllCount", { count: villa.facilities.length })}
                    </button>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 md:grid-cols-4">
                  {visibleFacilities.map((fac) => {
                    const IconComp = getFacilityIcon(fac.key);
                    return (
                      <div
                        key={fac.key}
                        className="flex items-start gap-2 text-xs text-foreground"
                      >
                        <IconComp className="mt-0.5 size-4 shrink-0 text-foreground/80" />
                        <div className="min-w-0">
                          <p className="font-medium leading-snug">{fac.label}</p>
                          {fac.note && (
                            <p className="text-[11px] text-muted-foreground">
                              {fac.note}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {villa.pool.type !== "none" &&
                  (villa.pool.length || villa.pool.depthDeep) && (
                    <div className="mt-4 rounded-lg bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {t("poolInfoLabel", {
                          type:
                            villa.pool.type === "private"
                              ? t("poolPrivate")
                              : t("poolShared"),
                        })}
                      </span>{" "}
                      {[
                        villa.pool.length && villa.pool.width
                          ? t("poolSize", {
                              length: villa.pool.length,
                              width: villa.pool.width,
                            })
                          : "",
                        villa.pool.depthShallow && villa.pool.depthDeep
                          ? t("poolDepthRange", {
                              shallow: villa.pool.depthShallow,
                              deep: villa.pool.depthDeep,
                            })
                          : villa.pool.depthDeep
                            ? t("poolDepth", { deep: villa.pool.depthDeep })
                            : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  )}
              </section>
            )}

            {/* 4. TENTANG KAMI / DESKRIPSI CARD — sesuai single page.png */}
            <section className="rounded-xl border border-border bg-white p-5">
              <h2 className="text-base font-bold text-foreground">
                {t("aboutTitle")}
              </h2>
              <p className="mt-2.5 text-[13px] leading-relaxed text-foreground/85">
                {villa.description}
              </p>

              {hasMoreAboutContent && (
                <>
                  {aboutExpanded && (
                    <div className="mt-4 space-y-4 border-t border-border/70 pt-4 text-xs">
                      {villa.operations.additionalNotes && (
                        <div>
                          <h3 className="font-semibold text-foreground">
                            {t("additionalNotesTitle")}
                          </h3>
                          <p className="mt-1 leading-relaxed text-muted-foreground">
                            {villa.operations.additionalNotes}
                          </p>
                        </div>
                      )}

                      {(villa.pros.length > 0 || villa.cons.length > 0) && (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          {villa.pros.length > 0 && (
                            <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/40 p-3.5">
                              <h3 className="font-semibold text-emerald-900">
                                {t("prosTitle")}
                              </h3>
                              <ul className="mt-2 space-y-1.5 text-emerald-950/85">
                                {villa.pros.map((item, i) => (
                                  <li key={i} className="flex items-start gap-2">
                                    <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                                    <span className="capitalize">{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {villa.cons.length > 0 && (
                            <div className="rounded-lg border border-amber-200/70 bg-amber-50/40 p-3.5">
                              <h3 className="font-semibold text-amber-900">
                                {t("consTitle")}
                              </h3>
                              <ul className="mt-2 space-y-1.5 text-amber-950/85">
                                {villa.cons.map((item, i) => (
                                  <li key={i} className="flex items-start gap-2">
                                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500" />
                                    <span className="capitalize">{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}

                      {villa.operations.houseRules.length > 0 && (
                        <div>
                          <h3 className="font-semibold text-foreground">
                            {t("houseRulesTitle")}
                          </h3>
                          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted-foreground">
                            {villa.operations.houseRules.map((rule, i) => (
                              <li key={i} className="capitalize">
                                {rule}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {villa.operations.cancellationPolicy.length > 0 && (
                        <div>
                          <h3 className="font-semibold text-foreground">
                            {t("cancellationTitle")}
                          </h3>
                          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted-foreground">
                            {villa.operations.cancellationPolicy.map((pol, i) => (
                              <li key={i} className="capitalize">
                                {pol}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setAboutExpanded((prev) => !prev)}
                    className="mt-2.5 cursor-pointer text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    {aboutExpanded ? t("closeDetails") : t("readMore")}
                  </button>
                </>
              )}
            </section>

            {/* 5. SOFT ROSE CALLOUT BANNER — sesuai single page.png */}
            <div className="rounded-xl bg-[#FEF2F2] px-5 py-4">
              <p className="text-sm font-bold text-[#B91C1C]">
                {villa.operations.additionalNotes
                  ? t("calloutBonusTitle")
                  : t("calloutFavoriteTitle")}
              </p>
              <p className="mt-0.5 text-xs text-foreground/80">
                {villa.operations.additionalNotes
                  ? villa.operations.additionalNotes
                  : t("calloutFavoriteDesc", {
                      rating: villa.rating.toFixed(1),
                      reviews: villa.reviewCount,
                      maxGuests: villa.specs.maxGuests,
                    })}
              </p>
            </div>

            {/* 6. KAMAR & KONFIGURASI (#kamar) */}
            {villa.rooms.length > 0 && (
              <section
                id="kamar"
                className="scroll-mt-44 rounded-xl border border-border bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-foreground">
                    {t("roomsTitle", { count: villa.rooms.length })}
                  </h2>
                  {villa.specs.extraBedFee > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {t("extraBedLabel", {
                        fee: formatRupiahNumber(villa.specs.extraBedFee),
                      })}
                      {villa.specs.extraBedCapacity > 0
                        ? t("extraBedMax", { max: villa.specs.extraBedCapacity })
                        : ""}
                    </span>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {villa.rooms.map((room) => (
                    <div
                      key={room.id}
                      className="rounded-lg border border-border/80 bg-[#FAFAFA] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BedDouble className="size-4 shrink-0 text-foreground/75" />
                          <h3 className="text-xs font-semibold text-foreground sm:text-[13px]">
                            {room.name}
                          </h3>
                        </div>
                        <span className="shrink-0 rounded-full border border-border bg-white px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {t("floorBadge", { floor: room.floor })}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {room.bathroomType && (
                          <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                            {room.bathroomType === "ensuite"
                              ? t("bathroomEnsuite")
                              : t("bathroomShared")}
                          </span>
                        )}
                        {room.beds.map((b, bIdx) => (
                          <span
                            key={bIdx}
                            className="rounded bg-muted px-2 py-0.5 text-[11px] text-foreground/80"
                          >
                            {b.quantity}× {b.type}
                            {b.size ? ` (${b.size})` : ""}
                          </span>
                        ))}
                      </div>

                      {room.notes && (
                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                          {room.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 7. HARGA & KETERSEDIAAN (#penawaran) */}
            <section
              id="penawaran"
              className="scroll-mt-44 rounded-xl border border-border bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    {t("pricingTitle")}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("pricingSubtitle", { maxGuests: villa.specs.maxGuests })}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-border p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {tCalendar("rateWeekday")}
                  </p>
                  <p className="mt-1 text-base font-bold text-foreground">
                    {formatRupiahNumber(villa.pricing.weekday)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {tCommon("perNight")}
                  </p>
                </div>

                <div className="rounded-lg border border-border p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {tCalendar("rateFriday")}
                  </p>
                  <p className="mt-1 text-base font-bold text-foreground">
                    {formatRupiahNumber(villa.pricing.friday)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {tCommon("perNight")}
                  </p>
                </div>

                <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-blue-700">
                    {tCalendar("rateWeekend")}
                  </p>
                  <p className="mt-1 text-base font-bold text-foreground">
                    {formatRupiahNumber(villa.pricing.weekend)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {tCommon("perNight")}
                  </p>
                </div>
              </div>

              {/* Estimasi saat tanggal dipilih */}
              {stayEstimate && (
                <div
                  className={cn(
                    "mt-4 rounded-lg border p-4",
                    stayEstimate.conflicts.length > 0
                      ? "border-red-200 bg-red-50/60"
                      : "border-emerald-200 bg-emerald-50/50"
                  )}
                >
                  {stayEstimate.conflicts.length > 0 ? (
                    <p className="text-xs font-medium text-red-700">
                      {t("conflictMessage", {
                        dates: stayEstimate.conflicts.join(", "),
                      })}
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-emerald-900">
                          {t("availableForNights", {
                            nights: stayEstimate.nights,
                            range: `${checkIn ? format(checkIn, "dd MMM") : ""} – ${checkOut ? format(checkOut, "dd MMM yyyy") : ""}`,
                          })}
                        </p>
                        <p className="mt-0.5 text-lg font-bold text-foreground">
                          {formatRupiahNumber(stayEstimate.total)}
                        </p>
                      </div>
                      <a
                        href={whatsappBookingHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-[#2563EB] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                      >
                        <MessageCircle className="size-4" />
                        {t("bookViaWhatsapp")}
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Kalender ketersediaan + CTA */}
              <div className="mt-5 flex flex-col items-start justify-between gap-5 border-t border-border/70 pt-5 md:flex-row">
                <div className="w-full overflow-x-auto md:w-auto">
                  <p className="mb-2 text-xs font-semibold text-foreground">
                    {t("checkAvailableDates")}
                  </p>
                  <Calendar
                    mode="range"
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
                    className="rounded-lg border border-border"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between space-y-3 rounded-xl bg-muted/40 p-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-foreground">
                      {t("directBookingTitle")}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {t("directBookingDesc")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={whatsappBookingHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-[#2563EB] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
                    >
                      <MessageCircle className="size-4" />
                      {t("inquireWhatsapp")}
                    </a>
                    {(checkIn || checkOut) && (
                      <button
                        type="button"
                        onClick={() => {
                          setCheckIn(undefined);
                          setCheckOut(undefined);
                        }}
                        className="cursor-pointer px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        {t("resetDates")}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* 8. LOKASI & AKSES (#lokasi) */}
            <section
              id="lokasi"
              className="scroll-mt-44 rounded-xl border border-border bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-foreground">
                  {t("locationTitle")}
                </h2>
                {villa.location.mapsUrl && (
                  <a
                    href={villa.location.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    {t("openGoogleMaps")}
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>

              <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                {villa.location.address}
              </p>

              <div className="mt-3 flex flex-wrap gap-3 text-xs text-foreground/85">
                {villa.location.distanceFromMainRoad && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1">
                    <MapPin className="size-3.5 text-muted-foreground" />
                    {t("distanceFromMainRoad", {
                      distance: villa.location.distanceFromMainRoad,
                    })}
                  </span>
                )}
                {villa.location.parking && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1">
                    <Car className="size-3.5 text-muted-foreground" />
                    {t("parkingLabel", { parking: villa.location.parking })}
                  </span>
                )}
                {villa.location.viewType && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1">
                    <Trees className="size-3.5 text-muted-foreground" />
                    {t("viewLabel", { view: villa.location.viewType })}
                  </span>
                )}
              </div>

              {villa.location.latitude && villa.location.longitude && (
                <div className="mt-4 overflow-hidden rounded-xl border border-border">
                  <iframe
                    title={t("mapTitle", { name: villa.name })}
                    src={`https://maps.google.com/maps?q=${villa.location.latitude},${villa.location.longitude}&hl=${locale}&z=15&output=embed`}
                    className="h-[260px] w-full border-0 sm:h-[320px]"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
            </section>

            {/* 9. FAQ (#faq) */}
            {villa.faqs.length > 0 && (
              <section
                id="faq"
                className="scroll-mt-44 rounded-xl border border-border bg-white p-5"
              >
                <h2 className="text-base font-bold text-foreground">
                  {t("faqTitle")}
                </h2>
                <div className="mt-3 divide-y divide-border">
                  {villa.faqs.map((faq) => {
                    const isOpen = openFaqId === faq.id;
                    return (
                      <div key={faq.id} className="py-3 first:pt-1 last:pb-0">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenFaqId(isOpen ? null : faq.id)
                          }
                          aria-expanded={isOpen}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 text-left text-[13px] font-medium text-foreground"
                        >
                          <span>{faq.question}</span>
                          <ChevronDown
                            className={cn(
                              "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                              isOpen && "rotate-180"
                            )}
                          />
                        </button>
                        {isOpen && (
                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                            {faq.answer}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* RIGHT SIDEBAR — RATING & ULASAN (sesuai single page.png) */}
          <aside
            id="ulasan"
            className="scroll-mt-36 space-y-4 lg:sticky lg:top-[136px]"
          >
            <div className="rounded-xl border border-border bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-lg font-bold text-white">
                    {locale === "id"
                      ? villa.rating.toFixed(1).replace(".", ",")
                      : villa.rating.toFixed(1)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#2563EB]">
                      {villa.ratingLabel}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t("googleReviewsCount", { count: villa.reviewCount })}
                    </p>
                  </div>
                </div>

                {villa.reviews.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllReviews((prev) => !prev)}
                    className="shrink-0 cursor-pointer text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    {showAllReviews ? t("compact") : t("viewAll")}
                  </button>
                )}
              </div>

              {/* 2x2 Blue Score Bars */}
              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 border-b border-border/70 pb-4">
                {ratingScores.map((metric) => (
                  <div key={metric.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="truncate text-foreground/80">
                        {metric.label}
                      </span>
                      <span className="font-semibold text-[#2563EB]">
                        {locale === "id"
                          ? metric.score.replace(".", ",")
                          : metric.score}
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#2563EB]"
                        style={{ width: `${metric.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Guest Reviews List */}
              {sidebarReviews.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-xs font-bold text-foreground">
                    {t("guestsLikedTitle")}
                  </h3>

                  <div className="mt-3 divide-y divide-border/70">
                    {sidebarReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="py-3 first:pt-0 last:pb-0"
                      >
                        <p className="text-xs leading-relaxed text-foreground/85">
                          {rev.text
                            ? `"${rev.text}"`
                            : `"${t("defaultReviewQuote", {
                                rating: rev.rating,
                                name: villa.name,
                              })}"`}
                        </p>
                        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-500">
                            <Star className="size-3 fill-amber-500" />
                            {rev.rating}
                          </span>
                          <span className="font-semibold text-foreground">
                            {rev.authorName}
                          </span>
                          {rev.dateLabel && (
                            <>
                              <span>·</span>
                              <span>{rev.dateLabel}</span>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Sticky Bottom Price & Booking Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white px-4 py-3 shadow-[0_-2px_10px_rgba(0,0,0,0.05)] md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] text-muted-foreground">
              {tCommon("startingFrom")}
            </p>
            <p className="text-base font-bold leading-tight text-[#E12D39]">
              {villa.pricing.startingPriceCompact}
              <span className="text-[11px] font-normal text-muted-foreground">
                {tCommon("perNight")}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => scrollToSection("penawaran")}
            className="h-10 cursor-pointer rounded-full bg-[#2563EB] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
          >
            {t("viewOffers")}
          </button>
        </div>
      </div>
    </div>
  );
}
