'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Star, Quote, ExternalLink } from 'lucide-react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import reviewsData from '@/app/data/reviews.json';

interface ReviewItem {
  title: string;
  url: string;
  stars: number;
  name: string;
  reviewUrl: string;
  text: string | null;
}

const VILLA_MAP: Record<string, { name: string; slug: string; area: string }> = {
  'villa elhafz': { name: 'Mamang Aldi 1', slug: 'elhafz-1', area: 'Puncak Cisarua' },
  'villa elhafz 1': { name: 'Mamang Aldi 1', slug: 'elhafz-1', area: 'Puncak Cisarua' },
  'villa elhafz2': { name: 'Mamang Aldi 2', slug: 'elhafz-2', area: 'Curug Cilember' },
  'villa elhafz 2': { name: 'Mamang Aldi 2', slug: 'elhafz-2', area: 'Curug Cilember' },
  'villaelhafz3': { name: 'Mamang Aldi 3 Safari', slug: 'elhafz-3-safari', area: 'Dekat Taman Safari' },
  'villa elhafz 3': { name: 'Mamang Aldi 3 Safari', slug: 'elhafz-3-safari', area: 'Dekat Taman Safari' },
  'villa maleo': { name: 'Villa Maleo', slug: 'villa-maleo', area: 'Pegunungan Puncak' },
};

function getVillaInfo(title: string) {
  const key = (title || '').trim().toLowerCase();
  return VILLA_MAP[key] ?? { name: title || 'Mamang Aldi', slug: 'elhafz-1', area: 'Puncak' };
}

export default function ReviewsSection() {
  const t = useTranslations('reviews');

  const reviews = useMemo(() => {
    const raw = (reviewsData as ReviewItem[]).filter(
      (r) => r.text && r.text.trim().length > 0
    );

    const order = ['villa elhafz', 'villa elhafz2', 'villaelhafz3', 'villa maleo'];
    const groups: Record<string, ReviewItem[]> = {
      'villa elhafz': [],
      'villa elhafz2': [],
      'villaelhafz3': [],
      'villa maleo': [],
    };
    const others: ReviewItem[] = [];

    raw.forEach((r) => {
      const key = (r.title || '').trim().toLowerCase();
      if (key in groups) groups[key].push(r);
      else others.push(r);
    });

    const maxCount = Math.max(...Object.values(groups).map((g) => g.length), 0);
    const interleaved: ReviewItem[] = [];
    for (let i = 0; i < maxCount; i++) {
      for (const k of order) {
        if (i < groups[k].length) interleaved.push(groups[k][i]);
      }
    }

    return [...interleaved, ...others];
  }, []);

  if (!reviews.length) return null;

  return (
    <section className="w-full py-12 md:py-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
        <span className="text-xs uppercase tracking-wider font-medium mb-3">
          Ulasan Tamu
        </span>
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-normal leading-[1.18] tracking-tight">
          {t('title') || 'Apa Kata Mereka?'}
        </h2>
      </div>

      {/* Slider — 3 card per halaman */}
      <Carousel
        opts={{ align: 'start', loop: true }}
        className="w-full"
      >
        <CarouselContent className="py-2 px-2">
          {reviews.map((review, idx) => {
            const villa = getVillaInfo(review.title);
            return (
              <CarouselItem key={idx} className="pl-4 basis-full sm:basis-1/2 lg:basis-1/3">
                <ReviewCard review={review} villa={villa} />
              </CarouselItem>
            );
          })}
        </CarouselContent>

        <div className="flex items-center justify-center gap-3 mt-8">
          <CarouselPrevious className="static translate-y-0 h-9 w-9 rounded-full border-border hover:border-primary hover:bg-primary hover:text-primary-foreground transition-all" />
          <CarouselNext className="static translate-y-0 h-9 w-9 rounded-full border-border hover:border-primary hover:bg-primary hover:text-primary-foreground transition-all" />
        </div>
      </Carousel>
    </section>
  );
}

/* ── Review Card ── */
interface ReviewCardProps {
  review: ReviewItem;
  villa: { name: string; slug: string; area: string };
}

function ReviewCard({ review, villa }: ReviewCardProps) {
  const shortText = review.text
    ? review.text.length > 160
      ? review.text.substring(0, 160) + '…'
      : review.text
    : '';

  return (
    <Card size='sm' className='h-[220px]'>
      {/* Top: stars + quote */}
      <CardHeader className="flex items-center justify-between mb-4">
        <div className="flex gap-0.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`w-3.5 h-3.5 ${i < (review.stars || 5)
                ? 'fill-amber-400 text-amber-400'
                : 'fill-muted text-muted'
                }`}
            />
          ))}
        </div>
        <Quote className="w-5 h-5 text-primary/20" />
      </CardHeader>

      {/* Review text */}
      <CardContent className="flex-1 text-xs text-foreground/80 leading-relaxed italic">
        &ldquo;{shortText}&rdquo;
      </CardContent>

      {/* Footer: nama + villa */}
      <CardFooter className='justify-between'>
        <div>
          <p className="font-semibold text-sm text-foreground">{review.name}</p>
          <Link
            href={`/villa/${villa.slug}`}
            className="text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            {villa.name}
          </Link>
        </div>
        {review.reviewUrl && (
          <a
            href={review.reviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground hover:text-primary inline-flex items-center gap-1 transition-colors shrink-0"
          >
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </CardFooter>
    </Card>
  );
}
