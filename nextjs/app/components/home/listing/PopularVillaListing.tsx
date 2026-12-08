'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { Villa } from '@/app/types/villa';
import { getImageUrl } from '@/app/lib/image-utils';
import { formatCurrency, USD_EXCHANGE_RATE, getCurrencyLocale, getExchangeRate } from '@/app/lib/config';
import { useCurrency } from '@/app/context/CurrencyContext';
import { formatYMD } from '@/app/components/calendar/index';
import NewCalendar from '@/app/components/calendar/new-calendar/new-calendar';
import { fetchPublicCalendar } from '@/app/lib/public-api';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from '@/components/ui/badge';
import dynamic from 'next/dynamic';

const Lightbox = dynamic(() => import('yet-another-react-lightbox'), { ssr: false });

// Plugins will be loaded dynamically when Lightbox is used
const loadLightboxPlugins = async () => {
  const [Thumbnails, Zoom, Counter, Captions] = await Promise.all([
    import('yet-another-react-lightbox/plugins/thumbnails').then(m => m.default),
    import('yet-another-react-lightbox/plugins/zoom').then(m => m.default),
    import('yet-another-react-lightbox/plugins/counter').then(m => m.default),
    import('yet-another-react-lightbox/plugins/captions').then(m => m.default),
  ]);
  // CSS imports
  await Promise.all([
    import('yet-another-react-lightbox/styles.css'),
    import('yet-another-react-lightbox/plugins/thumbnails.css'),
    import('yet-another-react-lightbox/plugins/counter.css'),
    import('yet-another-react-lightbox/plugins/captions.css'),
  ]);
  return { Thumbnails, Zoom, Counter, Captions };
};
import Image from 'next/image';
import {
  Calendar,
  ExternalLink,
  Bed,
  Bath,
  Users,
  Waves,
  X as XIcon,
  Wifi,
  WifiOff,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  X,
  BedDouble,
  ArrowUpRight
} from 'lucide-react';
// Helper function to convert Villa to VillaData with actual discounts from API
const convertVillaToCalendarData = async (villa: Villa) => {
  try {
    // Calculate date range: current month + next 2 months
    const today = new Date();
    const startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    const endDate = new Date(today.getFullYear(), today.getMonth() + 3, 0);

    const startDateStr = formatYMD(startDate);
    const endDateStr = formatYMD(endDate);

    // Fetch calendar data for this villa
    const calendarResponse = await fetchPublicCalendar({
      ids: [villa.id],
      start_date: startDateStr,
      end_date: endDateStr,
      include_pricing: true,
      include_discounts: true,
      include_bookings: true,
    });

    if (calendarResponse.data && calendarResponse.data.length > 0) {
      const calendarData = calendarResponse.data[0];

      // Extract discounts from calendar dates
      const discounts = calendarData.dates
        .filter((dateInfo: any) => dateInfo.events.has_discount && dateInfo.events.discount)
        .map((dateInfo: any) => ({
          date: dateInfo.date,
          discount: dateInfo.events.discount.discount,
        }));

      const datePrices: Record<string, { base: number, final: number, hasDiscount: boolean, rule?: any, promo?: any }> = {};

      calendarData.dates.forEach((dateInfo: any) => {
        const basePriceNum = parseFloat(dateInfo.base_price.toString());
        const finalPriceNum = parseFloat(dateInfo.final_price.toString());

        datePrices[dateInfo.date] = {
          base: basePriceNum,
          final: finalPriceNum,
          hasDiscount: finalPriceNum < basePriceNum,
          rule: dateInfo.pricing_rule,
          promo: dateInfo.promotion,
        };
      });

      return {
        id: villa.id,
        name: villa.name,
        thumbnail: villa.thumbnail,
        pricing: {
          weekday: calendarData.pricing.weekday,
          friday: calendarData.pricing.friday,
          weekend: calendarData.pricing.weekend,
          discounts: discounts,
        },
        bookedDates: calendarData.dates
          .filter((dateInfo: any) => dateInfo.events.is_booked)
          .map((dateInfo: any) => dateInfo.date),
        datePrices: datePrices,
        lastCalendarUpdate: calendarData.updated_at,
      };
    }
  } catch (error) {
    console.error(`Error fetching calendar data for villa ${villa.id}:`, error);
  }

  // Fallback to basic conversion if API fails
  return {
    id: villa.id,
    name: villa.name,
    thumbnail: villa.thumbnail,
    pricing: {
      weekday: villa.pricing?.weekday || 0,
      friday: villa.pricing?.friday || 0,
      weekend: villa.pricing?.weekend || 0,
      discounts: [],
    },
    bookedDates: [],
    lastCalendarUpdate: new Date().toISOString(),
  };
};

interface PopularVillaListingProps {
  villas: Villa[];
  maxVillas?: number;
}

interface CalendarPopupProps {
  villa: Villa;
  isOpen: boolean;
  onClose: () => void;
}

const CalendarPopup = ({ villa, isOpen, onClose }: CalendarPopupProps) => {
  const [villaCalendarData, setVillaCalendarData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && villa) {
      setLoading(true);
      convertVillaToCalendarData(villa)
        .then(data => setVillaCalendarData(data))
        .finally(() => setLoading(false));
    }
  }, [isOpen, villa]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{villa.name}</DialogTitle>
        </DialogHeader>
        <div className="-mx-4 no-scrollbar max-h-[50vh] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground">Loading calendar...</p>
            </div>
          ) : villaCalendarData ? (
            <NewCalendar
              villaData={villaCalendarData}
              year={2025}
              month={new Date().getMonth()}
              hargaFormat="jt"
              villaName={villaCalendarData.name}
              hideGallery={false}
            />
          ) : null}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Close</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

interface DetailPopupProps {
  villa: Villa;
  isOpen: boolean;
  onClose: () => void;
}

interface GalleryPopupProps {
  villa: Villa;
  isOpen: boolean;
  onClose: () => void;
}

const DetailPopup = ({ villa, isOpen, onClose }: DetailPopupProps) => {
  const pathname = usePathname();
  const segments = pathname?.split('/') || [];
  const locale = ['id', 'en', 'ar'].includes(segments[1]) ? segments[1] : 'id';
  const t = useTranslations('villa');
  const { currency } = useCurrency();

  const formatPrice = (price: number | undefined | null) => {
    if (price === undefined || price === null) return 'Ask Admin';
    const rate = getExchangeRate(currency);
    const convertedPrice = price / rate;
    const finalLocale = getCurrencyLocale(locale, currency);
    return formatCurrency(convertedPrice, finalLocale, currency, true);
  };

  const amenities = villa.amenities || {};
  const activeAmenities = Object.entries(amenities)
    .filter(([_, value]) => value === true)
    .map(([key]) => key);

  const amenityLabels: Record<string, string> = {
    private_pool: t('amenities.private_pool'),
    karaoke: t('amenities.karaoke'),
    wifi: t('amenities.wifi'),
    water_heater: t('amenities.water_heater'),
    kitchen_set: t('amenities.kitchen_set'),
    alat_bbq: t('amenities.alat_bbq'),
    biliard: t('amenities.biliard'),
    tenis: t('amenities.tenis'),
    gathering_space: t('amenities.gathering_space'),
    playground: t('amenities.playground'),
    floaties: t('amenities.floaties'),
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{villa.name}</DialogTitle>
        </DialogHeader>
        <div className="-mx-4 no-scrollbar max-h-[70vh] space-y-4 overflow-y-auto px-4">
          {/* Cover Image */}
          {(villa.thumbnail ||
            villa.media?.thumbnail ||
            villa.media?.cover_image?.image_url ||
            villa.media?.gallery?.[0]) && (
              <div className="relative w-full h-48 rounded-lg overflow-hidden">
                {(() => {
                  const imgUrl = getImageUrl(
                    villa.thumbnail ||
                    villa.media?.thumbnail ||
                    villa.media?.cover_image?.image_url ||
                    villa.media?.gallery?.[0],
                    villa.id
                  );
                  return (
                    <Image
                      src={imgUrl}
                      alt={villa.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover"
                      unoptimized={!imgUrl.startsWith('/')}
                    />
                  );
                })()}
              </div>
            )}

          {/* Description */}
          {villa.description && (
            <div>
              <h3 className="font-semibold mb-2">{t('details.description')}</h3>
              <p className="text-muted-foreground text-sm/4">{villa.description}</p>
            </div>
          )}

          {/* Key Features */}
          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col items-center bg-muted py-2.5 rounded gap-1.5">
              <Bed className="w-5 h-5 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">{t('specs.bedroom')}</p>
              <p className="font-semibold">{villa.bedrooms || 0}</p>
            </div>
            <div className="flex flex-col items-center bg-muted py-2.5 rounded gap-1.5">
              <Bath className="w-5 h-5 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">{t('specs.bathroom')}</p>
              <p className="font-semibold">{villa.bathrooms || 0}</p>
            </div>
            <div className="flex flex-col items-center bg-muted py-2.5 rounded gap-1.5">
              <Users className="w-5 h-5 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">{t('specs.capacityLabel')}</p>
              <p className="font-semibold text-sm">
                {villa.capacity || 0} {t('specs.people')}
              </p>
            </div>
          </div>

          {/* Pricing */}
          {villa.pricing && (
            <div className='border-t pt-4'>
              <h3 className="font-semibold mb-3">{t('pricing.price')}</h3>
              <div className="grid grid-cols-3 md:grid-cols-3 lg:gap-3">
                {villa.pricing.weekday > 0 && (
                  <div className="p-2 lg:p-3 border-r pr-2">
                    <p className="text-xs text-muted-foreground mb-1">{t('pricing.weekday')}</p>
                    <p className="font-semibold text-sm lg:text-lg truncate">{formatPrice(villa.pricing.weekday)}</p>
                  </div>
                )}
                {villa.pricing.friday > 0 && (
                  <div className="p-2 lg:p-3 border-r pr-2">
                    <p className="text-xs text-muted-foreground mb-1">{t('pricing.friday')}</p>
                    <p className="font-semibold lg:text-lg truncate">{formatPrice(villa.pricing.friday)}</p>
                  </div>
                )}
                {villa.pricing.weekend > 0 && (
                  <div className="p-2 lg:p-3">
                    <p className="text-xs text-muted-foreground mb-1">{t('pricing.weekend')}</p>
                    <p className="font-semibold lg:text-lg truncate">{formatPrice(villa.pricing.weekend)}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Amenities */}
          {activeAmenities.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3">{t('amenities.title')}</h3>
              <div className="flex flex-wrap gap-2">
                {activeAmenities.map((amenity) => (
                  <Badge key={amenity} variant="secondary">
                    {amenityLabels[amenity] || amenity}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button asChild >
              <a href={`/villa/${villa.slug}`}>
                <ExternalLink />
                {t('viewFullDetails')}
              </a>
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const GalleryPopup = ({ villa, isOpen, onClose }: GalleryPopupProps) => {
  const t = useTranslations('villa');
  const tGallery = useTranslations('gallery');
  const [galleryImages, setGalleryImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [plugins, setPlugins] = useState<any[] | null>(null);

  // Category labels
  const categoryLabels: Record<string, string> = {
    pool: tGallery('categories.pool'),
    bedroom: tGallery('categories.bedroom'),
    living: tGallery('categories.living'),
    kitchen: tGallery('categories.kitchen'),
    bathroom: tGallery('categories.bathroom'),
    outdoor: tGallery('categories.outdoor'),
    exterior: tGallery('categories.outdoor'),
    other: tGallery('categories.other'),
    // Handle API format categories
    kamar: tGallery('categories.bedroom'),
    kamar_mandi: tGallery('categories.bathroom'),
    dapur: tGallery('categories.kitchen'),
    ruang_tamu: tGallery('categories.living'),
    kolam_renang: tGallery('categories.pool'),
    lainnya: tGallery('categories.other'),
  };

  // Open lightbox immediately when isOpen becomes true
  useEffect(() => {
    if (isOpen) {
      setLightboxOpen(true);
      setLightboxIndex(0);
      // Load plugins dynamically
      if (!plugins) {
        loadLightboxPlugins().then(({ Thumbnails, Zoom, Counter, Captions }) => {
          setPlugins([Captions, Thumbnails, Zoom, Counter]);
        });
      }
    } else {
      setLightboxOpen(false);
    }
  }, [isOpen]);

  // Initialize and fetch from API when opened
  useEffect(() => {
    if (isOpen && villa.id) {
      // Clear gallery images and fetch from API
      setGalleryImages([]);
      fetchGalleryImages();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, villa.id]);

  // Reset state when closed
  useEffect(() => {
    if (!isOpen) {
      setError(null);
    }
  }, [isOpen]);

  const fetchGalleryImages = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`/api/gallery?villa_id=${villa.id}&per_page=100`, {
        headers: {
          Accept: 'application/json',
          'X-Requested-By': 'elhafz-frontend',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.data && data.data.length > 0) {
          setGalleryImages(data.data);
        }
      }
    } catch (err) {
      setError(t('gallery.errorLoadingGallery'));
    } finally {
      setLoading(false);
    }
  };

  // Group images by category and sort featured first within each category
  const groupedImages = galleryImages.reduce((acc: Record<string, any[]>, image: any) => {
    const category = image.category || 'other';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(image);
    return acc;
  }, {});

  const categories = Object.keys(groupedImages).sort();

  // Prepare categories for slider - sort images within each category (featured first, then by order)
  const sortedCategories = categories.map((cat, index) => {
    const images = groupedImages[cat].sort((a: any, b: any) => {
      // Featured images first
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      // Then by order
      const orderA = a.order || 0;
      const orderB = b.order || 0;
      return orderA - orderB;
    });

    return {
      key: cat,
      label: categoryLabels[cat] || cat,
      images,
      count: images.length,
      index,
    };
  });

  // All images for lightbox - flatten all categories
  const allImagesForLightbox = useMemo(() => {
    // If we have categorized images, use them
    if (sortedCategories.length > 0) {
      return sortedCategories.flatMap((categoryData) =>
        categoryData.images.map((image: any) => {
          const altText = image.altText || image.alt_text || null;
          const displayText = altText || villa.name;
          const imageUrl = getImageUrl(image.imageUrl || image.url || image.image || image);
          // Get category label from image.category or fallback to categoryData.label
          const imageCategory = image.category || categoryData.key || 'other';
          const categoryLabel = categoryLabels[imageCategory] || categoryData.label || tGallery('categories.other');

          return {
            src: imageUrl,
            alt: displayText,
            title: villa.name,
            description: categoryLabel,
            caption: categoryLabel,
            width: image.width || 1920,
            height: image.height || 1080,
          };
        })
      );
    }

    // No fallback - only use API gallery images
    return [];
  }, [sortedCategories, villa.name, categoryLabels, tGallery]);

  const handleLightboxClose = () => {
    setLightboxOpen(false);
    setLightboxIndex(0);
    onClose();
  };

  // Don't render anything if not open
  if (!isOpen) return null;

  // Scroll thumbnails to active thumbnail (start position)
  useEffect(() => {
    if (lightboxOpen && allImagesForLightbox.length > 0) {
      // Small delay to ensure thumbnails are rendered
      const timer = setTimeout(() => {
        const thumbnailsContainer = document.querySelector(
          '.yarl__thumbnails_container'
        ) as HTMLElement;
        const activeThumbnail = document.querySelector(
          '.yarl__thumbnail[aria-current="true"]'
        ) as HTMLElement;

        if (thumbnailsContainer && activeThumbnail) {
          // Scroll to start position (left align)
          const containerRect = thumbnailsContainer.getBoundingClientRect();
          const thumbnailRect = activeThumbnail.getBoundingClientRect();
          const scrollLeft = activeThumbnail.offsetLeft - thumbnailsContainer.offsetLeft;

          thumbnailsContainer.scrollTo({
            left: scrollLeft,
            behavior: 'smooth',
          });
        }
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [lightboxIndex, lightboxOpen, allImagesForLightbox.length]);

  // Show lightbox directly - no dialog wrapper
  // Show empty message only if absolutely no images available
  if (allImagesForLightbox.length === 0 && !loading) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] w-full h-full p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>{t('gallery.noGalleryPhotos')}</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground">{t('gallery.noGalleryPhotos')}</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Show lightbox using yet-another-react-lightbox
  return (
    <>
      {allImagesForLightbox.length > 0 && (
        <Lightbox
          key={`lightbox-${villa.id}`}
          open={lightboxOpen && isOpen}
          index={lightboxIndex}
          close={handleLightboxClose}
          slides={allImagesForLightbox.map((image) => ({
            src: image.src,
            alt: image.alt,
            title: image.title,
            description: image.description,
            caption: image.caption,
            width: image.width,
            height: image.height,
          }))}
          plugins={plugins || []}
          captions={{
            showToggle: true,
            descriptionTextAlign: 'center',
          }}
          zoom={{
            maxZoomPixelRatio: 3,
            zoomInMultiplier: 2,
            doubleTapDelay: 300,
            doubleClickDelay: 300,
            doubleClickMaxStops: 2,
            keyboardMoveDistance: 50,
            wheelZoomDistanceFactor: 100,
            pinchZoomDistanceFactor: 100,
            scrollToZoom: true,
          }}
          thumbnails={{
            position: 'bottom',
            width: 120,
            height: 80,
            border: 0,
            borderRadius: 4,
            padding: 4,
            gap: 16,
            showToggle: true,
            imageFit: 'cover',
            vignette: false,
          }}
          on={{
            view: ({ index }) => {
              if (typeof index === 'number' && index >= 0 && index < allImagesForLightbox.length) {
                setLightboxIndex(index);
              }
            },
          }}
        />
      )}
    </>
  );
};

export default function PopularVillaListing({ villas, maxVillas = 3 }: PopularVillaListingProps) {
  const pathname = usePathname();
  const segments = pathname?.split('/') || [];
  const locale = ['id', 'en', 'ar'].includes(segments[1]) ? segments[1] : 'id';
  const [selectedVilla, setSelectedVilla] = useState<Villa | null>(null);
  const [selectedGalleryVilla, setSelectedGalleryVilla] = useState<Villa | null>(null);
  const [selectedDetailVilla, setSelectedDetailVilla] = useState<Villa | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const displayedVillas = villas.slice(0, maxVillas);

  // Scroll to current index (no animation)
  useEffect(() => {
    if (scrollContainerRef.current) {
      const cardHeight = scrollContainerRef.current.scrollHeight / displayedVillas.length;
      scrollContainerRef.current.scrollTo({
        top: currentIndex * cardHeight,
        behavior: 'auto',
      });
    }
  }, [currentIndex, displayedVillas.length]);

  const scrollToIndex = (index: number) => {
    setCurrentIndex(index);
  };

  const t = useTranslations('villa');

  const texts = {
    calendar: t('header.calendar'),
    gallery: t('gallery.title'),
    no_image: t('noImage'),
    details: t('details.title'),
    bedroom: t('specs.bedroom'),
    bathroom: t('specs.bathroom'),
    pool: t('amenities.pool'),
    no_pool: t('amenities.noPool'),
    wifi: t('amenities.wifi'),
    no_wifi: t('amenities.noWifi'),
    capacity: t('specs.people'),
  };

  const getVillaFeatures = (villa: Villa) => [
    {
      icon: <BedDouble className="w-4 h-4" />,
      label: texts.bedroom,
      value: `${villa.bedrooms || 0}`,
    },
    {
      icon: <Bath className="w-4 h-4" />,
      label: texts.bathroom,
      value: `${villa.bathrooms || 0}`,
    },
    {
      icon: <Users className="w-4 h-4" />,
      label: null,
      value: `${villa.capacity || 0} ${texts.capacity}`,
    },
    {
      icon: villa.amenities?.private_pool ? (
        <Waves className="w-4 h-4" />
      ) : (
        <XIcon className="w-4 h-4" />
      ),
      label: villa.amenities?.private_pool ? texts.pool : texts.no_pool,
      value: null,
    },
    {
      icon: villa.amenities?.wifi ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />,
      label: villa.amenities?.wifi ? texts.wifi : texts.no_wifi,
      value: null,
    },
  ];

  if (!villas.length) {
    return <p className="text-center py-8 text-muted-foreground">{t('noVillas')}</p>;
  }

  return (
    <>
      <section className="relative w-full max-h-[19rem] flex flex-col">
        {/* Slider Container */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto snap-y snap-mandatory scrollbar-hide"
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          <div className="flex flex-col md:items-start lg:items-center px-1 py-6 lg:p-2 gap-4">
            {displayedVillas.map((villa, index) => (
              <Card
                key={villa.id}
                size='sm'
                className='bg-muted gap-0 py-0'
              >
                <CardHeader className='border-b flex items-center justify-between pt-4'>
                  <CardTitle className='leading-none'>
                    {villa.name}
                  </CardTitle>
                  <CardAction>
                    <Button
                      size="icon"
                      variant='outline'
                      asChild
                    >
                      <a
                        href={`/villa/${villa.slug}`}
                        aria-label={`Lihat villa ${villa.name}`}
                      >
                        <ArrowUpRight />
                      </a>
                    </Button>
                  </CardAction>
                </CardHeader>

                <CardContent className="grid gap-2 grid-cols-3 bg-background py-4">
                  {/* Thumbnail */}
                  <div>
                    {(() => {
                      const imgUrl = getImageUrl(
                        villa.thumbnail ||
                        villa.media?.thumbnail ||
                        villa.media?.cover_image?.image_url ||
                        villa.media?.gallery?.[0],
                        villa.id
                      );
                      // Use regular img for local images, Image component for remote
                      if (imgUrl.startsWith('/villa-images/')) {
                        return (
                          <img
                            src={imgUrl}
                            alt={villa.name}
                            className="w-[110px] h-[110px] object-cover rounded-lg aspect-square"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = '/images/fallback.webp';
                            }}
                          />
                        );
                      }
                      const isFirstCard = index === 0;
                      return (
                        <img
                          src={imgUrl}
                          alt={villa.name}
                          className="object-cover rounded-lg aspect-square w-[110px] h-[110px]"
                          loading={isFirstCard ? 'eager' : 'lazy'}
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = '/images/fallback.webp';
                          }}
                        />
                      );
                    })()}
                  </div>

                  {/* Features */}
                  <div>
                    {getVillaFeatures(villa).map((f, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-1 py-0.5 border-b last:border-b-0"
                      >
                        <span className="flex-shrink-0">{f.icon}</span>
                        {f.value && (
                          <span className="font-medium text-xs whitespace-nowrap">{f.value}</span>
                        )}
                        <span className="flex-1 truncate text-xs">{f.label}</span>
                      </div>
                    ))}
                  </div>

                  {/* Buttons */}
                  <div className="flex flex-col gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs px-2"
                      onClick={() => setSelectedVilla(villa)}
                    >
                      <Calendar className="w-3 h-3 mr-1" />
                      {texts.calendar}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs px-2"
                      onClick={() => setSelectedGalleryVilla(villa)}
                    >
                      <ImageIcon className="w-3 h-3 mr-1" />
                      {texts.gallery}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs px-2"
                      onClick={() => setSelectedDetailVilla(villa)}
                    >
                      <ExternalLink className="w-3 h-3 mr-1" />
                      {texts.details}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Calendar Popup */}
      {selectedVilla && (
        <CalendarPopup
          villa={selectedVilla}
          isOpen={!!selectedVilla}
          onClose={() => setSelectedVilla(null)}
        />
      )}

      {/* Gallery Popup */}
      {selectedGalleryVilla && (
        <GalleryPopup
          villa={selectedGalleryVilla}
          isOpen={!!selectedGalleryVilla}
          onClose={() => setSelectedGalleryVilla(null)}
        />
      )}

      {/* Detail Popup */}
      {selectedDetailVilla && (
        <DetailPopup
          villa={selectedDetailVilla}
          isOpen={!!selectedDetailVilla}
          onClose={() => setSelectedDetailVilla(null)}
        />
      )}
    </>
  );
}
