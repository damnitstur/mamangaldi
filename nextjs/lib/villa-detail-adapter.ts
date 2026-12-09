import {
  formatRupiahPerNight,
  normalizePropertyType,
  resolveVillaImage,
  type PropertyCategoryId,
  type RawVillaJson,
} from "@/lib/villas-adapter";

export interface RawVillaRoom {
  id?: number;
  name?: string;
  floor?: number;
  capacity?: number;
  bathroom_type?: string | null;
  bathroomType?: string | null;
  notes?: string | null;
  beds?: Array<{
    type?: string;
    bed_type?: string;
    quantity?: number;
    count?: number;
    size?: string | null;
  }>;
}

export interface RawVillaReview {
  id?: number;
  author_name?: string;
  name?: string;
  author_photo_url?: string | null;
  rating?: number;
  stars?: number;
  review_text?: string;
  text?: string;
  review_date?: string | null;
  review_url?: string | null;
}

export interface RawVillaFaq {
  id?: number;
  question?: string;
  answer?: string;
  sort_order?: number;
}

export interface RawVillaDetailJson extends RawVillaJson {
  reviews?: RawVillaReview[];
  rooms?: RawVillaRoom[];
  room_configurations?: RawVillaRoom[];
  faqs?: RawVillaFaq[];
  kelebihan?: Array<string | { advantage?: string }>;
  kekurangan?: Array<string | { disadvantage?: string }>;
  seo_title?: string | null;
  seo_description?: string | null;
  house_rules?: string | null;
  cancellation_policy?: string | null;
  additional?: string | null;
  additional_notes?: string | null;
  checkin_time?: string | null;
  checkout_time?: string | null;
  alamat?: string | null;
  address?: string | null;
  maps_url?: string | null;
  gmaps_url?: string | null;
  maps_text?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  dari_jalan_utama?: string | null;
  distance_from_main_road?: string | null;
  parkir?: string | null;
  parking?: string | null;
  parkir_mobil?: number | null;
  parking_cars?: number | null;
  parkir_motor?: number | null;
  parking_motorcycles?: number | null;
  pool_length?: string | number | null;
  pool_width?: string | number | null;
  pool_depth_shallow?: string | number | null;
  pool_depth_deep?: string | number | null;
  pool_rules?: string | null;
  luas_total?: string | number | null;
  total_area?: string | number | null;
  jumlah_bangunan?: string | number | null;
  building_count?: string | number | null;
  jumlah_lantai?: string | number | null;
  floor_count?: string | number | null;
  extra_bed_capacity?: number | null;
  max_extrabed?: number | null;
  extra_bed_fee?: number | null;
  biaya_extrabed?: number | null;
  wifi?: boolean;
  kitchen_set?: boolean;
  karaoke?: boolean;
  water_heater?: boolean;
  alat_bbq?: boolean;
  biliard?: boolean;
  tenis?: boolean;
  gathering_space?: boolean;
  playground?: boolean;
  floaties?: boolean;
  smart_tv?: boolean;
  rooftop?: boolean;
  mountain_view?: boolean;
  custom_amenities?: string[];
  location?: {
    area?: string;
    city?: string;
    regency?: string;
    address?: string;
    maps_url?: string;
    gmaps_url?: string;
    latitude?: string | null;
    longitude?: string | null;
    dari_jalan_utama?: string;
    parkir?: string;
    parking_cars?: number;
    parking_motorcycles?: number;
    pemandangan?: string;
  };
  pool?: {
    type?: string;
    length?: string | null;
    width?: string | null;
    depth_shallow?: string | null;
    depth_deep?: string | null;
    rules?: string;
  };
  operational?: {
    checkin_time?: string;
    checkout_time?: string;
  };
  rules?: {
    house_rules?: string | null;
    cancellation_policy?: string | null;
    additional_notes?: string | null;
  };
}

export interface VillaGalleryPhoto {
  id: string;
  url: string;
  thumbnailUrl: string;
  alt: string;
  category: string;
}

export interface VillaFacilityItem {
  key: string;
  label: string;
  note?: string;
  isCustom?: boolean;
}

export interface VillaHighlightItem {
  id: string;
  icon: "sparkles" | "pool" | "location" | "award" | "shield";
  title: string;
  description: string;
  quote?: string;
}

export interface VillaRoomDetail {
  id: string;
  name: string;
  floor: number;
  capacity: number;
  bathroomType: "ensuite" | "shared" | null;
  notes: string;
  beds: Array<{ type: string; quantity: number; size: string }>;
}

export interface VillaReviewDetail {
  id: string;
  authorName: string;
  authorPhotoUrl: string | null;
  rating: number;
  text: string;
  dateLabel: string;
  reviewUrl: string | null;
}

export interface VillaDetail {
  id: string;
  slug: string;
  name: string;
  propertyType: PropertyCategoryId;
  propertyTypeLabel: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  coverImage: string | null;
  gallery: VillaGalleryPhoto[];
  rating: number;
  ratingLabel: string;
  reviewCount: number;
  pricing: {
    weekday: number;
    friday: number;
    weekend: number;
    startingPrice: number;
    startingPriceLabel: string;
    startingPriceCompact: string;
  };
  specs: {
    bedrooms: number;
    bathrooms: number;
    capacity: number;
    recommendedGuests: number;
    maxGuests: number;
    extraBedCapacity: number;
    extraBedFee: number;
    totalArea: string;
    floorCount: number;
    buildingCount: number;
  };
  pool: {
    type: string;
    length: string;
    width: string;
    depthShallow: string;
    depthDeep: string;
    rules: string;
  };
  location: {
    address: string;
    city: string;
    mapsUrl: string;
    latitude: string;
    longitude: string;
    distanceFromMainRoad: string;
    parking: string;
    parkingCars: number;
    viewType: string;
  };
  operations: {
    checkinTime: string;
    checkoutTime: string;
    houseRules: string[];
    cancellationPolicy: string[];
    additionalNotes: string;
  };
  facilities: VillaFacilityItem[];
  highlights: VillaHighlightItem[];
  pros: string[];
  cons: string[];
  rooms: VillaRoomDetail[];
  reviews: VillaReviewDetail[];
  faqs: Array<{ id: string; question: string; answer: string }>;
  unavailableDates: string[];
}

const STANDARD_FACILITY_DEFS: Array<{ key: string; label: string }> = [
  { key: "private_pool", label: "Private Pool" },
  { key: "wifi", label: "Wi-Fi Gratis" },
  { key: "ac", label: "AC (Air Conditioner)" },
  { key: "water_heater", label: "Water Heater" },
  { key: "kitchen_set", label: "Dapur & Kitchen Set" },
  { key: "smart_tv", label: "Smart TV" },
  { key: "karaoke", label: "Karaoke Set" },
  { key: "alat_bbq", label: "Alat BBQ" },
  { key: "biliard", label: "Meja Biliar" },
  { key: "gathering_space", label: "Area Kumpul Luas" },
  { key: "playground", label: "Playground Anak" },
  { key: "tenis", label: "Tenis Meja" },
  { key: "rooftop", label: "Area Rooftop" },
  { key: "mountain_view", label: "View Pegunungan" },
];

export function formatRupiahNumber(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "Hubungi Admin";
  return `Rp ${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount))}`;
}

function getRatingLabel(rating: number): string {
  if (rating >= 4.7) return "Luar Biasa";
  if (rating >= 4.4) return "Sangat Bagus";
  if (rating >= 4.0) return "Bagus";
  return "Nyaman";
}

function normalizeDisplayName(name: string, type: PropertyCategoryId): string {
  const trimmed = name.trim();
  if (!trimmed) return "Villa Mamang Aldi";
  if (type === "villa" && !/^villa\b/i.test(trimmed)) {
    return `Villa ${trimmed}`;
  }
  return trimmed;
}

function splitPolicyLines(raw?: string | null): string[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/\r?\n|,/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function normalizeProsCons(
  list: Array<string | { advantage?: string; disadvantage?: string }> | undefined,
  field: "advantage" | "disadvantage"
): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        const v = item[field];
        return typeof v === "string" ? v.trim() : "";
      }
      return "";
    })
    .filter(Boolean);
}

function formatCategoryLabel(rawCat?: string): string {
  const value = (rawCat || "umum").trim().toLowerCase();
  const labels: Record<string, string> = {
    pool: "Kolam Renang",
    bedroom: "Kamar Tidur",
    bathroom: "Kamar Mandi",
    living: "Ruang Keluarga",
    kitchen: "Dapur",
    exterior: "Eksterior",
    view: "Pemandangan",
    facility: "Fasilitas",
  };
  return labels[value] || value.replace(/[-_]+/g, " ");
}

export function adaptVillaDetail(raw: RawVillaDetailJson): VillaDetail {
  const propertyType = normalizePropertyType(raw.property_type || raw.category);
  const name = normalizeDisplayName(raw.name, propertyType);
  const propertyTypeLabel =
    raw.property_type_name?.trim() ||
    propertyType.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const description = (raw.description || raw.tentang_villa || "").trim();
  const ratingNum = Number(raw.rating ?? 4.5);
  const rating = Number.isFinite(ratingNum) && ratingNum > 0 ? ratingNum : 4.5;
  const reviewCount = Number(raw.review_count ?? raw.reviews_count ?? 0);

  // Gallery photos
  const gallery: VillaGalleryPhoto[] = [];
  if (Array.isArray(raw.gallery_images) && raw.gallery_images.length > 0) {
    raw.gallery_images.forEach((img, idx) => {
      const url =
        img.sizes?.high || img.imageUrl || img.sizes?.medium || img.thumbnailUrl || "";
      const thumbnailUrl =
        img.sizes?.medium || img.sizes?.thumbnail || img.thumbnailUrl || url;
      if (!url) return;
      gallery.push({
        id: String(img.id ?? idx),
        url,
        thumbnailUrl,
        alt: img.altText || img.title || `${name} - Foto ${idx + 1}`,
        category: formatCategoryLabel(img.category),
      });
    });
  } else if (Array.isArray(raw.media?.gallery) && raw.media.gallery.length > 0) {
    raw.media.gallery.forEach((url, idx) => {
      if (!url) return;
      gallery.push({
        id: `media-${idx}`,
        url,
        thumbnailUrl: url,
        alt: `${name} - Foto ${idx + 1}`,
        category: "Galeri",
      });
    });
  }

  const coverImage =
    gallery[0]?.url || resolveVillaImage(raw, "high");

  // Pricing
  const weekday = Number(raw.pricing?.weekday ?? raw.price_weekday ?? raw.harga_minggu_kamis ?? 0);
  const friday = Number(raw.pricing?.friday ?? raw.price_friday ?? 0);
  const weekend = Number(raw.pricing?.weekend ?? raw.price_weekend ?? 0);
  const positivePrices = [weekday, friday, weekend].filter((p) => p > 0);
  const startingPrice = positivePrices.length > 0 ? Math.min(...positivePrices) : 0;

  // Specs
  const bedrooms = Number(raw.bedrooms ?? raw.bedroom ?? 1);
  const bathrooms = Number(raw.bathrooms ?? raw.bathroom ?? 1);
  const capacity = Number(raw.capacity ?? raw.kapasitas ?? 2);
  const maxGuests = Number(raw.max_capacity ?? raw.kapasitas_max ?? capacity);
  const recommendedGuests = Number(raw.recommended_guests ?? capacity);
  const extraBedCapacity = Number(raw.extra_bed_capacity ?? raw.max_extrabed ?? 0);
  const extraBedFee = Number(raw.extra_bed_fee ?? raw.biaya_extrabed ?? 0);

  // Pool
  const poolType = raw.pool?.type || raw.pool_type || (raw.private_pool ? "private" : "none");
  const poolLength = String(raw.pool?.length ?? raw.pool_length ?? "").replace(/\.00$/, "");
  const poolWidth = String(raw.pool?.width ?? raw.pool_width ?? "").replace(/\.00$/, "");
  const poolDepthShallow = String(raw.pool?.depth_shallow ?? raw.pool_depth_shallow ?? "");
  const poolDepthDeep = String(raw.pool?.depth_deep ?? raw.pool_depth_deep ?? "");
  const poolRules = (raw.pool?.rules || raw.pool_rules || "").trim();

  // Location
  const address = (raw.alamat || raw.address || raw.location?.address || "Kawasan Puncak, Bogor, Jawa Barat").trim();
  const city = (raw.location?.city || "Puncak, Bogor").trim();
  const latitude = String(raw.latitude ?? raw.location?.latitude ?? "").trim();
  const longitude = String(raw.longitude ?? raw.location?.longitude ?? "").trim();
  const mapsUrl =
    (raw.maps_url || raw.gmaps_url || raw.location?.maps_url || raw.location?.gmaps_url || "").trim() ||
    (latitude && longitude
      ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
      : "");
  const distanceFromMainRoad = (
    raw.dari_jalan_utama ||
    raw.distance_from_main_road ||
    raw.location?.dari_jalan_utama ||
    ""
  ).trim();
  const parking = (raw.parkir || raw.parking || raw.location?.parkir || "").trim();
  const parkingCars = Number(raw.parkir_mobil ?? raw.parking_cars ?? raw.location?.parking_cars ?? 0);
  const viewType = (raw.view_type || raw.pemandangan || raw.location?.pemandangan || "").trim();

  // Facilities
  const facilities: VillaFacilityItem[] = [];
  const rawAny = raw as Record<string, any>;
  for (const def of STANDARD_FACILITY_DEFS) {
    const enabled = Boolean(rawAny[def.key] || raw.amenities?.[def.key]);
    if (!enabled) continue;
    facilities.push({
      key: def.key,
      label: def.label,
      note: def.key === "ac" && raw.ac_notes ? raw.ac_notes.trim() : undefined,
    });
  }

  const customList = Array.isArray(raw.custom_facilities)
    ? raw.custom_facilities
    : Array.isArray(raw.custom_amenities)
      ? raw.custom_amenities
      : [];
  customList.forEach((entry, idx) => {
    const clean = String(entry || "").trim();
    if (!clean) return;
    facilities.push({
      key: `custom-${idx}`,
      label: clean,
      isCustom: true,
    });
  });

  // Pros & Cons
  const pros = normalizeProsCons(raw.kelebihan, "advantage");
  const cons = normalizeProsCons(raw.kekurangan, "disadvantage");

  // Reviews
  const reviews: VillaReviewDetail[] = (Array.isArray(raw.reviews) ? raw.reviews : []).map(
    (rev, idx) => ({
      id: String(rev.id ?? idx),
      authorName: (rev.author_name || rev.name || "Tamu Google Maps").trim(),
      authorPhotoUrl: rev.author_photo_url || null,
      rating: Number(rev.rating ?? rev.stars ?? 5),
      text: (rev.review_text || rev.text || "").replace(/<br\s*\/?>/gi, " ").trim(),
      dateLabel: (rev.review_date || "").trim(),
      reviewUrl: rev.review_url || null,
    })
  );

  const nonEmptyQuotes = reviews.filter((r) => r.text.length > 0).map((r) => r.text);

  // Sorotan (Highlights) — dibangun dari kelebihan asli + spek utama villa
  const highlights: VillaHighlightItem[] = [];
  if (pros.length > 0) {
    const icons: VillaHighlightItem["icon"][] = [
      "sparkles",
      "pool",
      "location",
      "award",
      "shield",
    ];
    pros.slice(0, 5).forEach((pro, idx) => {
      const capitalized = pro.charAt(0).toUpperCase() + pro.slice(1);
      highlights.push({
        id: `pro-${idx}`,
        icon: icons[idx % icons.length],
        title: capitalized,
        description:
          idx === 0 && viewType
            ? `Suasana sejuk dengan pemandangan ${viewType} di kawasan ${city}.`
            : idx === 1 && poolType === "private"
              ? `Dilengkapi private pool${poolLength && poolWidth ? ` ukuran ${poolLength}x${poolWidth}m` : ""} khusus untuk rombongan Anda.`
              : `Salah satu keunggulan utama yang paling disukai tamu di ${name}.`,
        quote: nonEmptyQuotes[idx]
          ? nonEmptyQuotes[idx].slice(0, 110) + (nonEmptyQuotes[idx].length > 110 ? "..." : "")
          : undefined,
      });
    });
  } else {
    if (poolType === "private") {
      highlights.push({
        id: "hl-pool",
        icon: "pool",
        title: "Private Pool Eksklusif",
        description: `Kolam renang pribadi${poolLength && poolWidth ? ` (${poolLength}×${poolWidth} m)` : ""} hanya untuk tamu yang menginap.`,
      });
    }
    highlights.push({
      id: "hl-capacity",
      icon: "award",
      title: `Cocok untuk Rombongan hingga ${maxGuests} Tamu`,
      description: `${bedrooms} kamar tidur & ${bathrooms} kamar mandi untuk kenyamanan keluarga atau gathering.`,
    });
    if (distanceFromMainRoad || parking) {
      highlights.push({
        id: "hl-location",
        icon: "location",
        title: "Akses & Parkir Nyaman",
        description: [
          distanceFromMainRoad ? `Jarak ${distanceFromMainRoad} dari jalan utama` : "",
          parking ? `Area parkir ${parking}` : "",
        ]
          .filter(Boolean)
          .join(" • "),
      });
    }
  }

  // Rooms
  const rawRooms = Array.isArray(raw.rooms)
    ? raw.rooms
    : Array.isArray(raw.room_configurations)
      ? raw.room_configurations
      : [];
  const rooms: VillaRoomDetail[] = rawRooms.map((r, idx) => {
    const bt = (r.bathroom_type || r.bathroomType || "").toLowerCase();
    return {
      id: String(r.id ?? idx),
      name: (r.name || `Kamar ${idx + 1}`).trim(),
      floor: Number(r.floor || 1),
      capacity: Number(r.capacity || 2),
      bathroomType: bt === "ensuite" ? "ensuite" : bt === "shared" ? "shared" : null,
      notes: (r.notes || "").trim(),
      beds: Array.isArray(r.beds)
        ? r.beds.map((b) => ({
            type: (b.bed_type || b.type || "Double").trim(),
            quantity: Number(b.quantity || b.count || 1),
            size: (b.size || "").trim(),
          }))
        : [],
    };
  });

  // FAQs
  const faqs = (Array.isArray(raw.faqs) ? raw.faqs : [])
    .filter((f) => f && f.question?.trim() && f.answer?.trim())
    .map((f, idx) => ({
      id: String(f.id ?? idx),
      question: f.question!.trim(),
      answer: f.answer!.trim(),
    }));

  // Operations & rules
  const checkinTime = raw.checkin_time || raw.operational?.checkin_time || "14:00";
  const checkoutTime = raw.checkout_time || raw.operational?.checkout_time || "12:00";
  const houseRules = splitPolicyLines(raw.house_rules || raw.rules?.house_rules);
  const cancellationPolicy = splitPolicyLines(
    raw.cancellation_policy || raw.rules?.cancellation_policy
  );
  const additionalNotes = (
    raw.additional ||
    raw.additional_notes ||
    raw.rules?.additional_notes ||
    ""
  ).trim();

  // Unavailable dates
  const unavailableDates = Array.isArray(raw.unavailable_dates)
    ? raw.unavailable_dates
    : Array.isArray(raw.booked_dates)
      ? raw.booked_dates
      : [];

  return {
    id: raw.slug || String(raw.id),
    slug: raw.slug || String(raw.id),
    name,
    propertyType,
    propertyTypeLabel,
    description:
      description ||
      `${name} menawarkan penginapan nyaman berkapasitas hingga ${maxGuests} tamu dengan ${bedrooms} kamar tidur di kawasan sejuk ${city}.`,
    seoTitle: raw.seo_title?.trim() || `${name} — Mamang Aldi Puncak`,
    seoDescription:
      raw.seo_description?.trim() ||
      description ||
      `Sewa ${name} di Puncak Bogor. ${bedrooms} kamar tidur, kapasitas ${maxGuests} tamu, mulai ${formatRupiahNumber(startingPrice)}/malam.`,
    coverImage,
    gallery,
    rating,
    ratingLabel: getRatingLabel(rating),
    reviewCount,
    pricing: {
      weekday,
      friday,
      weekend,
      startingPrice,
      startingPriceLabel: formatRupiahPerNight(startingPrice),
      startingPriceCompact: formatRupiahNumber(startingPrice),
    },
    specs: {
      bedrooms,
      bathrooms,
      capacity,
      recommendedGuests,
      maxGuests,
      extraBedCapacity,
      extraBedFee,
      totalArea: String(raw.luas_total ?? raw.total_area ?? "").replace(/\.00$/, ""),
      floorCount: Number(raw.jumlah_lantai ?? raw.floor_count ?? 1),
      buildingCount: Number(raw.jumlah_bangunan ?? raw.building_count ?? 1),
    },
    pool: {
      type: poolType,
      length: poolLength,
      width: poolWidth,
      depthShallow: poolDepthShallow,
      depthDeep: poolDepthDeep,
      rules: poolRules,
    },
    location: {
      address,
      city,
      mapsUrl,
      latitude,
      longitude,
      distanceFromMainRoad,
      parking,
      parkingCars,
      viewType,
    },
    operations: {
      checkinTime,
      checkoutTime,
      houseRules,
      cancellationPolicy,
      additionalNotes,
    },
    facilities,
    highlights,
    pros,
    cons,
    rooms,
    reviews,
    faqs,
    unavailableDates,
  };
}
