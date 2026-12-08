export type {
  VillaImage,
  BedConfiguration,
  VillaAmenity,
  VillaCalendar,
  VillaSpecs,
  VillaDetail,
  VillaPricing,
} from '@/app/types/villa';
import type {
  VillaImage,
  BedConfiguration,
  VillaAmenity,
  VillaCalendar,
  VillaSpecs,
  VillaDetail,
  VillaPricing,
} from '@/app/types/villa';

export interface VillaLocation {
  area?: string;
  regency?: string;
  maps_text?: string;
  maps_url?: string;
  gmaps?: string;
  latitude?: string;
  longitude?: string;
}

export interface VillaPool {
  length?: string | null;
  width?: string | null;
  depth_shallow?: string | null;
  depth_deep?: string | null;
  note?: string;
}

export interface VillaProperty {
  jumlah_bangunan?: string | null;
  luas_total?: string | null;
  jumlah_lantai?: string | null;
  detail_lantai?: any[];
}

// Re-use shared types imported from global types (VillaImage, BedConfiguration, VillaAmenity, VillaPricing, VillaSpecs, VillaDetail)

// Main Villa interface for detail page
// Use global VillaDetail type for component props
// Local detail-specific interfaces (location, pool, property) are kept here.

// Gallery types
export interface GalleryCategory {
  id: string;
  name: string;
  count: number;
}

export interface LightboxImage {
  src: string;
  alt: string;
  title?: string;
  caption?: string;
}

// API Response types
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

export interface VillaCalendarResponse {
  pricing?: VillaCalendar;
  availability?: any[];
  last_update?: string;
}

export interface VillaSpecsResponse {
  capacity?: number;
  bedrooms?: number;
  bathrooms?: number;
  bed_configuration?: BedConfiguration[];
  pool?: VillaPool;
  property?: VillaProperty;
  amenities?: VillaAmenity[];
}

// Component prop types
export interface VillaComponentProps {
  villa: VillaDetail;
  loading?: boolean;
}

export interface VillaPricingProps extends VillaComponentProps {
  showAllPrices?: boolean;
  onTogglePrices?: () => void;
  onBookNow?: () => void;
}

export interface VillaAmenitiesProps extends VillaComponentProps {
  maxDisplay?: number;
}

export interface VillaLocationProps extends VillaComponentProps {
  googleMapsApiKey?: string;
}

export interface VillaHighlightsProps extends VillaComponentProps {
  type: 'advantages' | 'disadvantages';
}

// Hook types
export interface UseGalleryReturn {
  images: VillaImage[];
  categories: GalleryCategory[];
  featuredImages: VillaImage[];
  lightboxImages: LightboxImage[];
  getImagesByCategory: (categoryId: string) => VillaImage[];
  prepareImagesForLightbox: (images: VillaImage[]) => LightboxImage[];
}

export interface UseVillaDataReturn {
  calendar: VillaCalendar | null;
  specs: VillaSpecsResponse | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export interface UseViewportReturn {
  isDesktop: boolean;
  isMobile: boolean;
  width: number;
}

export interface UseScrollBehaviorReturn {
  scrollY: number;
  hasScrolled: boolean;
  showDock: boolean;
}
