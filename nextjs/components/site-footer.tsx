import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  InstagramIcon,
  TiktokIcon,
  WhatsappBusinessIcon,
} from "@hugeicons/core-free-icons";
import { MapPin, Clock, MessageCircle } from "lucide-react";
import { LogoSingle } from "@/components/Logo";
import { SITE_NAV_LINKS } from "@/components/site-header";

const DEFAULT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "6281234567890";

const SOCIAL_LINKS = [
  { label: "TikTok", href: "https://www.tiktok.com", icon: TiktokIcon },
  { label: "Instagram", href: "https://www.instagram.com", icon: InstagramIcon },
  {
    label: "WhatsApp",
    href: `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}`,
    icon: WhatsappBusinessIcon,
  },
];

const CATEGORY_LINKS = [
  { label: "Villa", href: "/villa-puncak?type=villa" },
  { label: "Glamping", href: "/villa-puncak?type=glamping" },
  { label: "Home Stay", href: "/villa-puncak?type=home-stay" },
  { label: "Resort", href: "/villa-puncak?type=resort" },
];

export function SiteFooter() {
  const year = new Date().getFullYear();
  const waHref = `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Halo Mamang Aldi, saya ingin tanya ketersediaan villa di Puncak."
  )}`;

  return (
    <footer id="contact" className="bg-black text-white">
      <div className="mx-auto w-full max-w-[1140px] px-5 py-12 sm:px-10 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 md:col-span-5">
            <Link
              href="/"
              aria-label="Mamang Aldi"
              className="inline-flex items-center gap-2.5 text-white"
            >
              <LogoSingle height={28} variant="white" />
              <span className="flex flex-col leading-none">
                <span className="text-[9px] font-medium tracking-tight text-white/70">
                  Mamang
                </span>
                <span className="text-[15px] font-bold tracking-tight">
                  Aldi
                </span>
              </span>
            </Link>

            <p className="max-w-sm text-xs leading-relaxed text-white/70 sm:text-[13px]">
              Pilihan villa privat & penginapan nyaman di kawasan sejuk Puncak,
              Bogor. Cocok untuk liburan keluarga, gathering kantor, hingga acara
              spesial dengan booking langsung tanpa perantara.
            </p>

            <div className="flex items-center gap-3 pt-1">
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="inline-flex size-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <HugeiconsIcon
                    icon={social.icon}
                    size={18}
                    strokeWidth={1.6}
                  />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation Column */}
          <div className="space-y-3 md:col-span-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">
              Menu
            </h3>
            <ul className="space-y-2.5 text-xs text-white/80 sm:text-[13px]">
              {SITE_NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories Column */}
          <div className="space-y-3 md:col-span-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">
              Properti
            </h3>
            <ul className="space-y-2.5 text-xs text-white/80 sm:text-[13px]">
              {CATEGORY_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div className="space-y-3.5 md:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/50">
              Hubungi Kami
            </h3>
            <div className="space-y-2.5 text-xs text-white/75">
              <p className="flex items-start gap-2 leading-relaxed">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-white/55" />
                <span>
                  Cisarua & Megamendung, Kawasan Puncak, Kabupaten Bogor, Jawa
                  Barat
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="size-3.5 shrink-0 text-white/55" />
                <span>Respon cepat setiap hari · 08.00 – 22.00 WIB</span>
              </p>
            </div>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 text-xs font-semibold text-black transition-opacity hover:opacity-90"
            >
              <MessageCircle className="size-3.5" />
              Chat Admin WhatsApp
            </a>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-[11px] text-white/50 sm:flex-row">
          <p>© {year} Mamang Aldi. All rights reserved.</p>
          <p>Villa & Penginapan Pilihan Puncak, Bogor</p>
        </div>
      </div>
    </footer>
  );
}
