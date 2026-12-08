// Components
export { default as VillaHeader } from './VillaHeader';
export { default as ImageGallery } from './ImageGallery';
export { default as VillaSpecsComponent } from './VillaSpecs';
export { default as VillaPricingComponent } from './VillaPricing';
export { VillaAmenities } from './VillaAmenities';
export { VillaLocation } from './VillaLocation';
export { VillaDescription } from './VillaDescription';
export { VillaPoolDetails } from './VillaPoolDetails';
export { VillaHighlights } from './VillaHighlights';
export { VillaBedConfiguration } from './VillaBedConfiguration';
export { VillaPropertyDetails } from './VillaPropertyDetails';
export { GalleryDialog } from './GalleryDialog';
export { VillaLightbox } from './VillaLightbox';
export { MobileDock } from './MobileDock';
export { VillaContact } from './VillaContact';
export { VillaOperations } from './VillaOperations';
export { VillaHouseRules } from './VillaHouseRules';
export { VillaParking } from './VillaParking';
export { VillaFaq } from './VillaFaq';
export { VillaReviews } from './VillaReviews';
export { VillaRooms } from './VillaRooms';
export { VillaCapacityDetail } from './VillaCapacityDetail';
export { default as VillaBookingForm } from './VillaBookingForm';

// Hooks
export { default as useGallery } from '../hooks/useGallery';
export { useViewport, useScrollBehavior } from '../hooks/useViewport';
export { useVillaData } from '../hooks/useVillaData';
export type { VillaPricing, VillaSpecs, VillaCalendar } from '../types/villa';

// Utils
export { formatCurrency, formatPrice, formatDate, getImageUrl, copyToClipboard, shareVilla } from '../utils/formatters';