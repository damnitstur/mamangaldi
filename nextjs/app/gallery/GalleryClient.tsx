'use client';

import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"

import { Input } from '@/components/ui/input';
import {
  Search,
  Image as ImageIcon,
  Home,
  X,
  Maximize2,
  ArrowUpRight,
} from 'lucide-react';
import { getImageUrl } from '@/app/lib/image-utils';

const Lightbox = dynamic(() => import('yet-another-react-lightbox'), {
  ssr: false,
  loading: () => null,
});

let lightboxPlugins: any[] | null = null;
const loadLightboxPlugins = async () => {
  if (lightboxPlugins) return lightboxPlugins;
  const [
    { default: Zoom },
    { default: Thumbnails },
    { default: Fullscreen },
    { default: Slideshow },
    { default: Counter },
    { default: Captions },
  ] = await Promise.all([
    import('yet-another-react-lightbox/plugins/zoom'),
    import('yet-another-react-lightbox/plugins/thumbnails'),
    import('yet-another-react-lightbox/plugins/fullscreen'),
    import('yet-another-react-lightbox/plugins/slideshow'),
    import('yet-another-react-lightbox/plugins/counter'),
    import('yet-another-react-lightbox/plugins/captions'),
  ]);
  if (typeof window !== 'undefined') {
    import('yet-another-react-lightbox/styles.css');
    import('yet-another-react-lightbox/plugins/thumbnails.css');
    import('yet-another-react-lightbox/plugins/captions.css');
    import('yet-another-react-lightbox/plugins/counter.css');
  }
  lightboxPlugins = [Captions, Counter, Fullscreen, Slideshow, Thumbnails, Zoom];
  return lightboxPlugins;
};

interface GalleryImage {
  id: string;
  villaId: string;
  category: string;
  imageUrl: string;
  originalUrl: string;
  altText: string | null;
  order: number;
  isFeatured: boolean;
  villas: { id: string; slug: string; name: string };
}

interface GalleryClientProps {
  initialImages: GalleryImage[];
}

const categoryMeta: Record<string, { subtitle: string; order: number }> = {
  pool: {
    subtitle: 'Kolam renang pribadi dengan panorama alam yang asri dan menyejukkan',
    order: 1,
  },
  bedroom: {
    subtitle: 'Kamar tidur nyaman dengan kasur empuk dan suasana hangat untuk istirahat',
    order: 2,
  },
  outdoor: {
    subtitle: 'Halaman asri, pemandangan pegunungan Puncak, dan area santai terbuka',
    order: 3,
  },
  living: {
    subtitle: 'Ruang keluarga luas untuk berkumpul, bersenda gurau, dan quality time',
    order: 4,
  },
  bathroom: {
    subtitle: 'Kamar mandi bersih dan higienis lengkap dengan fasilitas water heater',
    order: 5,
  },
  kitchen: {
    subtitle: 'Dapur lengkap dan bersih untuk memasak bersama rombongan keluarga',
    order: 6,
  },
  other: {
    subtitle: 'Fasilitas pelengkap, area parkir, dan sudut estetis villa',
    order: 7,
  },
};

export default function GalleryClient({ initialImages }: GalleryClientProps) {
  const t = useTranslations('gallery');
  const tCommon = useTranslations('common');

  const searchParams = useSearchParams();
  const [selectedVilla, setSelectedVilla] = useState(() => searchParams.get('villa') || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxPluginsLoaded, setLightboxPluginsLoaded] = useState<any[]>([]);
  const chipsContainerRef = useRef<HTMLDivElement>(null);

  // Sync filter when URL params change
  useEffect(() => {
    const villa = searchParams.get('villa');
    if (villa) setSelectedVilla(villa);
  }, [searchParams]);

  // Helper fallback translasi agar tidak pernah error MISSING_MESSAGE
  const safeT = useCallback(
    (key: string, fallback: string): string => {
      try {
        if (t.has(key)) {
          return t(key);
        }
        return fallback;
      } catch {
        return fallback;
      }
    },
    [t]
  );

  const pageTitle = safeT('title', 'Galeri Foto');
  const pageSubtitle = safeT(
    'subtitle',
    'Koleksi foto villa, kamar tidur, kolam renang, dan fasilitas Mamang Aldi'
  );
  const allCategoriesLabel = safeT('allCategories', 'Semua Foto');
  const noImagesLabel = safeT('noImages', 'Tidak ada foto ditemukan');
  const noImagesDesc = safeT(
    'noImagesDescription',
    'Tidak ada foto yang cocok dengan pencarian atau filter yang Anda pilih.'
  );

  const categoryLabels = useMemo<Record<string, string>>(() => ({
    pool: safeT('categories.pool', 'Kolam Renang'),
    bedroom: safeT('categories.bedroom', 'Kamar Tidur'),
    outdoor: safeT('categories.outdoor', 'Area Outdoor'),
    living: safeT('categories.living', 'Ruang Keluarga'),
    bathroom: safeT('categories.bathroom', 'Kamar Mandi'),
    kitchen: safeT('categories.kitchen', 'Dapur'),
    other: safeT('categories.other', 'Fasilitas Lainnya'),
  }), [safeT]);

  // Extract unique villas from initialImages
  const villas = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    initialImages.forEach((img) => {
      if (img.villas?.id && !map.has(img.villas.id)) {
        map.set(img.villas.id, { id: img.villas.id, name: img.villas.name });
      }
    });
    return Array.from(map.values());
  }, [initialImages]);

  // Filter images based on selected villa and search query
  const filteredImages = useMemo(() => {
    return initialImages.filter((img) => {
      if (selectedVilla !== 'all' && img.villas?.id !== selectedVilla) return false;
      if (
        searchQuery &&
        !img.villas?.name?.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !img.altText?.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !categoryLabels[img.category]?.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [initialImages, selectedVilla, searchQuery, categoryLabels]);

  // Group images into categories sorted by custom natural priority
  const sortedCategories = useMemo(() => {
    const map = new Map<string, GalleryImage[]>();

    filteredImages.forEach((img) => {
      const cat = img.category || 'other';
      if (!map.has(cat)) {
        map.set(cat, []);
      }
      map.get(cat)!.push(img);
    });

    return Array.from(map.entries())
      .map(([key, images]) => {
        const meta = categoryMeta[key] || {
          subtitle: 'Koleksi foto villa berkualitas',
          order: 99,
        };
        return {
          key,
          label: categoryLabels[key] || key,
          subtitle: meta.subtitle,
          order: meta.order,
          count: images.length,
          images,
        };
      })
      .sort((a, b) => a.order - b.order);
  }, [filteredImages, categoryLabels]);

  // Flattened images for the Lightbox (matches currently displayed photos)
  const allImagesForLightbox = useMemo(() => {
    const list: GalleryImage[] = [];
    sortedCategories.forEach((cat) => {
      cat.images.forEach((img) => list.push(img));
    });
    return list;
  }, [sortedCategories]);

  const openLightboxForImage = async (imageId: string) => {
    const index = allImagesForLightbox.findIndex((img) => img.id === imageId);
    setLightboxIndex(index >= 0 ? index : 0);
    const plugins = await loadLightboxPlugins();
    setLightboxPluginsLoaded(plugins);
    setLightboxOpen(true);
  };

  // Smooth scroll to category section
  const scrollToCategory = useCallback((key: string) => {
    setActiveCategory(key);
    if (key === 'all') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const element = document.getElementById(`category-${key}`);
    if (element) {
      const headerOffset = 135; // account for fixed header + sticky category bar
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
    }
  }, []);

  // Track active category during scrolling
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY < 180) {
        setActiveCategory('all');
        return;
      }

      for (let i = sortedCategories.length - 1; i >= 0; i--) {
        const cat = sortedCategories[i];
        const el = document.getElementById(`category-${cat.key}`);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 160) {
            setActiveCategory(cat.key);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [sortedCategories]);

  const totalPhotosCount = filteredImages.length;

  return (
    <div className="min-h-screen pb-20 bg-background">
      {/* Header Banner */}
      <div className='pb-2 border-b'>
        <div className="flex max-w-7xl px-8 mx-auto justify-end">
          {/* Filter Toolbar */}
          <div className="mt-8 flex flex-col sm:flex-row items-stretch w-full justify-between sm:items-center gap-3">
            <div className="max-w-3xl">
              <h1 className="text-xl tracking-tight text-foreground mb-3">
                {pageTitle}
              </h1>
            </div>
            <div className='flex gap-2'>
              <Select
                value={selectedVilla}
                onValueChange={(val) => {
                  setSelectedVilla(val);
                  setActiveCategory('all');
                }}
              >
                <SelectTrigger className='min-w-full lg:min-w-fit max-w-full lg:max-w-xs'>
                  <Home className="h-4 w-4 mr-2 text-primary flex-shrink-0" />
                  <SelectValue placeholder={tCommon('selectVilla')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{tCommon('allVillas')}</SelectItem>
                  {villas.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <InputGroup className="max-w-full lg:max-w-xs">
                <InputGroupInput
                  placeholder={tCommon('searchPhotos')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
                <InputGroupAddon>

                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </InputGroupAddon>
              </InputGroup>

              {/* Reset Button */}
              {(selectedVilla !== 'all' || searchQuery) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedVilla('all');
                    setSearchQuery('');
                    setActiveCategory('all');
                  }}
                  className="h-11 rounded-xl px-4 flex-shrink-0 border-dashed"
                >
                  <X className="h-4 w-4 mr-2" />
                  {tCommon('reset')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Quick-Jump Category Navigation */}
      {sortedCategories.length > 0 && (
        <div className="sticky top-0 md:top-0 z-20 bg-background transition-all">
          <div className="container mx-auto px-4 max-w-7xl py-2.5">
            <div
              ref={chipsContainerRef}
              className="flex items-center gap-2 overflow-x-auto scrollbar-hide -mx-2 px-2 scroll-smooth"
            >
              <button
                onClick={() => scrollToCategory('all')}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${activeCategory === 'all'
                  ? 'bg-foreground text-background shadow-sm'
                  : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground border border-border/40'
                  }`}
              >
                <span>{allCategoriesLabel}</span>
                <span className="text-[10px] opacity-75">({totalPhotosCount})</span>
              </button>

              {sortedCategories.map((cat) => {
                const isActive = activeCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    onClick={() => scrollToCategory(cat.key)}
                    className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1.5 ${isActive
                      ? 'bg-primary text-primary-foreground font-semibold shadow-sm'
                      : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground border border-border/40'
                      }`}
                  >
                    <span>{cat.label}</span>
                    <span className="text-[10px] opacity-80 font-normal">({cat.count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area: Vertical Categories Stack */}
      <div className="container mx-auto px-4 max-w-7xl pt-8">
        {sortedCategories.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4 text-muted-foreground">
              <ImageIcon className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-1">{noImagesLabel}</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
              {noImagesDesc}
            </p>
            {(selectedVilla !== 'all' || searchQuery) && (
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedVilla('all');
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="rounded-xl"
              >
                <X className="h-4 w-4 mr-2" />
                {tCommon('resetFilter')}
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-14 md:space-y-16">
            {sortedCategories.map((categoryData, catIdx) => {
              return (
                <section
                  key={categoryData.key}
                  id={`category-${categoryData.key}`}
                  className="scroll-mt-32 pt-2"
                >
                  {/* Category Header */}
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 mb-5 border-b border-border/60">
                    <div className="flex items-start gap-3.5">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                            {categoryData.label}
                          </h2>
                          <Badge
                            variant="secondary"
                            className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                          >
                            {categoryData.count} Foto
                          </Badge>
                        </div>
                        <p className="text-xs sr-only sm:text-sm text-muted-foreground mt-0.5">
                          {categoryData.subtitle}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Photo Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
                    {categoryData.images.map((image, imageIndex) => {
                      const isPriority = catIdx === 0 && imageIndex < 4;
                      return (
                        <div
                          key={image.id}
                          onClick={() => openLightboxForImage(image.id)}
                          className="group relative aspect-[4/3] sm:aspect-square overflow-hidden rounded-xl sm:rounded-2xl cursor-pointer border border-border/70 bg-muted shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-0.5"
                        >
                          <Image
                            src={getImageUrl(image.imageUrl)}
                            alt={image.altText || `${image.villas.name} - ${categoryData.label}`}
                            fill
                            className="object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            priority={isPriority}
                            loading={isPriority ? 'eager' : 'lazy'}
                            unoptimized={image.imageUrl?.startsWith('/villa-images/') === false}
                          />

                          {/* Featured Tag */}
                          {image.isFeatured && (
                            <div className="absolute top-2.5 right-2.5 z-10">
                              <Badge className="bg-green-500/45  !border-white/45 hover:bg-amber-600 text-white text-[9px] rounded">
                                Featured
                              </Badge>
                            </div>
                          )}

                          {/* Hover Overlay with Gradient */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3 sm:p-4">
                            <div className="flex items-center justify-between gap-2">
                              <Link
                                href={`/villa/${image.villas.slug}`}
                                onClick={(e) => e.stopPropagation()}
                                className="text-white text-xs sm:text-sm font-semibold hover:underline line-clamp-1 flex items-center gap-1 group/link drop-shadow-sm"
                              >
                                <span>{image.villas.name}</span>
                                <ArrowUpRight className="w-3 h-3 opacity-0 group-hover/link:opacity-100 transition-opacity flex-shrink-0" />
                              </Link>
                              <div className="w-7 h-7 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Maximize2 className="w-3.5 h-3.5" />
                              </div>
                            </div>
                            <p className="text-white/80 text-[11px] sm:text-xs line-clamp-1 mt-0.5">
                              {categoryData.label}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      <Lightbox
        open={lightboxOpen}
        close={() => setLightboxOpen(false)}
        index={lightboxIndex}
        slides={allImagesForLightbox.map((image) => ({
          src: getImageUrl(image.originalUrl || image.imageUrl),
          alt: image.altText || `${image.villas.name}`,
          title: image.villas.name,
          description:
            categoryLabels[image.category as keyof typeof categoryLabels] || image.category,
          caption: `${image.villas.name} • ${categoryLabels[image.category as keyof typeof categoryLabels] || image.category
            }`,
        }))}
        on={{ view: ({ index }) => setLightboxIndex(index) }}
        plugins={lightboxPluginsLoaded}
        captions={{ showToggle: true, descriptionTextAlign: 'center' }}
        counter={{ container: { style: { top: 'unset', bottom: 0 } } }}
        thumbnails={{
          position: 'bottom',
          width: 120,
          height: 80,
          border: 2,
          borderRadius: 8,
          padding: 16,
          gap: 16,
          imageFit: 'cover',
          vignette: true,
        }}
        zoom={{ maxZoomPixelRatio: 3, zoomInMultiplier: 2 }}
      />
    </div>
  );
}
