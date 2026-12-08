import { Villa } from '@/app/types/villa';

/**
 * Flatten text array dari berbagai format ke string[].
 * DB menyimpan kelebihan/kekurangan sebagai [{advantage: "..."}, ...] atau ["..."].
 * React tidak bisa render object langsung — ini harus di-flatten ke string[] dulu.
 */
function flattenTextItems(value: any): string[] {
  if (!value || !Array.isArray(value)) return [];
  return value
    .map((item: any) => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') {
        const firstVal = Object.values(item)[0];
        return typeof firstVal === 'string' ? firstVal : null;
      }
      return null;
    })
    .filter((v): v is string => v !== null && v !== '');
}

export function transformAmenities(villa: any) {
  const amenityFields = [
    'private_pool',
    'karaoke',
    'wifi',
    'water_heater',
    'kitchen_set',
    'alat_bbq',
    'biliard',
    'tenis',
    'gathering_space',
    'playground',
    'floaties',
  ];

  const amenities = amenityFields
    .filter(
      (field) =>
        (villa as any)[field] === true ||
        (villa.amenities && (villa.amenities.includes?.(field) || villa.amenities[field] === true))
    )
    .map((field) => ({
      id: `${villa.id}-${field}`,
      key: field,
      name: String(field)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (l) => l.toUpperCase()),
      category: 'general',
      available: true,
    }));

  // If villa.amenities is an array of objects/strings, normalize
  if (Array.isArray(villa.amenities)) {
    const arr = villa.amenities
      .map((item: any) => {
        if (typeof item === 'string') {
          return {
            id: `${villa.id}-${item}`,
            key: item,
            name: item.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
            category: 'general',
            available: true,
          };
        }
        if (item && typeof item === 'object') {
          const key = item.key || item.id || item.name;
          const k = typeof key === 'string' ? key : String(key);
          return {
            id: `${villa.id}-${k}`,
            key: k,
            name:
              item.name || k.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()),
            category: item.category || 'general',
            available: item.available ?? true,
          };
        }
        return null;
      })
      .filter(Boolean);

    // merge unique keys
    const merged: any[] = [];
    const seen = new Set();
    for (const a of [...amenities, ...arr]) {
      if (!seen.has(a.key)) {
        merged.push(a);
        seen.add(a.key);
      }
    }
    return merged;
  }

  return amenities;
}

export function transformLocation(villa: any) {
  return {
    area: villa.area || villa.location?.area || undefined,
    regency: villa.regency || villa.location?.regency || undefined,
    maps_text: villa.maps_text || villa.location?.maps_text || undefined,
    maps_url: villa.maps_url || villa.location?.maps_url || undefined,
    gmaps: villa.gmaps || villa.location?.gmaps || undefined,
    latitude: villa.latitude || villa.location?.latitude || undefined,
    longitude: villa.longitude || villa.location?.longitude || undefined,
    dari_jalan_utama: villa.dari_jalan_utama || villa.location?.dari_jalan_utama || undefined,
    parkir: villa.parkir || villa.parking || villa.location?.parkir || villa.location?.parking || undefined,
    parking: villa.parkir || villa.parking || villa.location?.parkir || villa.location?.parking || undefined,
    parking_cars: Number(villa.parking_cars ?? villa.parkir_mobil ?? villa.location?.parking_cars ?? villa.location?.parkir_mobil ?? 0),
    parking_motorcycles: Number(villa.parking_motorcycles ?? villa.parkir_motor ?? villa.location?.parking_motorcycles ?? villa.location?.parkir_motor ?? 0),
    pemandangan: villa.pemandangan || villa.view_type || villa.location?.pemandangan || villa.location?.view_type || undefined,
    view_type: villa.pemandangan || villa.view_type || villa.location?.pemandangan || villa.location?.view_type || undefined,
    address: villa.address || villa.alamat || villa.location?.address || villa.location?.alamat || undefined,
    airbnb_link: villa.airbnb_link || villa.location?.airbnb_link || undefined,
    ical_url: villa.ical_url || villa.location?.ical_url || undefined,
  };
}

export function transformPool(villa: any) {
  const prop = villa.property || {};
  return {
    type:          villa.pool_type          || prop.poolType          || villa.pool?.type          || (villa.private_pool ? 'private' : undefined),
    length:        villa.pool_length        || prop.poolLength        || villa.pool?.length        || undefined,
    width:         villa.pool_width         || prop.poolWidth         || villa.pool?.width         || undefined,
    depth_shallow: villa.pool_depth_shallow || prop.poolDepthShallow  || villa.pool?.depth_shallow || undefined,
    depth_deep:    villa.pool_depth_deep    || prop.poolDepthDeep     || villa.pool?.depth_deep    || undefined,
    rules:         villa.pool_rules         || prop.poolRules         || villa.pool?.rules         || undefined,
    floaties_included: villa.floaties_included ?? prop.floatiesIncluded ?? villa.pool?.floaties_included ?? (villa.floaties ? true : undefined),
    floaties_is_free: villa.floaties_is_free ?? prop.floatiesIsFree ?? villa.pool?.floaties_is_free ?? true,
    floaties_fee:  Number(villa.floaties_fee ?? prop.floatiesFee ?? villa.pool?.floaties_fee ?? 0),
    note:          villa.pool_rules || villa.pool?.note || undefined,
  };
}

export function transformProperty(villa: any) {
  const prop = villa.property || {};
  return {
    jumlah_bangunan: villa.jumlah_bangunan || villa.building_count || prop.jumlahBangunan || prop.buildingCount || villa.property?.jumlah_bangunan || undefined,
    luas_total:      villa.luas_total      || villa.total_area      || prop.luasTotal      || prop.totalArea      || villa.property?.luas_total      || undefined,
    jumlah_lantai:   villa.jumlah_lantai   || villa.floor_count    || prop.jumlahLantai   || prop.floorCount    || villa.property?.jumlah_lantai   || undefined,
    pemandangan:     villa.pemandangan     || villa.view_type       || villa.location?.pemandangan || villa.location?.view_type || undefined,
    kamar_tidur:     villa.bedroom         || villa.bedrooms        || 0,
    kamar_mandi:     villa.bathroom        || villa.bathrooms       || 0,
    detail_lantai:   villa.detail_lantai   || prop.detailLantai   || villa.property?.detail_lantai   || [],
  };
}

export function transformVillaData(villa: any, galleryImages: any[] = []) {
  const amenities = transformAmenities(villa);
  const location = transformLocation(villa);
  const pool = transformPool(villa);
  const property = transformProperty(villa);

  const pricing = {
    weekday: villa.harga_minggu_kamis
      ? parseFloat(villa.harga_minggu_kamis)
      : villa.pricing?.weekday,
    weekend: villa.harga_sabtu ? parseFloat(villa.harga_sabtu) : villa.pricing?.weekend,
    friday: villa.harga_jumat ? parseFloat(villa.harga_jumat) : villa.pricing?.friday,
    special: villa.pricing?.special || undefined,
    currency: villa.pricing?.currency || 'IDR',
  };

  const specs = {
    capacity: villa.kapasitas || villa.capacity || 0,
    bedrooms: villa.bedroom || villa.bedrooms || 0,
    bathrooms: villa.bathroom || villa.bathrooms || 0,
  };

  const gallery = (galleryImages || []).map((img: any, idx: number) => ({
    id: img.id || `g-${idx}`,
    imageUrl: img.url || img.imageUrl || img.src || img,
    altText: img.title || img.alt || img.caption || undefined,
    category: img.category || 'other',
    isFeatured: img.featured || img.featured === true || img.isFeatured || false,
  }));

  const villaWithId = {
    ...villa,
    id: villa.id,
    name: villa.nama_villa || villa.name,
    description: villa.tentang_villa || villa.description,
    rating: villa.rating ? parseFloat(villa.rating) : villa.rating,
    amenities,
    galleryImages: gallery,
    location,
    pool,
    property,
    specs,
    bed_configuration: villa.bed_configuration || [],
    // Flatten dari [{advantage:"..."}, ...] ke ["..."] — guard untuk semua sumber data
    kelebihan: flattenTextItems(villa.kelebihan),
    kekurangan: flattenTextItems(villa.kekurangan),
    pricing,
    // Pass through new backend fields
    rooms:           villa.rooms           || [],
    capacity_detail: villa.capacity_detail || {
      max_guests: villa.kapasitas_max ?? villa.max_capacity ?? null,
      default_capacity: villa.kapasitas ?? villa.capacity ?? null,
      recommended_guests: villa.kapasitas_rekomendasi ?? villa.recommended_guests ?? null,
      extra_bed_capacity: villa.max_extrabed ?? villa.extra_bed_capacity ?? 0,
      extra_bed_fee: Number(villa.biaya_extrabed ?? villa.extra_bed_fee ?? 0),
    },
    details:         villa.details         || null,
    operations:      villa.operations      || null,
    // FAQ & reviews dari database (buildVillaData)
    faqs:            Array.isArray(villa.faqs) ? villa.faqs : [],
    reviews:         Array.isArray(villa.reviews) ? villa.reviews : [],
    custom_facilities: Array.isArray(villa.custom_facilities) ? villa.custom_facilities : (Array.isArray(villa.custom_amenities) ? villa.custom_amenities : []),
    custom_amenities: Array.isArray(villa.custom_amenities) ? villa.custom_amenities : (Array.isArray(villa.custom_facilities) ? villa.custom_facilities : []),
  } as any;

  return villaWithId;
}
