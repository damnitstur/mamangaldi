
'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ArrowDown, MessageCircle } from 'lucide-react';
import Header from '@/app/components/Header';
import { Button } from '@/components/ui/button';
import { useBookingForm } from '@/app/components/forms/useBookingForm';
import { Villa } from '@/app/types/villa';

interface HeroSectionProps {
  popularVillas?: Villa[];
  heroContent?: any;
}

export default function HeroSection({ heroContent }: HeroSectionProps) {
  const tHero = useTranslations('homepage.hero');
  const { openBookingForm } = useBookingForm();

  // Fallback to raw translations from JSON if prop not provided
  const hero = heroContent || {
    brandName: tHero('brandName'),
    headline: tHero('headline'),
    description: tHero('description'),
    backgroundImage: tHero('backgroundImage'),
    buttons: tHero.raw('buttons') || {},
    stats: tHero.raw('stats') || [],
  };

  const scrollToSection = (id: string) => {
    const cleanId = id.replace('#', '');
    const element = document.getElementById(cleanId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const statsList = Array.isArray(hero.stats) && hero.stats.length > 0
    ? hero.stats
    : [
      { value: '6 Unit', label: 'Properti Villa' },
      { value: '12 - 40', label: 'Kapasitas Tamu' },
      { value: 'Mulai 850rb', label: 'Tarif Weekday' },
    ];

  const handleReservationClick = () => {
    openBookingForm('general');
  };

  return (
    <section className="relative w-full max-w-[1440px] mx-auto p-3 sm:p-5 lg:p-6">
      <div className="relative flex justify-between w-full rounded-2xl sm:rounded-3xl lg:rounded-t-2xl lg:rounded-br-2xl overflow-hidden h-[calc(100svh-1.5rem)] min-h-[640px] max-h-[860px] sm:min-h-[85dvh] lg:min-h-[90dvh] lg:h-auto lg:max-h-[900px] flex flex-col bg-background">
        <div className="absolute inset-0 z-0">
          <Image
            src={hero.backgroundImage || '/images/hero-new-design.webp'}
            alt={hero.brandName || 'Mamang Aldi'}
            fill
            priority
            sizes="(max-width: 1440px) 100vw, 1440px"
            className="object-cover object-[center_55%]"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 from-5% via-black/10 via-40% to-black/25 to-90%" />
        <Header embedded className="relative z-20" />
        <div className="relative z-10 px-5 sm:px-10 lg:px-14 pt-4 sm:pt-12 lg:pt-16 pb-24 sm:pb-20 lg:pb-32 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white leading-[1.15]">
            {hero.headline || 'Mamang Aldi'}
          </h1>
          <p className="mt-3 sm:mt-4 text-sm text-muted leading-relaxed max-w-xs sm:max-w-lg font-normal">
            {hero.description || 'Tempat untuk berhenti sejenak, berkumpul, dan menikmati Puncak dengan cara yg lebih santai'}
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-6 sm:mt-7">
            <Button
              variant="outline"
              size='sm'
              asChild
            >
              <a href={hero.buttons?.villas?.href || '#villa-showcase'}>
                <span>{hero.buttons?.villas?.text || 'Lihat villa'}</span>
                <ArrowDown />
              </a>
            </Button>
            <Button
              onClick={handleReservationClick}
              variant="glass"
              size='sm'
            >
              <MessageCircle />
              <span>{hero.buttons?.whatsapp?.text || 'Reservasi'}</span>
            </Button>
          </div>
        </div>
        <div className="flex w-full justify-end items-end text-xs uppercase px-8 py-8 text-white/25 relative">Mamang Aldi</div>
        <div className="absolute bottom-0 left-0 bg-background z-20 text-primary-foreground flex flex-col gap-4 sm:gap-5 lg:gap-10 xl:gap-14 pt-5 pb-6 px-6 sm:pt-6 sm:pb-6 sm:px-8 lg:pt-7 lg:pb-6 lg:pl-8 lg:pr-12 rounded-tr-[28px] sm:rounded-tr-3xl lg:rounded-tr-2xl lg:flex-row lg:items-center w-[52%] sm:w-[48%] lg:w-auto">
          {/* Top-Left Inverted Fillet */}
          <svg
            className="absolute -top-6 sm:-top-7 lg:-top-4 left-0 size-6 sm:size-7 lg:size-4 fill-background pointer-events-none"
            viewBox="0 0 1 1"
            aria-hidden="true"
          >
            <path d="M 0 0 A 1 1 0 0 0 1 1 H 0 Z" />
          </svg>

          {/* Bottom-Right Inverted Fillet */}
          <svg
            className="absolute bottom-0 -right-6 sm:-right-7 lg:-right-4 size-6 sm:size-7 lg:size-4 fill-background pointer-events-none"
            viewBox="0 0 1 1"
            aria-hidden="true"
          >
            <path d="M 0 0 A 1 1 0 0 0 1 1 H 0 Z" />
          </svg>

          {statsList.map((st: any, idx: number) => (
            <div key={idx} className="flex flex-col">
              <span className="text-xl sm:text-2xl lg:text-xl font-bold tracking-tight text-primary">
                {st.value}
              </span>
              <span className="text-xs text-foreground/80 mt-0.5">
                {st.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
