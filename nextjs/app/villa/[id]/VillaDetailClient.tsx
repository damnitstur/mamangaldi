'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useParams, useRouter } from 'next/navigation';
// Components
import VillaBookingForm from './components/VillaBookingForm';
import NewCalendar from '@/app/components/calendar/new-calendar/new-calendar';
import {
  VillaHeader,
  ImageGallery,
  VillaAmenities,
  VillaLocation,
  VillaDescription,
  VillaPoolDetails,
  VillaHighlights,
  VillaBedConfiguration,
  VillaPropertyDetails,
  VillaOperations,
  VillaHouseRules,
  VillaParking,
  VillaReviews,
  VillaFaq,
  VillaRooms,
  VillaCapacityDetail,
  MobileDock,
} from './components';

const VillaLightbox = dynamic(
  () => import('./components/VillaLightbox').then(mod => ({ default: mod.VillaLightbox })),
  { ssr: false }
);
import VillaStructuredData from '@/app/components/seo/VillaStructuredData';
import { getVillaReviews } from '@/app/lib/review-matcher';

// Hooks
import useGallery from './hooks/useGallery';
import { useViewport, useScrollBehavior } from './hooks/useViewport';
import { Button } from '@/components/ui/button';
import { useVillaUIState } from './hooks/useVillaUIState';
import { useWishlist } from '@/app/context/WishlistContext';
import { Share2, Heart, ChevronLeft, ArrowLeft, MapPin, Star } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { LogocCafe } from '@/components/Logo';

// Utils
import { shareVilla } from './utils/formatters';

// Types
import { VillaDetail } from './types/villa';

interface VillaDetailClientProps {
  villa: VillaDetail;
  locale?: string;
  galleryImages?: any[];
  admins?: any[];
  calendarData?: any;
}

const PromoKopiNuSae = ({ className = '' }: { className?: string }) => (
  <div className={`rounded-2xl border p-4 sm:p-4 space-y-3.5 text-left ${className}`}>
    {/* Header Tag */}
    <div className="flex items-center justify-between gap-2">
      <LogocCafe className="h-12 w-auto text-foreground" />
      <span className="text-[9px] font-bold uppercase tracking-wider leading-none text-background bg-foreground px-4 py-2 rounded-full">
        Promo Tamu
      </span>
    </div>

    {/* Voucher Highlight */}
    <div className="rounded border border-dashed border-3 bg-amber-500/10 p-3 text-center space-y-1">
      <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300 block">Voucher Eksklusif</span>
      <div className="text-xl font-black font-heading tracking-tight text-amber-700 dark:text-amber-400">
        DISKON 10%
      </div>
      <p className="text-[11px] text-muted-foreground leading-snug">
        Makan & Minum di Kopi Nu Sae Puncak
      </p>
    </div>

    {/* Description */}
    <small className="text-xs text-muted-foreground leading-relaxed">
      Setiap pemesanan di properti ini mendapatkan voucher diskon 10% untuk makan & minum di Kopi Nu Sae Puncak (1x per masa menginap).
    </small>
  </div>
);

export default function VillaDetailClient({
  villa,
  locale,
  galleryImages = [],
  admins = [],
  calendarData = null,
}: VillaDetailClientProps) {
  const t = useTranslations('villa');
  const params = useParams();
  const router = useRouter();
  const villaId = Array.isArray(params.id) ? params.id[0] : params.id;

  if (!villaId) {
    return <div className="container mx-auto px-4 py-8">{t('villaNotFound')}</div>;
  }

  const { state: uiState, dispatch: uiDispatch } = useVillaUIState(villaId);
  const { isInWishlist, toggleWishlist } = useWishlist();
  const isWishlisted = isInWishlist(villa.slug);

  const handleToggleWishlist = () => {
    toggleWishlist({
      id: villa.id,
      slug: villa.slug,
      name: villa.name,
      thumbnail: villa.thumbnail,
      capacity: villa.capacity,
      price: typeof villa.pricing?.weekday === 'number' ? villa.pricing.weekday : 0,
    });
  };

  const { isDesktop } = useViewport();
  const { showMobileDock } = useScrollBehavior();

  // Use galleryImages from props, fallback to villa.galleryImages
  const galleryData =
    galleryImages && galleryImages.length > 0 ? galleryImages : villa.galleryImages || [];

  const {
    images,
    featuredImages,
    lightboxImages,
  } = useGallery(galleryData, villa.name);

  const handleShare = () => {
    shareVilla(villa);
  };

  const handleImageClick = useCallback((index: number) => {
    uiDispatch({ type: 'SHOW_LIGHTBOX', payload: index });
  }, [uiDispatch]);

  const handleShowAllImages = useCallback(() => {
    uiDispatch({ type: 'SHOW_LIGHTBOX', payload: 0 });
  }, [uiDispatch]);

  const handleBookNow = useCallback(() => {
    router.push(`/booking?villa=${villa.slug}`);
  }, [router, locale, villa.slug]);

  // Data processing
  const amenities = villa.amenities || [];
  const pool = villa.pool || {};
  const property = villa.property || {};
  const advantages = villa.kelebihan || [];
  const disadvantages = villa.kekurangan || [];
  const villaFaqs = (villa as any).faqs || [];
  const villaDbReviews = (villa as any).reviews || [];

  // Normalize location
  const safeLocation = villa.location
    ? {
      area: (villa.location.area ?? undefined) as string | undefined,
      regency: (villa.location.regency ?? undefined) as string | undefined,
      address: (villa.location as any).address ?? (villa as any).address ?? (villa as any).alamat ?? undefined,
      city: (villa.location as any).city ?? undefined,
      maps_text: (villa.location.maps_text ?? undefined) as string | undefined,
      maps_url: (villa.location.maps_url ?? undefined) as string | undefined,
      gmaps: (villa.location.gmaps ?? undefined) as string | undefined,
      latitude: (villa.location.latitude ?? undefined) as string | undefined,
      longitude: (villa.location.longitude ?? undefined) as string | undefined,
      dari_jalan_utama: (villa.location as any).dari_jalan_utama ?? (villa as any).dari_jalan_utama ?? undefined,
      parkir: (villa.location as any).parkir ?? (villa as any).parkir ?? (villa as any).parking ?? undefined,
      parking: (villa.location as any).parking ?? (villa as any).parking ?? (villa as any).parkir ?? undefined,
      parking_cars: Number((villa.location as any).parking_cars ?? (villa as any).parking_cars ?? (villa as any).parkir_mobil ?? 0),
      parking_motorcycles: Number((villa.location as any).parking_motorcycles ?? (villa as any).parking_motorcycles ?? (villa as any).parkir_motor ?? 0),
      pemandangan: (villa.location as any).pemandangan ?? (villa as any).pemandangan ?? (villa as any).view_type ?? undefined,
      view_type: (villa.location as any).view_type ?? (villa as any).view_type ?? (villa as any).pemandangan ?? undefined,
    }
    : undefined;

  const hasGalleryImages = images.length > 0 || featuredImages.length > 0;
  const displayImages = featuredImages.length > 0 ? featuredImages : images;

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || '';
  const villaReviewData = getVillaReviews(villa.name, 'id');

  const displayLocation =
    (villa as any).maps_text ||
    villa.location?.maps_text ||
    (villa as any).gmaps_text ||
    villa.location?.area ||
    (villa.location as any)?.city ||
    undefined;

  const displayMapsUrl =
    (villa as any).maps_url ||
    villa.location?.maps_url ||
    (villa as any).gmaps_url ||
    undefined;

  const displayRegency = villa.location?.regency ?? (villa.location as any)?.regency;

  const rawRating = (villa as any).info?.rating ?? villa.rating;
  const displayRating = rawRating
    ? typeof rawRating === 'string'
      ? parseFloat(rawRating)
      : Number(rawRating)
    : undefined;

  const displayReviewCount =
    (villa as any).info?.review_count ?? (villa as any).reviewCount ?? undefined;

  const effectiveRating = displayRating || villaReviewData.aggregateRating?.ratingValue || 4.8;
  const effectiveReviewCount = displayReviewCount || villaReviewData.aggregateRating?.reviewCount || 20;

  const aggregateRating = {
    ratingValue: effectiveRating,
    ratingCount: effectiveReviewCount,
    reviewCount: effectiveReviewCount,
    bestRating: 5,
    worstRating: 1,
  };

  const villaView =
    (safeLocation as any)?.pemandangan ??
    (safeLocation as any)?.view_type ??
    (villa as any).pemandangan ??
    (villa as any).view_type ??
    undefined;
  const villaCustomFacilities: string[] =
    (villa as any).custom_facilities || (villa as any).custom_amenities || [];
  const villaParkingCars = Number(
    (safeLocation as any)?.parking_cars ?? (villa as any).parking_cars ?? (villa as any).parkir_mobil ?? 0,
  );
  const villaParkingMotos = Number(
    (safeLocation as any)?.parking_motorcycles ?? (villa as any).parking_motorcycles ?? (villa as any).parkir_motor ?? 0,
  );
  const villaParkingNote =
    (safeLocation as any)?.parkir ?? (safeLocation as any)?.parking ?? (villa as any).parkir ?? (villa as any).parking ?? undefined;
  const villaExtraBedCapacity =
    (villa as any).extra_bed_capacity ?? (villa as any).max_extrabed ?? (villa as any).capacity_detail?.extra_bed_capacity ?? undefined;
  const villaExtraBedFee =
    (villa as any).extra_bed_fee ?? (villa as any).biaya_extrabed ?? (villa as any).capacity_detail?.extra_bed_fee ?? undefined;
  const villaCapacity3 = (villa as any).capacity_detail ?? {
    default_capacity: villa.capacity ?? (villa as any).kapasitas,
    recommended_guests: (villa as any).recommended_guests ?? (villa as any).kapasitas_rekomendasi,
    max_guests: (villa as any).max_capacity ?? (villa as any).kapasitas_max,
  };

  return (
    <div className="min-h-screen pb-24">
      {/* Structured Data for SEO */}
      <VillaStructuredData
        villa={{
          ...villa as any,
          reviews: villaReviewData.reviews,
          aggregateRating: aggregateRating
        }}
        baseUrl={baseUrl}
        locale="id"
      />

      {/* ── Mobile: Header, Title & Gallery (Matching reference design) ── */}
      <div className="md:hidden">
        {/* Mobile Top Bar */}
        <div className="border-b border-border/40 bg-background sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 py-3">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full w-9 h-9 p-0 text-foreground hover:bg-muted"
              asChild
            >
              <a href="/" aria-label={t('backToList')}>
                <ArrowLeft className="w-5 h-5" />
              </a>
            </Button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="w-9 h-9 flex items-center justify-center rounded-full border border-border/80 text-foreground hover:bg-muted active:scale-95 transition-transform"
                onClick={handleShare}
                aria-label={t('share')}
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                className={`w-9 h-9 flex items-center justify-center rounded-full border border-border/80 text-foreground hover:bg-muted active:scale-95 transition-transform ${isWishlisted ? 'text-red-500 border-red-200 bg-red-50/50' : ''
                  }`}
                onClick={handleToggleWishlist}
                aria-label={isWishlisted ? 'Hapus dari favorit' : 'Tambah ke favorit'}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current text-red-500' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Villa Title & Meta (Above Gallery) */}
        <div className="px-4 pt-4 pb-3">
          <h1 className="font-heading text-xl font-bold tracking-tight text-foreground leading-snug">{villa.name}</h1>
          <div className="flex items-center gap-2.5 text-sm text-muted-foreground mt-1">
            {displayLocation ? (
              displayMapsUrl ? (
                <a
                  href={displayMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary hover:underline transition-colors"
                >
                  {displayLocation}
                </a>
              ) : (
                <span>{displayLocation}</span>
              )
            ) : (
              displayRegency && <span>{displayRegency}</span>
            )}
            {displayRating && (
              <span className="flex items-center gap-1  text-foreground/45">
                <Star className="w-3.5 h-3.5 fill-foreground/65" />
                <span>{displayRating}</span>
              </span>
            )}
          </div>
        </div>

        {/* Mobile Gallery (With Horizontal Margins) */}
        <div className="px-4 pb-2">
          {hasGalleryImages ? (
            <ImageGallery
              images={displayImages}
              totalImages={images.length}
              onImageClick={handleImageClick}
              onShowAllClick={handleShowAllImages}
            />
          ) : (
            <div className="w-full h-[280px] bg-muted rounded-2xl flex items-center justify-center">
              <p className="text-sm text-muted-foreground">Tidak ada foto tersedia</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Desktop Layout ── */}
      <div className="hidden md:block">
        {/* Top bar: breadcrumb + share/heart */}
        <div className="border-b bg-background">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between py-2.5">
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <a href="/" className="hover:text-foreground transition-colors">Home</a>
                <span>/</span>
                <a href="/villas" className="hover:text-foreground transition-colors">Villas</a>
                <span>/</span>
                <span className="text-foreground font-medium line-clamp-1 max-w-sm">{villa.name}</span>
              </nav>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={handleShare} aria-label={t('share')}>
                  <Share2 className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleToggleWishlist}
                  aria-label={isWishlisted ? 'Hapus dari favorit' : 'Tambah ke favorit'}
                  className={isWishlisted ? 'text-red-500' : ''}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current text-red-500' : ''}`} />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Main 2-column layout */}
        <main className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 relative">
          <div className="grid grid-cols-1 md:grid-cols-[250px_1fr] lg:grid-cols-[minmax(0,270px)_1fr_minmax(0,270px)] gap-4 items-start">
            {/* ── Left Promo Banner ── */}
            <div className="h-full w-full max-w-3xs">
              <div className="sticky top-6">
                <PromoKopiNuSae />
              </div>
            </div>

            {/* ── Center Column ── */}
            <div className="min-w-0 w-full space-y-6">
              {/* Villa title + meta */}
              <div>
                <h1 className="text-2xl font-bold leading-tight mb-1">{villa.name}</h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {displayLocation ? (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {displayMapsUrl ? (
                        <a
                          href={displayMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-primary hover:underline transition-colors"
                        >
                          {displayLocation}
                        </a>
                      ) : (
                        displayLocation
                      )}
                    </span>
                  ) : (
                    displayRegency && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {displayRegency}
                      </span>
                    )
                  )}
                  {displayRating && (
                    <span className="flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-semibold text-foreground">{displayRating}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Gallery */}
              {hasGalleryImages ? (
                <ImageGallery
                  images={displayImages}
                  totalImages={images.length}
                  onImageClick={handleImageClick}
                  onShowAllClick={handleShowAllImages}
                />
              ) : (
                <div className="w-full h-[320px] bg-muted rounded-xl flex items-center justify-center">
                  <p className="text-muted-foreground">Belum ada foto</p>
                </div>
              )}

              {/* Tentang villa + pemandangan (Info Dasar) */}
              {(villa.description || villaView) && (
                <>
                  <VillaDescription description={villa.description} villaName={villa.name} view={villaView} />
                  <Separator />
                </>
              )}

              {/* Spesifikasi & Ukuran (luas, bangunan, lantai) */}
              <VillaPropertyDetails
                property={{
                  luas_total: property?.luas_total ?? (villa as any).luas_total ?? (villa as any).total_area,
                  jumlah_bangunan: property?.jumlah_bangunan ?? (villa as any).jumlah_bangunan ?? (villa as any).building_count,
                  jumlah_lantai: property?.jumlah_lantai ?? (villa as any).jumlah_lantai ?? (villa as any).floor_count,
                }}
              />
              <Separator />

              {/* Kapasitas (3 item) */}
              <VillaCapacityDetail capacityDetail={villaCapacity3} />
              <Separator />

              {/* Kamar + ketentuan extra bed */}
              <VillaRooms
                rooms={(villa as any).rooms ?? []}
                totalBedrooms={(villa as any).bedroom ?? (villa as any).bedrooms ?? 1}
                extraBedCapacity={villaExtraBedCapacity}
                extraBedFee={villaExtraBedFee}
              />
              <Separator />



              {/* Pool Details (Spesifikasi Kolam Renang & Floaties) */}
              <VillaPoolDetails
                pool={{
                  type: (pool as any)?.type ?? (villa as any).pool_type,
                  length: (pool as any)?.length ?? (villa as any).pool_length,
                  width: (pool as any)?.width ?? (villa as any).pool_width,
                  depth_shallow: (pool as any)?.depth_shallow ?? (villa as any).pool_depth_shallow,
                  depth_deep: (pool as any)?.depth_deep ?? (villa as any).pool_depth_deep,
                  rules: (pool as any)?.rules ?? (pool as any)?.note ?? (villa as any).pool_rules,
                  floaties_included: (pool as any)?.floaties_included ?? (villa as any).floaties_included,
                  floaties_is_free: (pool as any)?.floaties_is_free ?? (villa as any).floaties_is_free,
                  floaties_fee: (pool as any)?.floaties_fee ?? (villa as any).floaties_fee,
                }}
              />
              <Separator />

              {/* Amenities + fasilitas kustom */}
              {(amenities?.length > 0 || villaCustomFacilities?.length > 0) && (
                <>
                  <VillaAmenities amenities={amenities} customFacilities={villaCustomFacilities} />
                  <Separator />
                </>
              )}

              {/* Highlights (Kelebihan & Kekurangan) */}
              {(advantages?.length > 0 || disadvantages?.length > 0) && (
                <>
                  <VillaHighlights advantages={advantages || []} disadvantages={disadvantages || []} />
                  <Separator />
                </>
              )}

              {/* Location (tanpa parkir) */}
              {safeLocation && (
                <>
                  <VillaLocation location={safeLocation as any} />
                  <Separator />
                </>
              )}

              {/* Parkir — section sendiri */}
              <VillaParking
                parkingCars={villaParkingCars}
                parkingMotorcycles={villaParkingMotos}
                parkingNote={villaParkingNote}
              />
              <Separator />

              {/* Kalender & Ketersediaan */}
              <div id="ketersediaan" className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-heading tracking-tight">Ketersediaan & Harga</h2>
                  <Link
                    href={`/calendar/${villa.slug || villa.id}`}
                    className="text-xs text-primary hover:underline font-semibold"
                  >
                    Buka Kalender →
                  </Link>
                </div>
                <div className="overflow-hidden max-w-md mx-auto">
                  <NewCalendar
                    villaData={(calendarData || villa) as any}
                    year={new Date().getFullYear()}
                    month={new Date().getMonth()}
                    villaName={villa.name}
                    villaSlug={villa.slug}
                  />
                </div>
              </div>
              <Separator />

              {/* House Rules */}
              <VillaHouseRules
                houseRules={(villa as any).details?.house_rules ?? null}
                cancellationPolicy={(villa as any).details?.cancellation_policy ?? null}
                checkinTime={(villa as any).operations?.checkin_time ?? null}
                checkoutTime={(villa as any).operations?.checkout_time ?? null}
                petsAllowed={(villa as any).details?.pets_allowed ?? null}
                smokingAllowed={(villa as any).details?.smoking_allowed ?? null}
                eventsAllowed={(villa as any).details?.events_allowed ?? null}
                additionalNotes={(villa as any).details?.additional_notes ?? null}
              />
              <Separator />

              {/* Reviews (dari database) */}
              <VillaReviews reviews={villaDbReviews} />
              <Separator />

              {/* FAQ */}
              <VillaFaq faqs={villaFaqs} />
            </div>

            {/* ── Right Column — Sticky Booking Form ── */}
            <div className="hidden h-full w-full max-w-3xs lg:block">
              <div className="sticky top-6">
                <VillaBookingForm
                  villaName={villa.name}
                  villaSlug={villa.slug}
                  pricing={villa.pricing as any}
                  bookedDates={calendarData?.bookedDates || []}
                  maintenanceDates={calendarData?.maintenanceDates || []}
                />
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ── Mobile: content below gallery ── */}
      <div className="md:hidden px-4 space-y-6 py-4">
        {/* Promo Banner */}
        <PromoKopiNuSae />

        {/* Tentang villa + pemandangan */}
        {(villa.description || villaView) && (
          <>
            <VillaDescription description={villa.description} villaName={villa.name} view={villaView} />
            <Separator />
          </>
        )}

        {/* Spesifikasi & Ukuran */}
        <VillaPropertyDetails
          property={{
            luas_total: property?.luas_total ?? (villa as any).luas_total ?? (villa as any).total_area,
            jumlah_bangunan: property?.jumlah_bangunan ?? (villa as any).jumlah_bangunan ?? (villa as any).building_count,
            jumlah_lantai: property?.jumlah_lantai ?? (villa as any).jumlah_lantai ?? (villa as any).floor_count,
          }}
        />
        <Separator />

        {/* Kapasitas (3 item) */}
        <VillaCapacityDetail capacityDetail={villaCapacity3} />
        <Separator />

        {/* Kamar + ketentuan extra bed */}
        <VillaRooms
          rooms={(villa as any).rooms ?? []}
          totalBedrooms={(villa as any).bedroom ?? (villa as any).bedrooms ?? 1}
          extraBedCapacity={villaExtraBedCapacity}
          extraBedFee={villaExtraBedFee}
        />
        <Separator />



        {/* Pool Details (Spesifikasi Kolam Renang & Floaties) */}
        <VillaPoolDetails
          pool={{
            type: (pool as any)?.type ?? (villa as any).pool_type,
            length: (pool as any)?.length ?? (villa as any).pool_length,
            width: (pool as any)?.width ?? (villa as any).pool_width,
            depth_shallow: (pool as any)?.depth_shallow ?? (villa as any).pool_depth_shallow,
            depth_deep: (pool as any)?.depth_deep ?? (villa as any).pool_depth_deep,
            rules: (pool as any)?.rules ?? (pool as any)?.note ?? (villa as any).pool_rules,
            floaties_included: (pool as any)?.floaties_included ?? (villa as any).floaties_included,
            floaties_is_free: (pool as any)?.floaties_is_free ?? (villa as any).floaties_is_free,
            floaties_fee: (pool as any)?.floaties_fee ?? (villa as any).floaties_fee,
          }}
        />
        <Separator />

        {/* Amenities + fasilitas kustom */}
        {(amenities?.length > 0 || villaCustomFacilities?.length > 0) && (
          <>
            <VillaAmenities amenities={amenities} customFacilities={villaCustomFacilities} />
            <Separator />
          </>
        )}

        {/* Highlights (Kelebihan & Kekurangan) */}
        {(advantages?.length > 0 || disadvantages?.length > 0) && (
          <>
            <VillaHighlights advantages={advantages || []} disadvantages={disadvantages || []} />
            <Separator />
          </>
        )}

        {/* Location (tanpa parkir) */}
        {safeLocation && (
          <>
            <VillaLocation location={safeLocation as any} />
            <Separator />
          </>
        )}

        {/* Parkir — section sendiri */}
        <VillaParking
          parkingCars={villaParkingCars}
          parkingMotorcycles={villaParkingMotos}
          parkingNote={villaParkingNote}
        />
        <Separator />

        {/* Kalender & Ketersediaan */}
        <div id="ketersediaan-mobile" className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-heading tracking-tight">Ketersediaan & Harga</h2>
            <Link
              href={`/calendar/${villa.slug || villa.id}`}
              className="text-xs text-primary hover:underline font-semibold"
            >
              Buka Kalender →
            </Link>
          </div>
          <div className="rounded overflow-hidden border border-border p-1">
            <NewCalendar
              villaData={(calendarData || villa) as any}
              year={new Date().getFullYear()}
              month={new Date().getMonth()}
              villaName={villa.name}
              villaSlug={villa.slug}
            />
          </div>
        </div>
        <Separator />

        <VillaHouseRules
          houseRules={(villa as any).details?.house_rules ?? null}
          cancellationPolicy={(villa as any).details?.cancellation_policy ?? null}
          checkinTime={(villa as any).operations?.checkin_time ?? null}
          checkoutTime={(villa as any).operations?.checkout_time ?? null}
          petsAllowed={(villa as any).details?.pets_allowed ?? null}
          smokingAllowed={(villa as any).details?.smoking_allowed ?? null}
          eventsAllowed={(villa as any).details?.events_allowed ?? null}
          additionalNotes={(villa as any).details?.additional_notes ?? null}
        />
        <Separator />

        <VillaReviews reviews={villaDbReviews} />
        <Separator />

        <VillaFaq faqs={villaFaqs} />
      </div>

      {/* Mobile Dock */}
      {!isDesktop && (
        <MobileDock
          show={showMobileDock}
          pricing={{
            ...villa.pricing,
            currency: 'IDR',
          }}
          onBookNow={handleBookNow}
        />
      )}

      {/* Lightbox */}
      <VillaLightbox
        open={uiState.showLightbox}
        onOpenChange={(open) => !open && uiDispatch({ type: 'HIDE_LIGHTBOX' })}
        images={lightboxImages}
        currentIndex={uiState.lightboxIndex}
        onIndexChange={(index) => uiDispatch({ type: 'SET_LIGHTBOX_INDEX', payload: index })}
      />
    </div>
  );
}
