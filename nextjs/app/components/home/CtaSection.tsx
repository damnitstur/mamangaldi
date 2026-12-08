'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function CtaSection() {
  return (
    <section className="dark w-full bg-background py-20 sm:py-28 px-4 sm:px-6 lg:px-8 text-white text-center">
      <div className="max-w-2xl mx-auto flex flex-col items-center">
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-[46px] font-normal leading-[1.18] tracking-tight text-white">
          Your next weekend
          <br />
          starts here.
        </h2>
        <p className="mt-4 text-sm sm:text-base text-white/80 font-normal">
          Bawa orang-orang yang kamu sayang. Kami siapkan tempatnya.
        </p>
        <div className="mt-8">
          <Button
            asChild
            variant="outline"
            className="border-white/40 text-white hover:bg-white/10 hover:text-white bg-transparent rounded-lg px-6 py-2.5 h-11 text-sm font-medium"
          >
            <Link href="/calendar">
              Check Availability
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
