import { useState, useEffect } from 'react';

export const useViewport = () => {
  const [isDesktop, setIsDesktop] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkViewport = () => {
      const width = window.innerWidth;
      setIsDesktop(width >= 1024); // lg breakpoint
      setIsMobile(width < 768); // sm breakpoint
    };

    checkViewport();
    window.addEventListener('resize', checkViewport);
    
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  return { isDesktop, isMobile };
};

export const useScrollBehavior = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showMobileDock, setShowMobileDock] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Check if scrolled
      setIsScrolled(currentScrollY > 50);
      
      // Mobile dock visibility
      if (currentScrollY < lastScrollY || currentScrollY < 100) {
        setShowMobileDock(true);
      } else if (currentScrollY > lastScrollY && currentScrollY > 300) {
        setShowMobileDock(false);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  return { isScrolled, showMobileDock };
};