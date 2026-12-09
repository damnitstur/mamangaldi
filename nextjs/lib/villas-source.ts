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
  const storageBase = (process.env.NEXT_PUBLIC_STORAGE_URL || "").replace(/\/$/, "");
  if (!storageBase) return null;
  return `${storageBase}/${filePath.replace(/^\//, "")}`;
}

function getBackendApiBase(): string {
  return (
    process.env.INTERNAL_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://127.0.0.1:4006/api"
  ).replace(/\/$/, "");
}

async function fetchJsonSafe<T>(url: string, tags: string[]): Promise<T | null> {
  try {
    const res = await fetch(url, {
      next: { revalidate: 60, tags },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Mengambil master taxonomy tipe properti:
 * 1. Static JSON R2 (`json/property-types.json`)
 * 2. Fallback Backend API (`/api/property-types`)
 * 3. Fallback lokal minimal
 */
export async function fetchRawPropertyTypesJson(): Promise<RawPropertyTypeJson[]> {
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

  const apiPayload = await fetchJsonSafe<
    { data?: RawPropertyTypeJson[] } | RawPropertyTypeJson[]
  >(`${getBackendApiBase()}/property-types`, ["property-types"]);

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

  return FALLBACK_RAW_PROPERTY_TYPES;
}

/**
 * Mengambil data villa mentah dari sumber JSON:
 * 1. Static JSON di Cloudflare R2 (`json/index.json`)
 * 2. Fallback ke Backend API (`/api/villas`)
 * 3. Fallback minimal lokal agar halaman tetap render saat offline
 */
export async function fetchRawVillasJson(): Promise<RawVillaJson[]> {
  const r2Url = getStorageJsonUrl("json/index.json");
  if (r2Url) {
    const r2Data = await fetchJsonSafe<RawVillaJson[]>(r2Url, ["villas", "r2-json"]);
    if (Array.isArray(r2Data) && r2Data.length > 0) {
      return r2Data;
    }
  }

  const apiPayload = await fetchJsonSafe<{ data?: RawVillaJson[] } | RawVillaJson[]>(
    `${getBackendApiBase()}/villas`,
    ["villas"]
  );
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

  return FALLBACK_RAW_VILLAS;
}

export async function getHomeShowcaseData(): Promise<{
  heroItems: HeroCategoryItem[];
  propertyGroups: PropertyCategoryGroup[];
}> {
  const [rawVillas, rawPropertyTypes] = await Promise.all([
    fetchRawVillasJson(),
    fetchRawPropertyTypesJson(),
  ]);

  return {
    heroItems: adaptVillasToHeroItems(rawVillas),
    propertyGroups: adaptVillasToPropertyGroups(rawVillas, rawPropertyTypes),
  };
}

/**
 * Mengambil detail 1 villa dari sumber JSON:
 * 1. Static JSON R2 (`json/{slug}.json`)
 * 2. Fallback Backend API (`/api/villas/{slug}`)
 * 3. Fallback dari daftar index bila slug cocok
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

  const apiPayload = await fetchJsonSafe<
    { data?: RawVillaDetailJson } | RawVillaDetailJson
  >(`${getBackendApiBase()}/villas/${cleanSlug}`, ["villas", `villa-${slug}`]);

  if (apiPayload) {
    if ("data" in apiPayload && apiPayload.data && apiPayload.data.slug) {
      return apiPayload.data;
    }
    if ("slug" in apiPayload && apiPayload.slug) {
      return apiPayload as RawVillaDetailJson;
    }
  }

  const list = await fetchRawVillasJson();
  const match = list.find((v) => v.slug === slug || v.id === slug);
  return (match as RawVillaDetailJson) ?? null;
}

export async function getVillaDetailData(
  slug: string
): Promise<VillaDetail | null> {
  const raw = await fetchRawVillaDetailJson(slug);
  if (!raw) return null;
  return adaptVillaDetail(raw);
}
