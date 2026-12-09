"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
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
  const [selectedSlug, setSelectedSlug] = React.useState(
    villas[0]?.slug ?? ""
  );
  const [checkIn, setCheckIn] = React.useState<Date | undefined>();
  const [checkOut, setCheckOut] = React.useState<Date | undefined>();

  const activeVilla =
    villas.find((v) => v.slug === selectedSlug) ?? villas[0] ?? null;

  const today = React.useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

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
        Data jadwal villa belum tersedia.
      </section>
    );
  }

  const waMessageLines = [
    `Halo Mamang Aldi, saya ingin cek & booking *${activeVilla.name}*.`,
  ];
  if (checkIn) waMessageLines.push(`Check-in: ${format(checkIn, "dd MMM yyyy")}`);
  if (checkOut)
    waMessageLines.push(`Check-out: ${format(checkOut, "dd MMM yyyy")}`);
  if (estimate && estimate.conflicts.length === 0) {
    waMessageLines.push(
      `Estimasi (${estimate.nights} malam): ${formatRupiahNumber(estimate.total)}`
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
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Kalender Ketersediaan Realtime
          </p>
          <h1 className="mt-2 text-2xl font-medium tracking-tight text-foreground sm:text-4xl">
            Cek Jadwal & Estimasi Tarif Menginap
          </h1>
          <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Pilih villa untuk melihat tanggal yang sudah terisi (sinkron
            langsung dengan Google Calendar pengelola) serta hitung estimasi
            biaya menginap Anda.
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
                    "h-9 shrink-0 cursor-pointer rounded-full border px-4 text-xs font-medium uppercase tracking-[0.02em] transition-colors",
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
                    Jadwal {activeVilla.name}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full border border-foreground/30 bg-white" />
                    Tersedia
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-foreground" />
                    Terpilih
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-muted-foreground/30" />
                    Terisi / Lewat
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
                    if (date < today) return true;
                    const yyyy = date.getFullYear();
                    const mm = String(date.getMonth() + 1).padStart(2, "0");
                    const dd = String(date.getDate()).padStart(2, "0");
                    return blockedSet.has(`${yyyy}-${mm}-${dd}`);
                  }}
                  className="rounded-xl border border-border/70 p-3"
                />
              </div>

              {/* 3-Tier Tariff Summary */}
              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-border/70 pt-5 sm:grid-cols-3">
                <div className="rounded-xl bg-[#F9FAFB] p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Minggu – Kamis
                  </p>
                  <p className="mt-1 text-sm font-bold text-foreground">
                    {formatRupiahNumber(activeVilla.pricing.weekday)}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      /malam
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-[#F9FAFB] p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Jumat
                  </p>
                  <p className="mt-1 text-sm font-bold text-foreground">
                    {formatRupiahNumber(activeVilla.pricing.friday)}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      /malam
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-[#F9FAFB] p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Sabtu & Libur
                  </p>
                  <p className="mt-1 text-sm font-bold text-foreground">
                    {formatRupiahNumber(activeVilla.pricing.weekend)}
                    <span className="text-[11px] font-normal text-muted-foreground">
                      /malam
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
                      Maks {activeVilla.specs.maxGuests} tamu
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BedDouble className="size-3.5" />
                      {activeVilla.specs.bedrooms} kamar
                    </span>
                  </div>

                  {/* Selected Dates Summary */}
                  <div className="mt-4 rounded-xl border border-border/80 bg-[#FAFAFA] p-3.5 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          Check-in
                        </p>
                        <p className="mt-0.5 font-semibold text-foreground">
                          {checkIn ? format(checkIn, "dd MMM yyyy") : "Pilih tanggal"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          Check-out
                        </p>
                        <p className="mt-0.5 font-semibold text-foreground">
                          {checkOut ? format(checkOut, "dd MMM yyyy") : "Pilih tanggal"}
                        </p>
                      </div>
                    </div>

                    {estimate && (
                      <div className="mt-3 border-t border-border/70 pt-3">
                        {estimate.conflicts.length > 0 ? (
                          <p className="font-medium text-red-600">
                            Ada tanggal terisi di rentang ini (
                            {estimate.conflicts.join(", ")}). Pilih rentang lain.
                          </p>
                        ) : (
                          <div className="flex items-baseline justify-between">
                            <span className="text-muted-foreground">
                              Estimasi {estimate.nights} malam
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
                      Booking via WhatsApp
                    </a>
                    <Link
                      href={`/villa/${activeVilla.slug}`}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-border bg-white px-5 text-xs font-medium text-foreground transition-colors hover:bg-muted/60"
                    >
                      Lihat Detail Lengkap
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
