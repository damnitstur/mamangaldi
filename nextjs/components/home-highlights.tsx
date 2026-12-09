import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  ShieldCheck,
  Sparkles,
  Waves,
} from "lucide-react";

const VALUE_PROPS = [
  {
    icon: Waves,
    title: "Private Pool & Fasilitas Lengkap",
    description:
      "Seluruh unit dilengkapi kolam renang pribadi, dapur siap pakai, Wi-Fi, karaoke, dan area kumpul keluarga.",
  },
  {
    icon: ShieldCheck,
    title: "Booking Langsung & Transparan",
    description:
      "Tanpa biaya layanan tambahan aplikasi — tarif weekday, Jumat, dan weekend jelas sejak awal.",
  },
  {
    icon: CalendarCheck2,
    title: "Jadwal Ketersediaan Realtime",
    description:
      "Kalender terhubung langsung dengan Google Calendar pengelola sehingga status tanggal selalu up to date.",
  },
  {
    icon: Sparkles,
    title: "Dukung Dekorasi & Catering",
    description:
      "Siap membantu kebutuhan acara ulang tahun, gathering kantor, extra bed, hingga paket catering.",
  },
];

const BOOKING_STEPS = [
  {
    step: "01",
    title: "Pilih Villa & Tanggal",
    description:
      "Jelajahi katalog Villa Puncak atau cek tanggal kosong langsung di halaman kalender.",
  },
  {
    step: "02",
    title: "Konfirmasi via WhatsApp",
    description:
      "Hubungi admin untuk konfirmasi total tarif, request extra bed, atau dekorasi acara.",
  },
  {
    step: "03",
    title: "Check-in & Liburan",
    description:
      "Setelah DP terkonfirmasi, jadwal otomatis terkunci dan villa siap menyambut rombongan Anda.",
  },
];

export function HomeHighlights() {
  return (
    <section className="bg-background py-14 sm:py-20">
      <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
        {/* Heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Kenapa Mamang Aldi
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
              Liburan ke Puncak lebih tenang, langsung dengan pengelola
            </h2>
          </div>

          <Link
            href="/about"
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.04em] text-foreground underline-offset-4 hover:underline"
          >
            Tentang kami
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {/* 4 Value Props */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUE_PROPS.map((item) => {
            const IconComp = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-border bg-white p-5 transition-colors hover:border-foreground/25"
              >
                <div className="inline-flex size-10 items-center justify-center rounded-lg bg-[#F3F4F6] text-foreground">
                  <IconComp className="size-5 stroke-[1.6]" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* 3-Step Booking Strip */}
        <div className="mt-12 rounded-2xl border border-border bg-[#FAFAFA] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Cara Booking
              </p>
              <h3 className="mt-1 text-lg font-medium text-foreground">
                3 langkah singkat mengamankan jadwal menginap
              </h3>
            </div>
            <Link
              href="/calendar"
              className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full border border-foreground/85 bg-white px-4 text-xs font-medium text-foreground transition-colors hover:bg-foreground hover:text-background"
            >
              Cek Kalender Ketersediaan
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            {BOOKING_STEPS.map((item) => (
              <div key={item.step} className="flex items-start gap-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background">
                  {item.step}
                </span>
                <div>
                  <h4 className="text-sm font-semibold text-foreground">
                    {item.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
