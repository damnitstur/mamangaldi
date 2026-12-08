'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LogocCafe } from '@/components/Logo';
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FaWhatsapp, FaTiktok, FaInstagram } from "react-icons/fa";


interface CafeMenuItem {
  id: string;
  name: string;
  price: string;
  category: string;
  tag?: string;
  image: string;
  description: string;
}

const cafeMenuItems: CafeMenuItem[] = [
  {
    id: 'teh-leci-ice',
    name: 'Teh Leci (Ice)',
    price: 'Rp 28.000',
    category: 'Tea & Refreshers',
    tag: 'Best Seller',
    image: '/images/villas/kopinusae/tehleci(ice).webp',
    description: 'Teh manis segar dipadu buah leci asli pilihan, sangat pas di udara sejuk Puncak.',
  },
  {
    id: 'kopisae-1l',
    name: 'Kopisae (1 Liter)',
    price: 'Rp 115.000',
    category: 'Signature 1 Liter',
    tag: 'Favorit 1L',
    image: '/images/villas/kopinusae/kopisae-1l.jpg',
    description: 'Kopi susu gula aren khas Kopi Nu Sae dengan paduan espresso dan susu segar mantap.',
  },
  {
    id: 'kopisaetrong-1l',
    name: 'Kopisaetrong (1 Liter)',
    price: 'Rp 130.000',
    category: 'Signature 1 Liter',
    tag: 'Extra Strong',
    image: '/images/villas/kopinusae/kopisaetrong-1l.jpg',
    description: 'Kopi susu gula aren dengan racikan espresso lebih pekat, creamy, dan bertenaga.',
  },
  {
    id: 'kopihitam-1l',
    name: 'Kopi Hitam (1 Liter)',
    price: 'Rp 85.000',
    category: 'Pure Black Coffee',
    tag: 'Fresh Brew',
    image: '/images/villas/kopinusae/kopihitam-1l.jpg',
    description: 'Kopi hitam murni tanpa ampas, aroma harum dan rasa bersih menyegarkan sepanjang hari.',
  },
];

export default function KopiNuSaeSection() {
  const mapsUrl = 'https://maps.app.goo.gl/HtFSJkrC7Qg9GELL9';
  const orderUrl =
    'https://gofood.co.id/jakarta/restaurant/kopi-nu-sae-puncak-ded9df3e-fa6e-42ae-8415-60d40cf5f6c4?as=gmaps';
  const igUrl = 'https://www.instagram.com/kopinusae.puncak.id/';
  const whatsappUrl = 'https://api.whatsapp.com/send?phone=6289679960888';
  const tikTokUrl = 'https://www.tiktok.com/@kopinusaepuncak_el';

  const socialLinks = [
    { name: 'Instagram', url: igUrl, icon: FaInstagram },
    { name: 'WhatsApp', url: whatsappUrl, icon: FaWhatsapp },
    { name: 'TikTok', url: tikTokUrl, icon: FaTiktok },
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % cafeMenuItems.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + cafeMenuItems.length) % cafeMenuItems.length);
  }, []);

  // Auto-slide every 4.5 seconds unless hovered
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      nextSlide();
    }, 4500);
    return () => clearInterval(timer);
  }, [isPaused, nextSlide]);

  const currentItem = cafeMenuItems[currentIndex];

  return (
    <section className="w-full py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Cafe Logo Card */}
        <div className="lg:col-span-4 aspect-[4/5] sm:aspect-square lg:aspect-[4/5] w-full rounded-3xl border border-foreground/15 bg-card/60 dark:bg-card/40 flex items-center justify-center p-8 sm:p-10 shadow-xs">
          <LogocCafe className="w-full max-w-[280px] sm:max-w-[340px] lg:max-w-[320px] h-auto text-foreground" />
        </div>

        {/* Center Content */}
        <div className="lg:col-span-4 flex flex-col items-start px-0 lg:px-2">
          <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-3">
            KOPI NU SAE × ELHAFZ
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[40px] font-normal leading-[1.18] text-foreground tracking-tight">
            Good coffee.
            <br />
            Better view.
          </h2>
          <p className="mt-5 text-sm sm:text-base leading-relaxed text-foreground/80">
            Tidak semua momen harus dimulai dari villa. Singgah di Kopi Nu Sae Puncak, nikmati secangkir kopi, udara sejuk, dan pemandangan yang membuat waktu berjalan sedikit lebih lambat. Karena pengalaman di Puncak tidak berhenti ketika kamu keluar dari villa.
          </p>
          <div className="mt-7 flex flex-col gap-3 items-start">
            <div className='flex items-center gap-3'>
              <Button
                asChild
                variant="link"
                className="border-foreground/30 text-foreground hover:bg-muted rounded-lg px-5 py-2.5 h-10 text-sm font-medium"
              >
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                  Visit Kopi Nu Sae
                </a>
              </Button>
              <div className="flex space-x-3">
                {socialLinks.map((social) => {
                  const Icon = social.icon;
                  return (
                    <Button
                      key={social.name}
                      asChild
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title={social.name}
                    >
                      <a href={social.url} target="_blank" rel="noopener noreferrer" aria-label={social.name}>
                        <Icon className="h-4 w-4" />
                      </a>
                    </Button>
                  );
                })}
              </div>
            </div>
            <Button
              asChild
              className="rounded-lg px-5 py-2.5 h-10 text-sm font-medium"
            >
              <a href={orderUrl} target="_blank" rel="noopener noreferrer">
                <ShoppingBag className="w-4 h-4 mr-2" />
                Order via GoFood
              </a>
            </Button>

          </div>
        </div>

        <div
          className="lg:col-span-4 relative aspect-[4/5] sm:aspect-square lg:aspect-[4/5] w-full rounded-3xl overflow-hidden bg-muted shadow-md group select-none"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Images with crossfade */}
          {cafeMenuItems.map((item, idx) => {
            const isActive = idx === currentIndex;
            return (
              <div
                key={item.id}
                className={cn(
                  'absolute inset-0 transition-opacity duration-700 ease-in-out',
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                )}
              >
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                  priority={idx === 0}
                />
              </div>
            );
          })}

          {/* Top Badges */}
          <div className="absolute top-4 inset-x-4 z-20 flex items-center justify-between pointer-events-none">
            {currentItem.tag ? (
              <Badge variant='hideung'>
                {currentItem.tag}
              </Badge>
            ) : (
              <div />
            )}
            <span className="text-[11px] font-mono tracking-wider px-2.5 py-1 rounded-full bg-black/60 text-white/90 backdrop-blur-md border !border-white/10 shadow-xs">
              {String(currentIndex + 1).padStart(2, '0')} / {String(cafeMenuItems.length).padStart(2, '0')}
            </span>
          </div>

          {/* Navigation Arrows */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              prevSlide();
            }}
            aria-label="Menu sebelumnya"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/15 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-md transition-all border border-white/10 opacity-70 group-hover:opacity-100"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              nextSlide();
            }}
            aria-label="Menu berikutnya"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/15 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-md transition-all border border-white/10 opacity-70 group-hover:opacity-100"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Bottom Info Overlay */}
          <div className="absolute inset-x-0 bottom-0 z-20 p-5 sm:p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent text-white flex flex-col justify-end">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-serif text-lg sm:text-xl font-normal leading-tight drop-shadow-xs">
                {currentItem.name}
              </h3>
              <span className="font-semibold text-green-700 bg-white px-2 py-1 text-sm sm:text-base shrink-0">
                {currentItem.price}
              </span>
            </div>
            <p className="text-xs text-white/80 mt-1 line-clamp-1">
              {currentItem.description}
            </p>

            {/* Indicator Dots */}
            <div className="mt-3 flex items-center justify-center gap-1.5">
              {cafeMenuItems.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={cn(
                    'h-1 rounded-full transition-all duration-300',
                    idx === currentIndex
                      ? 'w-6 bg-green-500'
                      : 'w-1.5 bg-white/40 hover:bg-white/70'
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
