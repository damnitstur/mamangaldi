'use client';

import { useState, useEffect, useRef, ReactNode } from 'react';

interface StickyBottomProps {
  children: ReactNode;
  sectionRef: React.RefObject<HTMLElement | null>;
  startFrom?: 'hero' | 'top';
  zIndex?: number;
  className?: string;
}

/**
 * Hook untuk menangani logika sticky bottom
 * Sticky mulai dari Hero section dan berhenti saat section itu sendiri muncul di viewport
 */
export function useStickyBottom(sectionRef: React.RefObject<HTMLElement | null>, startFrom: 'hero' | 'top' = 'hero') {
  const [isSticky, setIsSticky] = useState(false);
  const [transitionProgress, setTransitionProgress] = useState(0); // 0 = fully visible, 1 = fully hidden
  const hasSectionBeenVisibleRef = useRef(false);

  useEffect(() => {
    const section = sectionRef.current;
    
    if (!section) return;

    const updateStickyState = () => {
      if (!section) return;
      
      const currentScrollY = window.scrollY;
      const sectionRect = section.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      
      let isAtOrPastStart = false;
      
      if (startFrom === 'hero') {
        // Cari Hero section
        const heroSection = document.querySelector('[aria-label="hero"]') as HTMLElement;
        
        if (heroSection) {
          const heroTop = heroSection.offsetTop;
          const heroRect = heroSection.getBoundingClientRect();
          isAtOrPastStart = currentScrollY >= heroTop || heroRect.top < 0;
        } else {
          // Fallback: gunakan section ini sebagai trigger
          const sectionTop = section.offsetTop;
          isAtOrPastStart = currentScrollY >= sectionTop;
        }
      } else {
        // Start from top of page
        isAtOrPastStart = currentScrollY > 0;
      }
      
      // Section terlihat di viewport jika top-nya antara 0 dan viewportHeight
      const isSectionVisible = sectionRect.top >= 0 && sectionRect.top < viewportHeight;
      
      // Track jika section sudah pernah muncul di viewport
      if (isSectionVisible && !hasSectionBeenVisibleRef.current) {
        hasSectionBeenVisibleRef.current = true;
      }
      
      // Hitung transition progress untuk animasi smooth
      // Ketika section mulai muncul di viewport, sticky akan "kembali" ke section
      let progress = 0;
      
      if (isSectionVisible && sectionRect.top >= 0 && sectionRect.top < viewportHeight) {
        // Section sedang masuk ke viewport dari bawah
        // Progress dari 0 (section baru mulai masuk) ke 1 (section sudah masuk penuh)
        // Transition zone: dari saat section mulai muncul sampai section fully visible
        const sectionTopRelative = sectionRect.top;
        const transitionZone = viewportHeight * 0.5; // 50% dari viewport sebagai transition zone
        // Progress meningkat ketika section naik ke viewport
        progress = Math.min(1, Math.max(0, 1 - (sectionTopRelative / transitionZone)));
      } else if (hasSectionBeenVisibleRef.current && !isSectionVisible) {
        // Setelah section pernah muncul dan sudah di-scroll ke atas lagi
        progress = 1;
      }
      
      setTransitionProgress(progress);
      
      // Aktifkan sticky jika:
      // 1. Sudah mencapai start point (Hero atau top)
      // 2. Section belum pernah muncul di viewport (belum pernah terlihat)
      // 3. Section belum muncul di viewport saat ini
      // Setelah section pernah muncul, sticky tidak akan aktif lagi meskipun scroll ke bawah
      setIsSticky(isAtOrPastStart && !hasSectionBeenVisibleRef.current && !isSectionVisible);
    };

    const handleScroll = () => {
      updateStickyState();
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    // Delay initial check untuk memastikan DOM sudah ter-render
    setTimeout(() => {
      updateStickyState();
    }, 100);

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [sectionRef, startFrom]);

  return { isSticky, transitionProgress };
}

/**
 * Component wrapper untuk sticky bottom
 * Dapat digunakan untuk membuat element apapun menjadi sticky bottom
 */
export function StickyBottom({ 
  children, 
  sectionRef, 
  startFrom = 'hero',
  zIndex = 50,
  className = ''
}: StickyBottomProps) {
  const { isSticky, transitionProgress } = useStickyBottom(sectionRef, startFrom);

  // Calculate simple translateY based on transition progress
  // Sticky "kembali" ke section dengan animasi smooth
  const translateY = isSticky 
    ? 0 
    : transitionProgress > 0 
      ? `calc(-${(1 - transitionProgress) * 100}vh)` // Slide up smoothly as section appears
      : '100%';
  
  const opacity = isSticky 
    ? 1 
    : transitionProgress > 0 
      ? Math.max(0, 1 - transitionProgress) // Fade out smoothly
      : 0;

  return (
    <div
      style={{ 
        zIndex,
        // Modern CSS: Individual transform properties (2024)
        translate: `0 ${translateY}`,
        opacity,
      } as React.CSSProperties}
      className={`sticky-bottom-wrapper ${
        isSticky ? 'sticky-active' : 'sticky-inactive'
      } ${transitionProgress > 0 ? 'sticky-transitioning' : ''} ${
        isSticky || transitionProgress > 0
          ? 'pointer-events-auto' 
          : 'pointer-events-none'
      } ${className}`}
    >
      {children}
    </div>
  );
}

