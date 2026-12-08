import React, { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Grid3x3, Images } from 'lucide-react';
import { VillaImage } from '../types/villa';
import { useViewport } from '../hooks/useViewport';
import { useTranslations } from 'next-intl';

interface ImageGalleryProps {
  images: VillaImage[];
  onImageClick: (index: number) => void;
  onShowAllClick: () => void;
  totalImages?: number;
}

const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  onImageClick,
  onShowAllClick,
  totalImages,
}) => {
  const t = useTranslations('villa.gallery');
  const displayTotal = totalImages || images.length;
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollLeft = container.scrollLeft;
      const width = container.offsetWidth;
      const index = Math.round(scrollLeft / width);
      setCurrentIndex(index);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  if (!images || images.length === 0) {
    return (
      <div className="relative w-full h-[400px] bg-muted rounded-lg flex items-center justify-center">
        <span className="text-muted-foreground">{t('noGalleryPhotos')}</span>
      </div>
    );
  }
  const { isDesktop, isMobile } = useViewport();
  const mainImage = images[0];
  const otherImages = isDesktop ? images.slice(1, 5) : images.slice(1);
  const remainingCount = isDesktop ? Math.max(0, images.length - 5) : 0;

  return (
    <div className="relative">
      {/* Desktop: 1 main image + 4 horizontal thumbnails */}
      <div className="hidden md:block space-y-2">
        {/* Main large image */}
        <div
          className="relative w-full h-[320px] cursor-pointer group overflow-hidden rounded-xl bg-muted"
          onClick={() => onImageClick(0)}
        >
          <Image
            src={mainImage.url}
            alt={mainImage.title || 'Main villa image'}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500 ease-in-out"
            priority
            loading="eager"
            sizes="(max-width: 1024px) 100vw, 70vw"
            quality={90}
          />
          <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-5 transition-opacity duration-300" />

          {/* Galeri button overlay on main image */}
          <Button
            onClick={(e) => { e.stopPropagation(); onShowAllClick(); }}
            variant="outline"
            size="sm"
            className="absolute bottom-4 right-4 gap-1.5 bg-background/90 hover:bg-background border-border font-medium shadow-sm"
          >
            <Grid3x3 className="w-3.5 h-3.5" />
            <span>{t('title')}</span>
          </Button>
        </div>

        {/* 4 thumbnail horizontal row */}
        <div className="grid grid-cols-4 gap-2">
          {otherImages.slice(0, 4).map((image, index) => (
            <div
              key={image.url}
              className="relative h-[100px] cursor-pointer group overflow-hidden rounded-lg bg-muted"
              onClick={() => onImageClick(index + 1)}
            >
              <Image
                src={image.url}
                alt={image.title || `Villa image ${index + 2}`}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500 ease-in-out"
                sizes="25vw"
                quality={80}
              />
              <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-300" />
              {/* Show remaining count on last visible thumbnail */}
              {index === 3 && remainingCount > 0 && (
                <div
                  className="absolute inset-0 bg-black/50 flex items-center justify-center cursor-pointer"
                  onClick={(e) => { e.stopPropagation(); onShowAllClick(); }}
                >
                  <span className="text-white font-semibold text-sm">+{remainingCount}</span>
                </div>
              )}
            </div>
          ))}
          {/* Fill empty slots if less than 4 other images */}
          {[...Array(Math.max(0, 4 - otherImages.slice(0, 4).length))].map((_, index) => (
            <div key={`empty-${index}`} className="h-[100px] rounded-lg bg-muted/40" />
          ))}
        </div>
      </div>

      {/* Mobile: Swipeable Gallery with 4 thumbnails below */}
      <div className="block md:hidden space-y-2.5">
        {/* Main large image */}
        <div className="relative w-full h-[400px] sm:h-[480px] rounded-3xl overflow-hidden bg-muted">
          {/* Scrollable Container */}
          <div
            ref={scrollContainerRef}
            className="flex overflow-x-auto snap-x snap-mandatory h-full w-full"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {images.map((image, index) => (
              <div
                key={image.id || index}
                className="flex-shrink-0 bg-muted w-full min-w-full h-full snap-start snap-always relative cursor-pointer"
                onClick={() => onImageClick(index)}
              >
                <Image
                  src={image.url}
                  alt={image.title || `Villa image ${index + 1}`}
                  fill
                  className="object-cover"
                  priority={index === 0}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  sizes="(max-width: 640px) 100vw, (max-width: 768px) 100vw, 100vw"
                  quality={index === 0 ? 90 : 85}
                />
              </div>
            ))}
          </div>

          {/* Dots / Bar Indicator (Bottom-Left) */}
          <div className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 pointer-events-none">
            {images.slice(0, Math.min(5, images.length)).map((_, index) => (
              <div
                key={index}
                className={`h-1.5 transition-all duration-300 rounded-full ${
                  index === currentIndex
                    ? 'w-7 bg-[#8d5b40]'
                    : 'w-1.5 bg-white/80'
                }`}
              />
            ))}
          </div>

          {/* Galeri Button (Bottom-Right) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShowAllClick();
            }}
            className="absolute bottom-3.5 right-3.5 z-10 flex items-center gap-1.5 bg-white text-gray-900 px-3.5 py-1.5 rounded-xl shadow-md font-medium text-xs hover:bg-white/95 active:scale-95 transition-all"
          >
            <Grid3x3 className="w-3.5 h-3.5" />
            <span>Galeri</span>
          </button>
        </div>

        {/* 4 Thumbnails below main image */}
        {images.length > 1 && (
          <div className="grid grid-cols-4 gap-2">
            {images.slice(1, 5).map((image, index) => {
              const targetIndex = index + 1;
              const isSelected = currentIndex === targetIndex;
              return (
                <div
                  key={image.url || index}
                  className={`relative aspect-[3/4] cursor-pointer overflow-hidden rounded-xl bg-muted transition-all active:scale-95 ${
                    isSelected ? 'ring-2 ring-[#8d5b40] ring-offset-1' : ''
                  }`}
                  onClick={() => {
                    if (scrollContainerRef.current) {
                      const width = scrollContainerRef.current.offsetWidth;
                      scrollContainerRef.current.scrollTo({
                        left: width * targetIndex,
                        behavior: 'smooth',
                      });
                    }
                  }}
                >
                  <Image
                    src={image.url}
                    alt={image.title || `Villa thumbnail ${targetIndex + 1}`}
                    fill
                    className="object-cover"
                    sizes="25vw"
                    quality={75}
                  />
                </div>
              );
            })}
            {/* If fewer than 5 images total, fill remaining slots */}
            {images.length <= 4 &&
              [...Array(Math.max(0, 4 - Math.max(0, images.length - 1)))].map((_, index) => (
                <div key={`empty-mob-${index}`} className="aspect-[3/4] rounded-xl bg-muted/40" />
              ))}
          </div>
        )}

        <style jsx>{`
          div::-webkit-scrollbar {
            display: none;
          }
        `}</style>
      </div>

    </div>
  );
};

export default React.memo(ImageGallery);
