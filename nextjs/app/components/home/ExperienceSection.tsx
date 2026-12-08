'use client';

import Image from 'next/image';
import { Waves, Users, Gamepad2, Bed } from 'lucide-react';

const experiences = [
  {
    icon: Waves,
    title: 'swim',
    description: 'Private pool untuk menikmati waktu tanpa terburu - buru.',
  },
  {
    icon: Users,
    title: 'Gather',
    description: 'Ruang bersama untuk makan, ngobrol dan berkumpul',
  },
  {
    icon: Gamepad2,
    title: 'Play',
    description: 'Karaoke, biliard, dan aktifitas untuk mengisi waktu',
  },
  {
    icon: Bed,
    title: 'Rest',
    description: 'Kamar yang nyaman setelah hari yang panjang',
  },
];

export default function ExperienceSection() {
  return (
    <section className="w-full py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* 1. Left: Landscape Photo */}
        <div className="lg:col-span-5 relative aspect-square sm:aspect-[4/3] lg:aspect-square w-full rounded-3xl overflow-hidden bg-muted shadow-xs">
          <Image
            src="/images/hero-new-design.webp"
            alt="The Experience at Mamang Aldi"
            fill
            sizes="(max-width: 1024px) 100vw, 40vw"
            className="object-cover"
          />
        </div>

        {/* 2. Center: Story Content */}
        <div className="lg:col-span-4 flex flex-col items-start">
          <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-3">
            THE EXPERIENCE
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[40px] font-normal leading-[1.18] text-foreground tracking-tight">
            Stay in. Go out.
            <br />
            Make it yours
          </h2>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            Pagi dimulai dengan udara pegunungan, Siang dihabiskan di kolam, Sore berubah menjadi waktu untuk berbincang. dan malam menjadi cerita yang mungkin akan terus dibicarakan setelah pulang. Di Elhafz kamu bebas menikmati waktu dengan caramu sendiri.
          </p>
        </div>

        {/* 3. Right: 4 Features */}
        <div className="lg:col-span-3 flex flex-col gap-6 sm:gap-7">
          {experiences.map((exp) => {
            const Icon = exp.icon;
            return (
              <div key={exp.title} className="flex items-start gap-4">
                <div className="shrink-0 mt-0.5 text-foreground">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm sm:text-base font-medium text-foreground">
                    {exp.title}
                  </span>
                  <span className="text-xs sm:text-sm text-muted-foreground mt-0.5 leading-normal">
                    {exp.description}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
