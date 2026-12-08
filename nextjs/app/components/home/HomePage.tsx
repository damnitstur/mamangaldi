'use client';

import { useState, useEffect, useMemo } from 'react';
import { Villa } from '@/app/types/villa';
import { fetchVillas } from '@/app/lib/api';
import { isElhafzVilla, sortVillasElhafzFirst } from '@/app/lib/villa-sort';
import HeroSection from './HeroSection';
import VillaShowcaseSection from './VillaShowcaseSection';
import AboutSection from './AboutSection';
import ExperienceSection from './ExperienceSection';
import GallerySection from './GallerySection';
import CateringSection from './CateringSection';
import KopiNuSaeSection from './KopiNuSaeSection';
import LocationSection from './LocationSection';
import ReviewsSection from './ReviewsSection';
import CtaSection from './CtaSection';
import FadeIn from '@/components/FadeIn';

interface HomePageProps {
  initialVillas?: Villa[];
  initialAdmins?: any[];
  contentData?: import('@/app/types/homepage').HomepageContent;
}

export default function HomePage({ initialVillas = [], initialAdmins = [], contentData }: HomePageProps) {
  const [villas, setVillas] = useState<Villa[]>(initialVillas);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialVillas.length === 0) {
      loadVillas();
    }
  }, [initialVillas.length]);

  const loadVillas = async () => {
    try {
      setLoading(true);
      const response = await fetchVillas({ per_page: 20 });
      if (response && response.data && response.data.length > 0) {
        setVillas(response.data);
      }
    } catch (error) {
      console.error('Error loading villas:', error);
    } finally {
      setLoading(false);
    }
  };

  const sortedVillas = useMemo(() => sortVillasElhafzFirst(villas), [villas]);

  // Popular villas for hero preview: Elhafz dulu, lalu featured & kapasitas
  const popularVillas = useMemo(() => {
    return [...sortedVillas]
      .filter((v) => v.isActive !== false)
      .sort((a, b) => {
        const aElhafz = isElhafzVilla(a);
        const bElhafz = isElhafzVilla(b);
        if (aElhafz !== bElhafz) return aElhafz ? -1 : 1;
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;
        return (b.capacity || 0) - (a.capacity || 0);
      })
      .slice(0, 3);
  }, [sortedVillas]);

  return (
    <main aria-label="home" className="min-h-screen bg-background">
      {/* 1. Hero Section */}
      <HeroSection popularVillas={popularVillas} heroContent={contentData?.hero} />

      {/* 2. Villa Showcase: "Find your Elhafz." */}
      <FadeIn delay={0.05}>
        <VillaShowcaseSection villas={sortedVillas} />
      </FadeIn>

      {/* 3. About Section: "More than a place to stay" */}
      <FadeIn delay={0.1}>
        <AboutSection />
      </FadeIn>

      {/* 4. The Experience: "Stay in. Go out. Make it yours" */}
      <FadeIn delay={0.15}>
        <ExperienceSection />
      </FadeIn>

      {/* 5. Gallery: "Moments at Elhafz" */}
      <FadeIn delay={0.2}>
        <GallerySection />
      </FadeIn>

      {/* 6. Catering: "Stay. We'll take care of the food" */}
      <FadeIn delay={0.25}>
        <CateringSection />
      </FadeIn>

      {/* 7. Kopi Nu Sae × Elhafz: "Good coffee. Better view." */}
      <FadeIn delay={0.3}>
        <KopiNuSaeSection />
      </FadeIn>

      {/* 8. Location: "Closer to nature. Farther from routine." */}
      <FadeIn delay={0.35}>
        <LocationSection />
      </FadeIn>

      {/* 9. Reviews */}
      <FadeIn delay={0.4}>
        <ReviewsSection />
      </FadeIn>

      {/* 10. Final CTA: "Your next weekend starts here." */}
      <FadeIn delay={0.45}>
        <CtaSection />
      </FadeIn>
    </main>
  );
}
