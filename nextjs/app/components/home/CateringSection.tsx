'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';

export default function CateringSection() {
  const waCateringUrl = `https://wa.me/6285924104493?text=${encodeURIComponent(
    'Halo Admin Mamang Aldi, saya ingin konsultasi dan tanya paket Catering untuk rombongan.'
  )}`;

  return (
    <section className="relative w-full overflow-hidden py-20 sm:py-28 lg:py-32 px-4 sm:px-6 lg:px-8 text-white">
      {/* Background Image & Scrim Overlay */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/catering-spread.jpg"
          alt="Layanan Catering Prasmanan Mamang Aldi Puncak"
          fill
          sizes="100vw"
          className="object-cover object-[center_65%]"
        />
        <div className="absolute inset-0 bg-black/55 sm:bg-transparent sm:bg-gradient-to-r sm:from-black/85 sm:via-black/65 sm:to-black/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/55 sm:hidden" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-0 lg:px-8">
        <div className="max-w-2xl flex flex-col items-start">
          <span className="text-xs uppercase tracking-wider text-white/70 font-medium mb-3">
            CATERING
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-normal leading-[1.18] tracking-tight text-white">
            Stay. We&apos;ll take
            <br />
            care of the food
          </h2>
          <p className="mt-5 text-sm leading-relaxed text-white/85 max-w-xl">
            Tidak ingin repot menyiapkan makanan untuk rombongan? Catering Elhafz, dari persiapan hingga penyajian, biarkan kami membantu mengurus bagian yang satu ini.
          </p>
          <div className="mt-7">
            <Button
              asChild
              variant="outline"
              className="border-white/40 text-white hover:bg-white/15 hover:text-white bg-black/20 backdrop-blur-xs rounded-lg px-5 py-2.5 h-10 text-sm font-medium"
            >
              <a href={waCateringUrl} target="_blank" rel="noopener noreferrer">
                Explore Catering
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
