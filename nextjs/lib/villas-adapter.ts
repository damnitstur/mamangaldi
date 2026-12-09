export type PropertyCategoryId = string;

export interface RawPropertyTypeJson {
  id?: number;
  slug: string;
  name: string;
  description?: string;
  sort_order?: number;
  is_active?: boolean;
  property_count?: number;
}

export interface RawVillaGalleryImage {
  id?: number | string;
  title?: string;
  altText?: string;
  category?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  sizes?: {
    thumbnail?: string;
    medium?: string;
    high?: string;
    original?: string;
  };
}

export interface RawVillaDiscount {
  discount?: number;
  discount_type?: "percentage" | "fixed" | string;
  start_date?: string;
  end_date?: string;
  is_active?: boolean;
  label?: string;
}

/**
 * Bentuk mentah data villa dari JSON R2 (`json/index.json`) maupun API `/api/villas`.
 */
export interface RawVillaJson {
  id: string;
  numeric_id?: number;
  slug: string;
  name: string;
  description?: string;
  tentang_villa?: string;
  category?: string;
  property_type?: string;
  property_type_name?: string;
  capacity?: number;
  kapasitas?: number;
  max_capacity?: number;
  kapasitas_max?: number;
  recommended_guests?: number;
  bedrooms?: number;
  bedroom?: number;
  bathrooms?: number;
  bathroom?: number;
  isFeatured?: boolean;
  isActive?: boolean;
  rating?: string | number;
  review_count?: number;
  reviews_count?: number;
  thumbnail?: string;
  media?: {
    gallery?: string[];
    thumbnail?: string;
    cover_image?: {
      id?: number;
      title?: string;
      image_url?: string;
      category?: string;
    };
  };
  gallery_images?: RawVillaGalleryImage[];
  pricing?: {
    weekday?: number;
    friday?: number;
    weekend?: number;
    discounts?: RawVillaDiscount[];
  };
  price_weekday?: number;
  price_friday?: number;
  price_weekend?: number;
  harga_minggu_kamis?: number;
  discounts?: RawVillaDiscount[];
  diskon?: RawVillaDiscount[];
  private_pool?: boolean;
  pool_type?: string;
  ac?: boolean;
  ac_notes?: string;
  view_type?: string;
  pemandangan?: string;
  amenities?: Record<string, boolean | string>;
  custom_facilities?: string[];
  unavailable_dates?: string[];
  booked_dates?: string[];
}

export interface HeroCategoryItem {
  id: string;
  slug: string;
  label: string;
  title: string;
  subtitle: string;
  description: string;
  priceLabel: string;
  bedrooms: number;
  maxGuests: number;
  highlight: string;
  image: string;
  imageAlt: string;
  propertyType: PropertyCategoryId;
}

export interface PropertyItem {
  id: string;
  name: string;
  slug: string;
  image: string;
  rating: number;
  reviewCount: number;
  maxGuests: number;
  highlight: string;
  bedrooms: number;
  bathrooms: number;
  priceNumber: number;
  originalPrice?: string;
  price: string;
  propertyType: PropertyCategoryId;
  unavailableDates: string[];
}

export interface PropertyCategoryGroup {
  id: PropertyCategoryId;
  label: string;
  description?: string;
  items: PropertyItem[];
}

export const FALLBACK_HERO_IMAGE = "/images/villa-sample.png";
export const FALLBACK_CARD_IMAGE = "/images/property-sample.png";

/**
 * Fallback taxonomy minimal jika `json/property-types.json` dan API offline.
 */
export const FALLBACK_RAW_PROPERTY_TYPES: RawPropertyTypeJson[] = [
  {
    id: 1,
    slug: "villa",
    name: "Villa",
    description: "Villa privat dengan suasana sejuk dan fasilitas lengkap di Puncak.",
    sort_order: 1,
    is_active: true,
  },
  {
    id: 2,
    slug: "glamping",
    name: "Glamping",
    description: "Pengalaman berkemah mewah di alam terbuka pegunungan.",
    sort_order: 2,
    is_active: true,
  },
  {
    id: 3,
    slug: "home-stay",
    name: "Home Stay",
    description: "Penginapan hangat dan nyaman untuk keluarga maupun rombongan.",
    sort_order: 3,
    is_active: true,
  },
  {
    id: 4,
    slug: "resort",
    name: "Resort",
    description: "Resor dengan fasilitas rekreasi dan pemandangan alam luas.",
    sort_order: 4,
    is_active: true,
  },
];

/**
 * Fallback minimal berformat RawVillaJson bila JSON R2 & API backend sedang offline.
 */
export const FALLBACK_RAW_VILLAS: RawVillaJson[] = [
  {
    id: "bumi-ibu-1",
    slug: "bumi-ibu-1",
    name: "Bumi Ibu 1",
    property_type: "villa",
    description:
      "Villa modern minimalis bernuansa tropis dengan private pool di kawasan sejuk Puncak.",
    rating: "4.5",
    review_count: 80,
    capacity: 20,
    max_capacity: 20,
    bedrooms: 4,
    bathrooms: 4,
    private_pool: true,
    pool_type: "private",
    price_weekday: 1850000,
    price_friday: 3000000,
    price_weekend: 3850000,
    thumbnail: FALLBACK_HERO_IMAGE,
  },
];

export function normalizePropertyType(rawType?: string): PropertyCategoryId {
  const value = (rawType || "villa")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");
  if (value === "homestay" || value === "house") return "home-stay";
  return value || "villa";
}

export function formatRupiahPerNight(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return "Hubungi Admin";
  }
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `Rp. ${formatted}/night`;
}

export function resolveVillaImage(
  villa: RawVillaJson,
  preferredSize: "thumbnail" | "medium" | "high" = "medium",
  fallback: string = FALLBACK_HERO_IMAGE
): string {
  const firstGallery = villa.gallery_images?.[0];
  const candidate =
    firstGallery?.sizes?.[preferredSize] ||
    firstGallery?.sizes?.medium ||
    firstGallery?.thumbnailUrl ||
    firstGallery?.imageUrl ||
    villa.media?.cover_image?.image_url ||
    villa.thumbnail ||
    villa.media?.thumbnail ||
    villa.media?.gallery?.[0];

  return candidate && candidate.trim().length > 0 ? candidate : fallback;
}

function resolveHighlight(villa: RawVillaJson): string {
  if (
    villa.private_pool ||
    villa.pool_type === "private" ||
    villa.amenities?.private_pool
  ) {
    return "private pool";
  }
  if (villa.pool_type === "shared") {
    return "shared pool";
  }
  const view = (villa.view_type || villa.pemandangan || "").trim();
  if (view) return view.toLowerCase();
  if (villa.ac || villa.amenities?.ac) return "AC";
  return "villa puncak";
}

function resolvePricing(villa: RawVillaJson): {
  priceNumber: number;
  price: string;
  originalPrice?: string;
} {
  const basePrice = Number(
    villa.pricing?.weekday ??
      villa.price_weekday ??
      villa.harga_minggu_kamis ??
      villa.pricing?.friday ??
      villa.price_friday ??
      villa.pricing?.weekend ??
      villa.price_weekend ??
      0
  );

  if (!Number.isFinite(basePrice) || basePrice <= 0) {
    return { priceNumber: 0, price: formatRupiahPerNight(0) };
  }

  const rawDiscounts =
    villa.pricing?.discounts ?? villa.discounts ?? villa.diskon ?? [];
  const todayStr = new Date().toISOString().slice(0, 10);

  const activeDiscount = Array.isArray(rawDiscounts)
    ? rawDiscounts.find((d) => {
        if (!d || !d.discount || d.discount <= 0) return false;
        if (d.is_active === false) return false;
        if (d.start_date && todayStr < d.start_date.slice(0, 10)) return false;
        if (d.end_date && todayStr > d.end_date.slice(0, 10)) return false;
        return true;
      })
    : undefined;

  if (activeDiscount && activeDiscount.discount) {
    const discounted =
      activeDiscount.discount_type === "fixed"
        ? Math.max(0, basePrice - Number(activeDiscount.discount))
        : Math.max(
            0,
            Math.round(basePrice * (1 - Number(activeDiscount.discount) / 100))
          );

    if (discounted > 0 && discounted < basePrice) {
      return {
        priceNumber: discounted,
        originalPrice: formatRupiahPerNight(basePrice),
        price: formatRupiahPerNight(discounted),
      };
    }
  }

  return {
    priceNumber: basePrice,
    price: formatRupiahPerNight(basePrice),
  };
}

function resolveHeroSubtitle(
  bedrooms: number,
  maxGuests: number,
  highlight: string
): string {
  const parts: string[] = [];
  if (bedrooms > 0) parts.push(`${bedrooms} Kamar`);
  if (maxGuests > 0) parts.push(`Maks ${maxGuests} Tamu`);
  if (highlight) parts.push(highlight);
  return parts.join(" • ");
}

function formatVillaTitle(name: string, propertyType: PropertyCategoryId): string {
  const trimmed = name.trim();
  if (!trimmed) return "Villa Mamang Aldi";
  if (propertyType === "villa" && !/^villa\b/i.test(trimmed)) {
    return `Villa ${trimmed}`;
  }
  return trimmed;
}

export function adaptVillasToHeroItems(villas: RawVillaJson[]): HeroCategoryItem[] {
  const source = villas.length > 0 ? villas : FALLBACK_RAW_VILLAS;

  return source.map((villa) => {
    const propertyType = normalizePropertyType(villa.property_type || villa.category);
    const bedrooms = Number(villa.bedrooms ?? villa.bedroom ?? 1);
    const maxGuests = Number(
      villa.max_capacity ??
        villa.kapasitas_max ??
        villa.capacity ??
        villa.kapasitas ??
        2
    );
    const highlight = resolveHighlight(villa);
    const { price } = resolvePricing(villa);
    const displayName = formatVillaTitle(villa.name, propertyType);
    const rawDesc = (villa.description || villa.tentang_villa || "").trim();

    return {
      id: villa.slug || String(villa.id),
      slug: villa.slug || String(villa.id),
      label: displayName,
      title: displayName,
      subtitle: resolveHeroSubtitle(bedrooms, maxGuests, highlight),
      description:
        rawDesc ||
        `Penginapan nyaman berkapasitas hingga ${maxGuests} tamu di kawasan sejuk Puncak.`,
      priceLabel: price,
      bedrooms,
      maxGuests,
      highlight,
      image: resolveVillaImage(villa, "medium", FALLBACK_HERO_IMAGE),
      imageAlt: displayName,
      propertyType,
    };
  });
}

export function adaptVillaToPropertyItem(villa: RawVillaJson): PropertyItem {
  const propertyType = normalizePropertyType(villa.property_type || villa.category);
  const bedrooms = Number(villa.bedrooms ?? villa.bedroom ?? 1);
  const bathrooms = Number(villa.bathrooms ?? villa.bathroom ?? 1);
  const maxGuests = Number(
    villa.max_capacity ??
      villa.kapasitas_max ??
      villa.capacity ??
      villa.kapasitas ??
      2
  );
  const ratingNum = Number(villa.rating ?? 5);
  const reviewCount = Number(villa.review_count ?? villa.reviews_count ?? 0);
  const { priceNumber, price, originalPrice } = resolvePricing(villa);
  const unavailableDates = Array.isArray(villa.unavailable_dates)
    ? villa.unavailable_dates
    : Array.isArray(villa.booked_dates)
      ? villa.booked_dates
      : [];

  return {
    id: villa.slug || String(villa.id),
    slug: villa.slug || String(villa.id),
    name: formatVillaTitle(villa.name, propertyType),
    image: resolveVillaImage(villa, "medium", FALLBACK_CARD_IMAGE),
    rating: Number.isFinite(ratingNum) ? ratingNum : 5,
    reviewCount: Number.isFinite(reviewCount) ? reviewCount : 0,
    maxGuests,
    highlight: resolveHighlight(villa),
    bedrooms,
    bathrooms,
    priceNumber,
    originalPrice,
    price,
    propertyType,
    unavailableDates,
  };
}

/**
 * Mengelompokkan properti berdasarkan master taxonomy `property_types` dari JSON/API.
 * Kategori yang belum punya properti tetap ditampilkan (items: []) agar UI
 * menampilkan status "Segera hadir".
 */
export function adaptVillasToPropertyGroups(
  villas: RawVillaJson[],
  propertyTypes?: RawPropertyTypeJson[]
): PropertyCategoryGroup[] {
  const sourceVillas = villas.length > 0 ? villas : FALLBACK_RAW_VILLAS;
  const sourceTypes =
    propertyTypes && propertyTypes.length > 0
      ? propertyTypes
          .filter((t) => t.is_active !== false)
          .slice()
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      : FALLBACK_RAW_PROPERTY_TYPES;

  const buckets = new Map<PropertyCategoryId, PropertyItem[]>();

  for (const villa of sourceVillas) {
    const item = adaptVillaToPropertyItem(villa);
    const list = buckets.get(item.propertyType) ?? [];
    list.push(item);
    buckets.set(item.propertyType, list);
  }

  const seenSlugs = new Set<string>();
  const groups: PropertyCategoryGroup[] = sourceTypes.map((typeItem) => {
    const slug = normalizePropertyType(typeItem.slug);
    seenSlugs.add(slug);
    return {
      id: slug,
      label: typeItem.name.toUpperCase(),
      description: typeItem.description || "",
      items: buckets.get(slug) ?? [],
    };
  });

  // Jika ada properti dengan tipe di luar master taxonomy, tetap sertakan di akhir
  for (const [slug, items] of buckets.entries()) {
    if (!seenSlugs.has(slug)) {
      groups.push({
        id: slug,
        label: slug.replace(/-/g, " ").toUpperCase(),
        description: "",
        items,
      });
    }
  }

  return groups;
}
