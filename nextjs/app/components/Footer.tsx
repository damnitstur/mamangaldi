'use client';

import Link from 'next/link';
import { MapPin, Phone, Mail, Clock, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/Logo';
import { useTranslations } from 'next-intl';
import { FaFacebookF, FaWhatsapp, FaTiktok, FaInstagram } from 'react-icons/fa';

export default function Footer() {
  const t = useTranslations('footer');
  const tHeader = useTranslations('header');
  const tHomepage = useTranslations('homepage');

  const aboutUs = tHomepage.raw('aboutUs');
  const contact = aboutUs?.contact || {};
  const office = contact.office || {};
  const workingHours = contact.workingHours || {};
  const socialMediaList = contact.socialMedia || [];
  const whatsappUrl = contact.bookingAdmins?.[0]?.whatsappUrl || 'https://wa.me/6285924104493';

  return (
    <footer className="border-t border-border bg-background text-foreground">
      {/* 2. Main Footer Grid */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Column 1: Brand & Profile (lg:col-span-5) */}
          <div className="lg:col-span-5 space-y-4">
            <Link href="/" className="inline-block transition-opacity hover:opacity-90">
              <Logo className="h-8 w-auto text-foreground" height={32} />
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-md">
              {aboutUs?.description ||
                'Penginapan villa nyaman dan terpercaya di kawasan Puncak Resort dengan konsep estetik, fasilitas lengkap, dan pelayanan terbaik untuk liburan Anda.'}
            </p>

            {/* Address Chip */}
            <div className="pt-1">
              <a
                href={office.gmaps || 'https://maps.app.goo.gl/MTHwEDHoXa95G8J56'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors group"
                title="Buka lokasi di Google Maps"
              >
                <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                <span className="group-hover:underline leading-relaxed">
                  {office.address || 'Jogjogan, Kec. Cisarua, Kabupaten Bogor, Jawa Barat 16750, Indonesia'}
                </span>
              </a>
            </div>

            {/* Social Media Pill Buttons */}
            <div className="flex items-center gap-2 pt-2">
              {socialMediaList.map((social: any) => {
                let IconComponent = null;
                if (social.platform === 'instagram') IconComponent = FaInstagram;
                if (social.platform === 'facebook') IconComponent = FaFacebookF;
                if (social.platform === 'whatsapp') IconComponent = FaWhatsapp;
                if (social.platform === 'tiktok') IconComponent = FaTiktok;
                if (!IconComponent) return null;

                return (
                  <a
                    key={social.platform}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={social.handle || social.platform}
                    className="h-8 w-8 rounded-full border border-border bg-muted/40 hover:bg-primary hover:text-primary-foreground hover:border-primary flex items-center justify-center text-muted-foreground transition-colors"
                  >
                    <IconComponent className="h-3.5 w-3.5" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Column 2: Navigasi Cepat (lg:col-span-2) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold tracking-wider uppercase text-foreground">
              {t('quickLinks') || 'Navigasi'}
            </h4>
            <nav className="flex flex-col space-y-2 text-sm text-muted-foreground">
              <Link href="/" className="hover:text-foreground transition-colors">
                {tHeader('home') || 'Beranda'}
              </Link>
              <Link href="/villas" className="hover:text-foreground transition-colors">
                {tHeader('villas') || 'Semua Villa'}
              </Link>
              <Link href="/calendar" className="hover:text-foreground transition-colors">
                {tHeader('calendar') || 'Kalender Ketersediaan'}
              </Link>
              <Link href="/gallery" className="hover:text-foreground transition-colors">
                {tHeader('gallery') || 'Galeri Foto'}
              </Link>
              <Link href="/terms" className="hover:text-foreground transition-colors">
                {t('termsConditions') || 'Panduan Booking'}
              </Link>
            </nav>
          </div>

          {/* Column 3: Fasilitas & Keunggulan (lg:col-span-2) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold tracking-wider uppercase text-foreground">
              Fasilitas Villa
            </h4>
            <ul className="flex flex-col space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Private Pool</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Family Gathering</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Dapur & Alat BBQ</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>WiFi & Smart TV</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>View Gunung Asri</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Info & Jam Kerja (lg:col-span-3) */}
          <div className="lg:col-span-3 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold tracking-wider uppercase text-foreground">
                {t('contactInfo') || 'Kontak & Bantuan'}
              </h4>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Online
              </span>
            </div>

            <div className="space-y-2.5 text-sm">
              <div>
                <a
                  href={`tel:${office.phone || '+6285924104493'}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Phone className="h-4 w-4 text-primary shrink-0" />
                  <span>{office.phone || '+6285924104493'}</span>
                </a>
              </div>

              <div>
                <a
                  href={`mailto:${office.email || 'info@mamangaldi.com'}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Mail className="h-4 w-4 text-primary shrink-0" />
                  <span>{office.email || 'info@mamangaldi.com'}</span>
                </a>
              </div>

              <div className="flex items-start gap-2 text-xs text-muted-foreground pt-1 border-t border-border/40">
                <Clock className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p>{workingHours.weekdays || 'Senin - Jumat: 08:00 - 22:00 WIB'}</p>
                  <p>{workingHours.weekend || 'Sabtu - Minggu: 07:00 - 23:00 WIB'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom Legal & Copyright Bar */}
      <div className="border-t border-border/60">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl py-6">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-muted-foreground text-center sm:text-left">
            <div>
              © 2026 {aboutUs?.brandName || 'Mamang Aldi'}. {t('copyright') || 'Hak cipta dilindungi undang-undang.'}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
              <Link href="/terms" className="hover:text-foreground transition-colors">
                {t('termsConditions') || 'Syarat & Ketentuan'}
              </Link>
              <Link href="/privacy" className="hover:text-foreground transition-colors">
                {t('privacyPolicy') || 'Kebijakan Privasi'}
              </Link>
              <Link href="/sitemap" className="hover:text-foreground transition-colors">
                {t('sitemap') || 'Sitemap'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}