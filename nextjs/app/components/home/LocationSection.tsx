'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';

export default function LocationSection() {
  const mapsUrl = 'https://maps.google.com/?q=Villa+Elhafz+Puncak';

  return (
    <section className="relative w-full overflow-hidden py-20 sm:py-28 lg:py-32 px-4 sm:px-6 lg:px-8 text-white">
      {/* Background Image & Scrim Overlay */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/forlocation.webp"
          alt="Pemandangan Alam dan Pegunungan Mamang Aldi Puncak"
          fill
          sizes="100vw"
          className="object-cover object-[center_35%]"
        />
        <div className="absolute inset-0 bg-black/50 sm:bg-transparent sm:bg-gradient-to-r sm:from-black/85 sm:via-black/60 sm:to-black/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/50 sm:hidden" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-0 lg:px-8">
        <div className="max-w-2xl flex flex-col items-start">
          <span className="text-xs uppercase tracking-wider text-white/70 font-medium mb-3">
            LOCATION
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-normal leading-[1.18] text-white tracking-tight">
            Closer to nature.
            <br />
            Farther from routine.
          </h2>
          <p className="mt-5 text-sm sm:text-base leading-relaxed text-white/85 max-w-xl">
            Berada di Jogjogan, Cisarua, Elhafz dikelilingi udara sejuk dan lanskap pegunungan khas Puncak. Cukup dekat dengan berbagai destinasi wisata, namun cukup jauh untuk memberi kamu ruang untuk benar-benar beristirahat.
          </p>
          <div className="mt-7">
            <Button
              asChild
              variant="outline"
              className="border-white/40 text-white hover:bg-white/15 hover:text-white bg-black/20 backdrop-blur-xs rounded-lg px-5 py-2.5 h-10 text-sm font-medium"
            >
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                View on Maps
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
