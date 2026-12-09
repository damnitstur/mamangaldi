import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  CalendarCheck2,
  CheckCircle2,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { HomeCta } from "@/components/home-cta";
import { VillaImage } from "@/components/villa-image";
import { getAllVillaDetails, getHomeShowcaseData } from "@/lib/villas-source";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Tentang Kami — Mamang Aldi",
  description:
    "Kenali Mamang Aldi, pengelola villa private pool pilihan di kawasan Puncak Bogor dengan jadwal realtime dan harga transparan langsung pengelola.",
};

const DEFAULT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6281234567890";

const SERVICE_PILLARS = [
  {
    icon: ShieldCheck,
    title: "Dikelola Langsung & Terawat",
    description:
      "Setiap unit kami rawat rutin — mulai dari kebersihan kolam renang, perlengkapan dapur, hingga kenyamanan kamar sebelum tamu tiba.",
  },
  {
    icon: CalendarCheck2,
    title: "Kalender Ketersediaan Realtime",
    description:
      "Jadwal booking tersinkronisasi langsung dengan sistem kalender kami sehingga Anda bisa mengecek tanggal kosong secara akurat sebelum menghubungi admin.",
  },
  {
    icon: Sparkles,
    title: "Harga Transparan Tanpa Biaya Tersembunyi",
    description:
      "Tarif weekday, Jumat, dan weekend ditampilkan terbuka di setiap halaman villa lengkap dengan rincian kapasitas dan biaya extra bed.",
  },
  {
    icon: Users,
    title: "Siap untuk Keluarga & Rombongan",
    description:
      "Pilihan unit mulai dari villa hangat untuk keluarga kecil hingga villa berkapasitas besar untuk arisan, reuni, dan gathering kantor.",
  },
];

const BOOKING_STEPS = [
  {
    step: "01",
    title: "Pilih Villa & Cek Jadwal",
    description:
      "Jelajahi halaman Villa Puncak atau Kalender untuk menyesuaikan kapasitas, fasilitas, dan tanggal menginap yang tersedia.",
  },
  {
    step: "02",
    title: "Konfirmasi via WhatsApp",
    description:
      "Hubungi tim Mamang Aldi untuk mengunci tanggal, menanyakan detail lokasi, atau mengatur kebutuhan tambahan seperti extra bed.",
  },
  {
    step: "03",
    title: "Check-in Nyaman di Puncak",
    description:
      "Penjaga villa kami siap menyambut kedatangan rombongan di lokasi dan memastikan seluruh fasilitas siap digunakan.",
  },
];

export default async function AboutPage() {
  const [{ reviewsSummary }, villas] = await Promise.all([
    getHomeShowcaseData(),
    getAllVillaDetails(),
  ]);

  const totalBedrooms = villas.reduce((sum, v) => sum + v.specs.bedrooms, 0);
  const maxSingleCapacity = villas.reduce(
    (max, v) => Math.max(max, v.specs.maxGuests || v.specs.capacity),
    0
  );
  const waHref = `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Halo Mamang Aldi, saya ingin berkonsultasi mengenai sewa villa di Puncak."
  )}`;

  return (
    <main className="bg-background">
      {/* Hero Intro */}
      <section className="border-b border-border/70 bg-[#FAFAFA] py-14 sm:py-20">
        <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Tentang Mamang Aldi
            </p>
            <h1 className="mt-3 text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              Villa Pilihan di Puncak Bogor, Langsung dari Pengelola.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              Mamang Aldi menghadirkan koleksi villa private pool di kawasan
              Cisarua, Megamendung, dan sekitarnya dengan standar kebersihan
              terjaga, informasi fasilitas yang jujur, serta jadwal ketersediaan
              yang selalu diperbarui secara realtime.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/villa-puncak"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-xs font-semibold text-background transition-opacity hover:opacity-85"
              >
                Jelajahi Villa Puncak
                <ArrowRight className="size-3.5" />
              </Link>
              <Link
                href="/calendar"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-foreground/80 bg-white px-5 text-xs font-medium text-foreground transition-colors hover:bg-foreground hover:text-background"
              >
                Cek Kalender Ketersediaan
              </Link>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-5 text-xs font-medium text-foreground transition-colors hover:border-foreground/40"
              >
                <MessageCircle className="size-3.5" />
                Hubungi Admin
              </a>
            </div>
          </div>

          {/* Live Metrics */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:mt-12 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-xl border border-border bg-white p-4 sm:p-5">
              <p className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {villas.length}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Unit Villa Aktif di Puncak
              </p>
            </div>
            <div className="rounded-xl border border-border bg-white p-4 sm:p-5">
              <p className="flex items-center gap-1.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {reviewsSummary.averageRating.toFixed(1)}
                <Star className="size-4 fill-foreground text-foreground" />
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Rata-rata Rating Google Maps
              </p>
            </div>
            <div className="rounded-xl border border-border bg-white p-4 sm:p-5">
              <p className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {reviewsSummary.totalReviews}+
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Ulasan Tamu Terverifikasi
              </p>
            </div>
            <div className="rounded-xl border border-border bg-white p-4 sm:p-5">
              <p className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {totalBedrooms} KT
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Hingga {maxSingleCapacity} tamu per unit
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Standar Layanan */}
      <section className="py-14 sm:py-20">
        <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Standar Kami
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
              Kenapa liburan keluarga lebih tenang bersama Mamang Aldi
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {SERVICE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-border bg-white p-6"
                >
                  <div className="flex size-10 items-center justify-center rounded-full bg-[#F3F4F6] text-foreground">
                    <Icon className="size-4" />
                  </div>
                  <h3 className="mt-4 text-base font-medium text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cara Booking */}
      <section className="border-y border-border/70 bg-[#FAFAFA] py-14 sm:py-20">
        <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Proses Mudah
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
              Tiga langkah sederhana menuju liburan Anda
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {BOOKING_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-border bg-white p-6"
              >
                <span className="inline-flex rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-semibold text-foreground">
                  Langkah {item.step}
                </span>
                <h3 className="mt-4 text-base font-medium text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Koleksi Villa yang Dikelola */}
      <section className="py-14 sm:py-20">
        <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Koleksi Properti
              </p>
              <h2 className="mt-2 text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
                Unit yang kami kelola di kawasan Puncak
              </h2>
            </div>
            <Link
              href="/villa-puncak"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground underline-offset-4 hover:underline"
            >
              Lihat semua dengan filter
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {villas.map((villa) => (
              <Link
                key={villa.slug}
                href={`/villa/${villa.slug}`}
                className="group overflow-hidden rounded-2xl border border-border bg-white transition-all hover:border-foreground/30 hover:shadow-sm"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F3F4F6]">
                  <VillaImage
                    src={villa.coverImage}
                    alt={villa.name}
                    label={villa.name}
                    seed={villa.slug}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="transition-transform duration-500 group-hover:scale-105"
                  />
                  {villa.rating > 0 && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-sm">
                      <Star className="size-3 fill-foreground text-foreground" />
                      {villa.rating.toFixed(1)}
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-medium text-foreground group-hover:underline">
                      {villa.name}
                    </h3>
                    <span className="shrink-0 rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {villa.propertyTypeLabel}
                    </span>
                  </div>

                  <p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" />
                    <span className="truncate">{villa.location.city}</span>
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <BedDouble className="size-3.5" />
                      {villa.specs.bedrooms} KT
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" />
                      Maks {villa.specs.maxGuests || villa.specs.capacity} tamu
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="size-3.5" />
                      Private Pool
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
                        Mulai dari
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {villa.pricing.startingPriceLabel}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                      Detail
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <HomeCta />
    </main>
  );
}
