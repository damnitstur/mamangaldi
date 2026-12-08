'use client';

import { LogoSingle } from '@/components/Logo';

export default function AboutSection() {
  return (
    <section className="dark w-full bg-primary text-primary-foreground py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center px-0 lg:px-8">
        {/* Left Column: Story Content */}
        <div className="flex flex-col items-start max-w-xl">
          <span className="text-xs uppercase tracking-wider text-primary-foreground/45 font-medium mb-3">
            TENTANG Elhafz
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-normal leading-[1.18] tracking-tight">
            More than a place to stay
          </h2>
          <div className="mt-6 space-y-4 text-sm leading-relaxed">
            <p>
              Elhafz hadir untuk membuat waktu bersama terasa lebih berarti. Berada di kawasan Cisarua, Puncak Elhafz menawarkan ruang yang nyaman untuk berkumpul bersama keluarga, teman, maupun orang-orang terdekat.
            </p>
            <p>
              Dengan Suasana pegunaungan, ruang yang luas dan fasilitas yang dirancang untuk dinikmati bersama, setiap villa menjadi tempat untuk beristirahat sekaligus mencipatkan cerita baru.
            </p>
          </div>
        </div>

        {/* Right Column: Architectural Emblem Card */}
        <div className="flex justify-center lg:justify-end">
          <div className="w-full max-w-[380px] sm:max-w-[420px] aspect-square rounded-[32px] border border-foreground/15 flex items-center justify-center p-8 sm:p-12">
            <LogoSingle variant='elhafz' className="w-48 sm:w-60 h-auto" height={200} />
          </div>
        </div>
      </div>
    </section>
  );
}
