import localReviewsData from "@/app/data/reviews.json";
import localVillasFallback from "@/app/data/villas-fallback.json";
import localPropertyTypesFallback from "@/app/data/property-types-fallback.json";
import {
  FALLBACK_RAW_PROPERTY_TYPES,
  FALLBACK_RAW_VILLAS,
  adaptVillasToHeroItems,
  adaptVillasToPropertyGroups,
  type HeroCategoryItem,
  type PropertyCategoryGroup,
  type RawPropertyTypeJson,
  type RawVillaJson,
} from "@/lib/villas-adapter";
import {
  adaptVillaDetail,
  type RawVillaDetailJson,
  type VillaDetail,
} from "@/lib/villa-detail-adapter";

function getStorageJsonUrl(filePath: string): string | null {
  const storageBase = (process.env.NEXT_PUBLIC_STORAGE_URL || "").replace(
    /\/$/,
    ""
  );
  if (!storageBase) return null;
  return `${storageBase}/${filePath.replace(/^\//, "")}`;
}

function getBackendApiCandidates(): string[] {
  const candidates = [
    process.env.INTERNAL_API_BASE_URL,
    process.env.NEXT_PUBLIC_API_BASE_URL,
    "https://api.mamangaldi.com/api",
  ]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => v.replace(/\/$/, ""));

  return Array.from(new Set(candidates));
}

async function fetchJsonSafe<T>(url: string, tags: string[]): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      next: { revalidate: 60, tags },
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function getLocalFallbackVillas(): RawVillaDetailJson[] {
  if (Array.isArray(localVillasFallback) && localVillasFallback.length > 0) {
    return localVillasFallback as unknown as RawVillaDetailJson[];
  }
  return FALLBACK_RAW_VILLAS as RawVillaDetailJson[];
}

function getLocalFallbackPropertyTypes(): RawPropertyTypeJson[] {
  if (
    Array.isArray(localPropertyTypesFallback) &&
    localPropertyTypesFallback.length > 0
  ) {
    return localPropertyTypesFallback as RawPropertyTypeJson[];
  }
  return FALLBACK_RAW_PROPERTY_TYPES;
}

/**
 * Mengambil master taxonomy tipe properti:
 * 1. Static JSON R2 (`json/property-types.json`)
 * 2. Fallback Backend API (internal / public `/api/property-types`)
 * 3. Fallback JSON lokal (`app/data/property-types-fallback.json`)
 */
export async function fetchRawPropertyTypesJson(): Promise<
  RawPropertyTypeJson[]
> {
  const r2Url = getStorageJsonUrl("json/property-types.json");
  if (r2Url) {
    const r2Data = await fetchJsonSafe<RawPropertyTypeJson[]>(r2Url, [
      "property-types",
      "r2-json",
    ]);
    if (Array.isArray(r2Data) && r2Data.length > 0) {
      return r2Data;
    }
  }

  for (const apiBase of getBackendApiCandidates()) {
    const apiPayload = await fetchJsonSafe<
      { data?: RawPropertyTypeJson[] } | RawPropertyTypeJson[]
    >(`${apiBase}/property-types`, ["property-types"]);

    if (Array.isArray(apiPayload) && apiPayload.length > 0) {
      return apiPayload;
    }
    if (
      apiPayload &&
      !Array.isArray(apiPayload) &&
      Array.isArray(apiPayload.data) &&
      apiPayload.data.length > 0
    ) {
      return apiPayload.data;
    }
  }

  return getLocalFallbackPropertyTypes();
}

/**
 * Mengambil data villa mentah dari sumber JSON:
 * 1. Static JSON di Cloudflare R2 (`json/index.json`)
 * 2. Fallback ke Backend API (internal / public `/api/villas`)
 * 3. Fallback JSON lokal lengkap 5 villa (`app/data/villas-fallback.json`)
 */
export async function fetchRawVillasJson(): Promise<RawVillaDetailJson[]> {
  const r2Url = getStorageJsonUrl("json/index.json");
  if (r2Url) {
    const r2Data = await fetchJsonSafe<RawVillaDetailJson[]>(r2Url, [
      "villas",
      "r2-json",
    ]);
    if (Array.isArray(r2Data) && r2Data.length > 0) {
      return r2Data;
    }
  }

  for (const apiBase of getBackendApiCandidates()) {
    const apiPayload = await fetchJsonSafe<
      { data?: RawVillaDetailJson[] } | RawVillaDetailJson[]
    >(`${apiBase}/villas`, ["villas"]);
    if (Array.isArray(apiPayload) && apiPayload.length > 0) {
      return apiPayload;
    }
    if (
      apiPayload &&
      !Array.isArray(apiPayload) &&
      Array.isArray(apiPayload.data) &&
      apiPayload.data.length > 0
    ) {
      return apiPayload.data;
    }
  }

  return getLocalFallbackVillas();
}

export interface HomeReviewItem {
  id: string;
  authorName: string;
  villaName: string;
  villaSlug: string | null;
  rating: number;
  text: string;
  dateLabel: string;
  reviewUrl: string | null;
}

export interface HomeReviewsSummary {
  averageRating: number;
  totalReviews: number;
  villaCount: number;
  items: HomeReviewItem[];
}

interface RawGlobalReview {
  title?: string;
  stars?: number;
  rating?: number;
  name?: string;
  author_name?: string;
  text?: string;
  review_text?: string;
  publishAt?: string;
  review_date?: string;
  reviewUrl?: string;
  review_url?: string;
}

function cleanReviewText(raw?: string): string {
  if (!raw) return "";
  return raw
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchHomeReviews(
  rawVillas: RawVillaJson[]
): Promise<HomeReviewsSummary> {
  const r2Url = getStorageJsonUrl("json/reviews.json");
  let rawReviews: RawGlobalReview[] = [];

  if (r2Url) {
    const r2Data = await fetchJsonSafe<RawGlobalReview[]>(r2Url, [
      "reviews",
      "r2-json",
    ]);
    if (Array.isArray(r2Data) && r2Data.length > 0) {
      rawReviews = r2Data;
    }
  }

  if (rawReviews.length === 0 && Array.isArray(localReviewsData)) {
    rawReviews = localReviewsData as RawGlobalReview[];
  }

  const slugByName = new Map<string, string>();
  for (const v of rawVillas) {
    slugByName.set(v.name.trim().toLowerCase(), v.slug);
    slugByName.set(`villa ${v.name.trim().toLowerCase()}`, v.slug);
  }

  const items: HomeReviewItem[] = rawReviews
    .map((rev, idx) => {
      const villaName = (rev.title || "Villa Mamang Aldi").trim();
      const text = cleanReviewText(rev.text || rev.review_text);
      const slug = slugByName.get(villaName.toLowerCase()) || null;
      return {
        id: `rev-${idx}`,
        authorName: (rev.name || rev.author_name || "Tamu Google Maps").trim(),
        villaName: /^villa\b/i.test(villaName) ? villaName : `Villa ${villaName}`,
        villaSlug: slug,
        rating: Number(rev.stars ?? rev.rating ?? 5),
        text,
        dateLabel: (rev.publishAt || rev.review_date || "").trim(),
        reviewUrl: rev.reviewUrl || rev.review_url || null,
      };
    })
    .filter((item) => item.text.length >= 12)
    .slice(0, 9);

  const ratings = rawVillas
    .map((v) => Number(v.rating ?? 0))
    .filter((n) => Number.isFinite(n) && n > 0);
  const averageRating =
    ratings.length > 0
      ? Number(
          (ratings.reduce((acc, n) => acc + n, 0) / ratings.length).toFixed(1)
        )
      : 4.6;

  const totalReviews = rawVillas.reduce(
    (sum, v) => sum + Number(v.review_count ?? v.reviews_count ?? 0),
    0
  );

  return {
    averageRating,
    totalReviews: totalReviews || items.length,
    villaCount: rawVillas.length,
    items,
  };
}

export async function getHomeShowcaseData(): Promise<{
  heroItems: HeroCategoryItem[];
  propertyGroups: PropertyCategoryGroup[];
  reviewsSummary: HomeReviewsSummary;
}> {
  const [rawVillas, rawPropertyTypes] = await Promise.all([
    fetchRawVillasJson(),
    fetchRawPropertyTypesJson(),
  ]);

  const reviewsSummary = await fetchHomeReviews(rawVillas);

  return {
    heroItems: adaptVillasToHeroItems(rawVillas),
    propertyGroups: adaptVillasToPropertyGroups(rawVillas, rawPropertyTypes),
    reviewsSummary,
  };
}

/**
 * Mengambil detail 1 villa dari sumber JSON:
 * 1. Static JSON R2 (`json/{slug}.json`)
 * 2. Fallback Backend API (internal / public `/api/villas/{slug}`)
 * 3. Fallback dari daftar index / JSON fallback lokal
 */
export async function fetchRawVillaDetailJson(
  slug: string
): Promise<RawVillaDetailJson | null> {
  const cleanSlug = encodeURIComponent(slug.trim());
  if (!cleanSlug) return null;

  const r2Url = getStorageJsonUrl(`json/${cleanSlug}.json`);
  if (r2Url) {
    const r2Data = await fetchJsonSafe<RawVillaDetailJson>(r2Url, [
      "villas",
      `villa-${slug}`,
      "r2-json",
    ]);
    if (r2Data && r2Data.slug) {
      return r2Data;
    }
  }

  for (const apiBase of getBackendApiCandidates()) {
    const apiPayload = await fetchJsonSafe<
      { data?: RawVillaDetailJson } | RawVillaDetailJson
    >(`${apiBase}/villas/${cleanSlug}`, ["villas", `villa-${slug}`]);

    if (apiPayload) {
      if ("data" in apiPayload && apiPayload.data && apiPayload.data.slug) {
        return apiPayload.data;
      }
      if ("slug" in apiPayload && apiPayload.slug) {
        return apiPayload as RawVillaDetailJson;
      }
    }
  }

  const list = await fetchRawVillasJson();
  const match = list.find((v) => v.slug === slug || v.id === slug);
  return match ?? null;
}

export async function getVillaDetailData(
  slug: string
): Promise<VillaDetail | null> {
  const raw = await fetchRawVillaDetailJson(slug);
  if (!raw) return null;
  return adaptVillaDetail(raw);
}

export async function getAllVillaDetails(): Promise<VillaDetail[]> {
  const rawVillas = await fetchRawVillasJson();
  return rawVillas.map((v) => adaptVillaDetail(v));
}
