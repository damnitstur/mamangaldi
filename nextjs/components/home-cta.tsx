import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";

const DEFAULT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6281234567890";

export function HomeCta() {
  const waHref = `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Halo Mamang Aldi, saya butuh rekomendasi villa di Puncak untuk rombongan."
  )}`;

  return (
    <section className="bg-background py-14 sm:py-20">
      <div className="mx-auto w-full max-w-[1140px] px-5 sm:px-10">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-[#FAFAFA] px-6 py-8 sm:px-10 sm:py-10 md:flex-row md:items-center">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              Konsultasi Gratis
            </p>
            <h2 className="mt-2 text-xl font-medium tracking-tight text-foreground sm:text-2xl">
              Bingung memilih villa yang pas untuk kapasitas & budget rombongan?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
              Ceritakan jumlah tamu, tanggal rencana menginap, dan fasilitas yang
              diinginkan — tim Mamang Aldi siap rekomendasikan unit terbaik.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/villa-puncak"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-foreground/85 bg-white px-5 text-xs font-medium text-foreground transition-colors hover:bg-foreground hover:text-background"
            >
              Lihat Villa Puncak
              <ArrowRight className="size-3.5" />
            </Link>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-xs font-semibold text-background transition-opacity hover:opacity-85"
            >
              <MessageCircle className="size-3.5" />
              Chat WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
