'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const galleryMoments = [
  {
    src: '/images/villas/elhafz-hills-safari/gallery-01.webp',
    alt: 'Bathtub Estetik dengan Panorama Bukit Elhafz Hills Safari',
    title: 'Sensasi Bathtub Panorama',
    subtitle: 'Relaksasi berendam air hangat dengan view perbukitan hijau yang asri',
  },
  {
    src: '/images/villas/elhafz-1/gallery-01.webp',
    alt: 'Private Pool Mamang Aldi 1 Malam Hari',
    title: 'Private Pool Eksklusif',
    subtitle: 'Kolam renang pribadi dengan pencahayaan malam mewah untuk momen keluarga',
  },
  {
    src: '/images/villas/elhafz-1/gallery-02.webp',
    alt: 'Kamar Tidur Utama Mamang Aldi',
    title: 'Kamar Tidur Nyaman',
    subtitle: 'Ruang istirahat bersih dan nyaman dengan kasur empuk berstandar premium',
  },
  {
    src: '/images/villas/elhafz-3-safari/gallery-04.webp',
    alt: 'Ruang Santai Keluarga dan Karaoke Mamang Aldi',
    title: 'Ruang Santai & Karaoke',
    subtitle: 'Area berkumpul hangat bersama keluarga dilengkapi smart TV dan sound system',
  },
  {
    src: '/images/villas/elhafz-hills-safari/gallery-10.webp',
    alt: 'Kitchen Bar Modern Mamang Aldi Hills Safari',
    title: 'Kitchen Bar & Dapur Mewah',
    subtitle: 'Dapur modern dan minibar estetik untuk menyiapkan santapan istimewa',
  },
  {
    src: '/images/villas/elhafz-1/gallery-05.webp',
    alt: 'Pemandangan Gunung dari Rooftop Mamang Aldi',
    title: 'Panorama Gunung Megah',
    subtitle: 'Pemandangan megah Gunung Gede Pangrango langsung dari rooftop villa',
  },
];

export default function GallerySection() {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section className="w-full bg-secondary py-16 sm:py-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs tracking-wider text-muted-foreground font-medium mb-2 block">
              GALLERY
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-normal leading-[1.18] text-foreground tracking-tight">
              Moments at Elhafz
            </h2>
          </div>
<div>
          <Button
            asChild
            variant="link"
          >
            <Link href="/gallery">
              <span>View Gallery</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </Button>
</div>     
   </div>
        <div className="flex gap-2 sm:gap-3 lg:gap-4 w-full h-[360px] sm:h-[460px] lg:h-[520px]">
          {galleryMoments.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={idx}
                onClick={() => setActiveIndex(idx)}
                aria-label={`Pilih foto ${idx + 1}: ${item.title}`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveIndex(idx);
                  }
                }}
                className={cn(
                  'relative h-full rounded-xl overflow-hidden cursor-pointer select-none transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-foreground',
                  isActive
                    ? 'flex-[6] sm:flex-[4] lg:flex-[4.5] shadow-md opacity-100 ring-2 ring-foreground/15'
                    : 'flex-1 min-w-[1rem] opacity-45 hover:opacity-95 hover:brightness-105'
                )}
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 768px) 80vw, 60vw"
                  className="object-cover transition-transform duration-700"
                  priority={idx < 2}
                />
                {isActive && (
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 bg-gradient-to-t from-black/85 via-black/40 to-transparent text-white flex flex-col justify-end transition-opacity duration-300">
                    <p className="font-serif text-base sm:text-xl font-normal leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs sm:text-sm text-white/80 mt-1 line-clamp-1">
                      {item.subtitle}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-6 flex  items-center justify-center gap-2">
          {galleryMoments.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Pilih foto ${idx + 1}: ${item.title}`}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300',
                  isActive
                    ? 'w-8 bg-foreground'
                    : 'w-2 bg-foreground/25 hover:bg-foreground/50'
                )}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
