// Homepage content data types
export interface HomepageButton {
  text: string;
  href: string;
}

export interface HeroSection {
  brandName: string;
  tagline: string;
  description: string;
  buttons: {
    villas: HomepageButton;
    calendar: HomepageButton;
  };
}

export interface VillaSection {
  headline: string;
  showFilters: boolean;
  useApiListing: boolean;
}

export interface AvailabilitySection {
  headline: string;
  description: string;
  searchButton: string;
  searchAction?: string;
}

export interface DiscountSection {
  headline: string;
  description: string;
}

export interface FeatureItem {
  id: number;
  title: string;
  description: string;
  icon: string;
}

export interface FeaturesSection {
  headline: string;
  items: FeatureItem[];
}

export interface FAQItem {
  id: number;
  question: string;
  // answer may be a string or array of strings (some locales may provide paragraphs)
  answer: string | string[];
}

export interface FAQSection {
  headline: string;
  items: FAQItem[];
}

export interface ContactInfo {
  office: {
    address: string;
    email: string;
    phone: string;
  };
  workingHours: {
    weekdays: string;
    weekend: string;
  };
  socialMedia: Array<{
    platform: string;
    url: string;
    handle: string;
  }>;
  bookingAdmins?: Array<{
    id: string;
    name: string;
    phone: string;
    whatsappUrl?: string;
  }>;
}

export interface AboutUsSection {
  headline: string;
  brandName: string;
  tagline: string;
  description: string;
  contact: ContactInfo;
}

export interface HomepageContent {
  hero: HeroSection;
  villaSection: VillaSection;
  availabilitySection: AvailabilitySection;
  discountSection: DiscountSection;
  features: FeaturesSection;
  faq: FAQSection;
  aboutUs: AboutUsSection;
}
