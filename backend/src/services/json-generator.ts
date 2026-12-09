import { db } from '../db';
import {
  properties,
  propertyTypes,
  propertyDetails,
  propertyCapacity,
  propertySpecs,
  propertyLocations,
  propertyMarketing,
  propertyOperations,
  propertyPricing,
  propertyMedia,
  propertyReviews,
  propertyRooms,
  propertyBeds,
  propertyAmenities,
  amenities,
  cafeCategories,
  cafeProducts,
  propertyUnavailableDates,
  propertyFaqs,
  propertyOtaChannels,
} from '../db/schema';
import { eq, asc, desc, inArray, and, gte, lte, sql } from 'drizzle-orm';
import { storage } from './storage';

/**
 * Format Property DB record ke format JSON Villa yang diharapkan Next.js
 */
export async function buildVillaData(prop: any) {
  // Ambil sub-tabel relasional
  const [
    details,
    capacity,
    specs,
    location,
    marketing,
    operations,
    pricing,
    mediaList,
    reviewList,
    roomList,
    amenityLinks,
    unavailableList,
    faqList,
    otaChannelList,
    propertyTypeRow,
  ] = await Promise.all([
    db.select().from(propertyDetails).where(eq(propertyDetails.propertyId, prop.id)).then((r) => r[0]),
    db.select().from(propertyCapacity).where(eq(propertyCapacity.propertyId, prop.id)).then((r) => r[0]),
    db.select().from(propertySpecs).where(eq(propertySpecs.propertyId, prop.id)).then((r) => r[0]),
    db.select().from(propertyLocations).where(eq(propertyLocations.propertyId, prop.id)).then((r) => r[0]),
    db.select().from(propertyMarketing).where(eq(propertyMarketing.propertyId, prop.id)).then((r) => r[0]),
    db.select().from(propertyOperations).where(eq(propertyOperations.propertyId, prop.id)).then((r) => r[0]),
    db.select().from(propertyPricing).where(eq(propertyPricing.propertyId, prop.id)).then((r) => r[0]),
    db.select().from(propertyMedia).where(eq(propertyMedia.propertyId, prop.id)).orderBy(asc(propertyMedia.sortOrder)),
    db
      .select()
      .from(propertyReviews)
      .where(eq(propertyReviews.propertyId, prop.id))
      .orderBy(desc(propertyReviews.rating), desc(propertyReviews.id)),
    db.select().from(propertyRooms).where(eq(propertyRooms.propertyId, prop.id)),
    db
      .select({
        name: amenities.name,
        slug: amenities.slug,
        icon: amenities.icon,
      })
      .from(propertyAmenities)
      .innerJoin(amenities, eq(propertyAmenities.amenityId, amenities.id))
      .where(eq(propertyAmenities.propertyId, prop.id)),
    db.select().from(propertyUnavailableDates).where(eq(propertyUnavailableDates.propertyId, prop.id)),
    db
      .select()
      .from(propertyFaqs)
      .where(eq(propertyFaqs.propertyId, prop.id))
      .orderBy(asc(propertyFaqs.sortOrder), asc(propertyFaqs.id)),
    db
      .select()
      .from(propertyOtaChannels)
      .where(eq(propertyOtaChannels.propertyId, prop.id))
      .orderBy(asc(propertyOtaChannels.id)),
    db
      .select()
      .from(propertyTypes)
      .where(eq(propertyTypes.slug, prop.propertyType || 'villa'))
      .then((r) => r[0]),
  ]);

  // Query beds for all rooms of this property
  const roomIds = roomList.map((r) => r.id);
  const allBeds =
    roomIds.length > 0
      ? await db
          .select()
          .from(propertyBeds)
          .where(inArray(propertyBeds.propertyRoomId, roomIds))
      : [];

  const bedsByRoomId = new Map<number, any[]>();
  for (const b of allBeds) {
    const arr = bedsByRoomId.get(b.propertyRoomId) || [];
    arr.push({
      id: b.id,
      bed_type: b.bedType,
      type: b.bedType,
      quantity: b.quantity,
      count: b.quantity,
      size: b.size || '',
    });
    bedsByRoomId.set(b.propertyRoomId, arr);
  }

  const detailedRooms = roomList.map((r) => ({
    id: r.id,
    name: r.name,
    floor: r.floor,
    capacity: r.capacity,
    bathroom_type: r.bathroomType,
    notes: r.notes,
    beds: bedsByRoomId.get(r.id) || [],
    bed_configuration: bedsByRoomId.get(r.id) || [],
  }));

  const flatBedConfig = allBeds.map((b) => ({
    type: b.bedType,
    count: b.quantity,
    size: b.size || '',
  }));

  // Susun media gallery
  const galleryUrls = mediaList.map((m) => m.url);
  const coverMedia = mediaList.find((m) => m.isCover) || mediaList[0];
  const thumbnail = coverMedia?.url || (galleryUrls.length > 0 ? galleryUrls[0] : '');

  // Susun amenities object
  const amenitiesMap: Record<string, boolean | string> = {};
  amenityLinks.forEach((a) => {
    amenitiesMap[a.slug] = true;
  });

  const bookedDates = unavailableList.filter((u) => u.reason !== 'maintenance').map((u) => u.date);
  const maintenanceDates = unavailableList.filter((u) => u.reason === 'maintenance').map((u) => u.date);
  const allUnavailableDates = unavailableList.map((u) => u.date);

  const weekdayPrice = Number(pricing?.priceWeekday || 0);
  const fridayPrice = Number(pricing?.priceFriday || 0);
  const weekendPrice = Number(pricing?.priceWeekend || 0);

  const gmapsEmbedCode =
    (location as any)?.gmaps ||
    (location?.latitude && location?.longitude
      ? `<iframe src="https://maps.google.com/maps?q=${location.latitude},${location.longitude}&hl=id&z=15&output=embed" width="100%" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>`
      : location?.gmapsUrl || '');

  return {
    id: prop.slug || String(prop.id),
    numeric_id: prop.id,
    uuid: prop.uuid,
    slug: prop.slug,
    name: prop.name,
    description: details?.about || '',
    category: prop.propertyType || 'villa',
    property_type_name: propertyTypeRow?.name || (prop.propertyType || 'Villa'),
    capacity: capacity?.defaultCapacity || 2,
    max_capacity: capacity?.maxGuests || capacity?.defaultCapacity || 2,
    recommended_guests: capacity?.recommendedGuests || capacity?.defaultCapacity || 2,
    extra_bed_capacity: capacity?.extraBedCapacity || 0,
    extra_bed_fee: Number(capacity?.extraBedFee || 0),
    bedrooms: specs?.bedroomCount || 1,
    bathrooms: specs?.bathroomCount || 1,
    isFeatured: prop.isFeatured,
    isActive: operations?.operationalStatus === 'active' && prop.status === 'published',
    rating: marketing?.rating ? String(marketing.rating) : '5.0',
    review_count: marketing?.reviewCount || 0,
    reviews_count: marketing?.reviewCount || 0,
    reviews: (reviewList || []).map((r) => ({
      id: r.id,
      author_name: r.authorName,
      name: r.authorName,
      author_photo_url: r.authorPhotoUrl,
      reviewerPhotoUrl: r.authorPhotoUrl,
      rating: r.rating,
      stars: r.rating,
      review_text: r.reviewText,
      text: r.reviewText,
      review_date: r.reviewDate,
      publishAt: r.reviewDate,
      published_at_date: r.publishedAtDate ? r.publishedAtDate.toISOString() : null,
      review_url: r.reviewUrl,
      reviewUrl: r.reviewUrl,
    })),
    kelebihan: marketing?.pros || [],
    kekurangan: marketing?.cons || [],
    seo_title: marketing?.seoTitle,
    seo_description: marketing?.seoDescription,
    airbnb_link: (otaChannelList || []).find((c) => c.channel === 'airbnb')?.listingUrl || marketing?.airbnbLink || '',
    thumbnail,
    media: {
      gallery: galleryUrls,
      thumbnail,
      cover_image: coverMedia
        ? {
            id: coverMedia.id,
            title: coverMedia.altText || prop.name,
            image_url: coverMedia.url,
            category: coverMedia.category,
          }
        : undefined,
    },
    gallery_images: mediaList.map((m) => {
      const meta = m.metadata as any;
      const sizes = meta?.sizes || {
        thumbnail: m.url,
        medium: m.url,
        high: m.url,
        original: m.url,
      };
      return {
        id: m.id,
        title: m.altText || '',
        altText: m.altText || '',
        category: m.category,
        imageUrl: sizes.high || m.url,
        thumbnailUrl: sizes.thumbnail || m.url,
        sizes,
      };
    }),
    pricing: {
      weekday: weekdayPrice,
      friday: fridayPrice,
      weekend: weekendPrice,
      discounts: (pricing as any)?.discounts || [],
      pricing_rules: (pricing as any)?.pricingRules || [],
    },
    diskon: (pricing as any)?.discounts || [],
    discounts: (pricing as any)?.discounts || [],
    public_base_price: {
      price_weekday: weekdayPrice,
      price_friday: fridayPrice,
      price_weekend: weekendPrice,
    },
    base_price: {
      price_weekday: weekdayPrice,
      price_friday: fridayPrice,
      price_weekend: weekendPrice,
    },
    prices: {
      prices_minggu_kamis: weekdayPrice,
      prices_jumat: fridayPrice,
      prices_sabtu: weekendPrice,
    },
    harga_minggu_kamis: weekdayPrice,
    harga_jumat: fridayPrice,
    harga_sabtu: weekendPrice,
    price_weekday: weekdayPrice,
    price_friday: fridayPrice,
    price_weekend: weekendPrice,
    summaryPrice: weekdayPrice,
    summaryOriginalPrice: weekdayPrice,
    property_type: prop.propertyType || 'villa',
    timezone: prop.timezone || 'Asia/Jakarta',
    kapasitas: capacity?.defaultCapacity || 2,
    kapasitas_max: capacity?.maxGuests || capacity?.defaultCapacity || 2,
    kapasitas_rekomendasi: capacity?.recommendedGuests || capacity?.defaultCapacity || 2,
    biaya_extrabed: Number(capacity?.extraBedFee || 0),
    max_extrabed: capacity?.extraBedCapacity || 0,
    rooms: detailedRooms,
    room_configurations: detailedRooms,
    bed_configuration: flatBedConfig.length > 0 ? flatBedConfig : [{ type: 'double', count: 1, size: '120x200cm' }],
    // Flat location fields for forms & direct access
    alamat: location?.address || '',
    address: location?.address || '',
    maps_text: location?.gmapsText || prop.name,
    gmaps_text: location?.gmapsText || prop.name,
    maps_url: location?.gmapsUrl || '',
    gmaps_url: location?.gmapsUrl || '',
    gmaps: gmapsEmbedCode,
    latitude: location?.latitude ? String(location.latitude) : '',
    longitude: location?.longitude ? String(location.longitude) : '',
    dari_jalan_utama: location?.distanceFromMainRoad || '',
    distance_from_main_road: location?.distanceFromMainRoad || '',
    parkir: location?.parking || '',
    parking: location?.parking || '',
    parking_cars: (location as any)?.parkingCars || 0,
    parking_motorcycles: (location as any)?.parkingMotorcycles || 0,
    parkir_mobil: (location as any)?.parkingCars || 0,
    parkir_motor: (location as any)?.parkingMotorcycles || 0,
    pemandangan: location?.viewType || '',
    view_type: location?.viewType || '',
    // Flat Pool fields
    pool_type: (specs as any)?.poolType || (amenitiesMap['private_pool'] ? 'private' : 'none'),
    pool_length: specs?.poolLength ? String(specs.poolLength) : '',
    pool_width: specs?.poolWidth ? String(specs.poolWidth) : '',
    pool_depth_shallow: specs?.poolDepthShallow ? String(specs.poolDepthShallow) : '',
    pool_depth_deep: specs?.poolDepthDeep ? String(specs.poolDepthDeep) : '',
    pool_rules: (specs as any)?.poolRules || '',
    floaties_included: (specs as any)?.floatiesIncluded ?? !!amenitiesMap['floaties'],
    floaties_is_free: (specs as any)?.floatiesIsFree ?? true,
    floaties_fee: Number((specs as any)?.floatiesFee || 0),
    // Flat Property/Specs fields
    luas_total: specs?.totalArea ? String(specs.totalArea) : '',
    total_area: specs?.totalArea ? String(specs.totalArea) : '',
    jumlah_bangunan: specs?.buildingCount ? String(specs.buildingCount) : '1',
    building_count: specs?.buildingCount ? String(specs.buildingCount) : '1',
    jumlah_lantai: specs?.floorCount ? String(specs.floorCount) : '1',
    floor_count: specs?.floorCount ? String(specs.floorCount) : '1',
    bedroom: specs?.bedroomCount || 1,
    bathroom: specs?.bathroomCount || 1,
    // Flat Amenities (boolean switches)
    private_pool: !!amenitiesMap['private_pool'],
    wifi: !!amenitiesMap['wifi'],
    kitchen_set: !!amenitiesMap['kitchen_set'],
    karaoke: !!amenitiesMap['karaoke'],
    water_heater: !!amenitiesMap['water_heater'],
    alat_bbq: !!amenitiesMap['alat_bbq'],
    biliard: !!amenitiesMap['biliard'],
    tenis: !!amenitiesMap['tenis'],
    gathering_space: !!amenitiesMap['gathering_space'],
    playground: !!amenitiesMap['playground'],
    floaties: !!amenitiesMap['floaties'],
    smart_tv: !!amenitiesMap['smart_tv'],
    rooftop: !!amenitiesMap['rooftop'],
    mountain_view: !!amenitiesMap['mountain_view'],
    ac: !!amenitiesMap['ac'],
    ac_notes: (details as any)?.acNotes || '',
    custom_amenities: (details as any)?.customAmenities || [],
    custom_facilities: (details as any)?.customAmenities || [],
    // Flat Operations & Rules
    checkin_time: operations?.checkinTime || '14:00',
    checkout_time: operations?.checkoutTime || '12:00',
    pic_name: operations?.picName || '',
    pic_phone: operations?.picPhone || '',
    house_rules: details?.houseRules || '',
    cancellation_policy: details?.cancellationPolicy || '',
    additional: details?.additionalNotes || '',
    additional_notes: details?.additionalNotes || '',
    tentang_villa: details?.about || '',
    location: {
      area: location?.city || 'Puncak',
      city: location?.city || 'Puncak',
      regency: 'Bogor',
      address: location?.address || '',
      maps_text: location?.gmapsText || prop.name,
      maps_url: location?.gmapsUrl || '',
      gmaps_url: location?.gmapsUrl || '',
      gmaps: gmapsEmbedCode,
      latitude: location?.latitude ? String(location.latitude) : null,
      longitude: location?.longitude ? String(location.longitude) : null,
      dari_jalan_utama: location?.distanceFromMainRoad || '',
      parkir: location?.parking || '',
      parking: location?.parking || '',
      parking_cars: (location as any)?.parkingCars || 0,
      parking_motorcycles: (location as any)?.parkingMotorcycles || 0,
      pemandangan: location?.viewType || '',
      view_type: location?.viewType || '',
    },
    pool: {
      type: (specs as any)?.poolType || (amenitiesMap['private_pool'] ? 'private' : 'none'),
      length: specs?.poolLength ? String(specs.poolLength) : null,
      width: specs?.poolWidth ? String(specs.poolWidth) : null,
      depth_shallow: specs?.poolDepthShallow ? String(specs.poolDepthShallow) : null,
      depth_deep: specs?.poolDepthDeep ? String(specs.poolDepthDeep) : null,
      rules: (specs as any)?.poolRules || '',
      floaties_included: (specs as any)?.floatiesIncluded ?? !!amenitiesMap['floaties'],
      floaties_is_free: (specs as any)?.floatiesIsFree ?? true,
      floaties_fee: Number((specs as any)?.floatiesFee || 0),
    },
    property: {
      jumlah_bangunan: specs?.buildingCount ? String(specs.buildingCount) : '1',
      luas_total: specs?.totalArea ? String(specs.totalArea) : null,
      jumlah_lantai: specs?.floorCount ? String(specs.floorCount) : '1',
      detail_lantai: detailedRooms,
      rooms: detailedRooms,
    },
    amenities: amenitiesMap,
    operational: {
      checkin_time: operations?.checkinTime || '14:00',
      checkout_time: operations?.checkoutTime || '12:00',
      pic_name: operations?.picName,
      pic_phone: operations?.picPhone,
    },
    // Alias plural — dipakai Next.js VillaDetailClient (operations?.checkin_time)
    operations: {
      checkin_time: operations?.checkinTime || '14:00',
      checkout_time: operations?.checkoutTime || '12:00',
      pic_name: operations?.picName,
      pic_phone: operations?.picPhone,
    },
    rules: {
      house_rules: details?.houseRules,
      cancellation_policy: details?.cancellationPolicy,
      additional_notes: details?.additionalNotes,
    },
    // Alias details — dipakai Next.js (details?.house_rules / cancellation_policy / additional_notes)
    details: {
      about: details?.about || '',
      house_rules: details?.houseRules,
      cancellation_policy: details?.cancellationPolicy,
      additional_notes: details?.additionalNotes,
    },
    // Alias capacity_detail — dipakai Next.js VillaCapacityDetail & VillaRooms
    capacity_detail: {
      default_capacity: capacity?.defaultCapacity || 2,
      recommended_guests: capacity?.recommendedGuests || capacity?.defaultCapacity || 2,
      max_guests: capacity?.maxGuests || capacity?.defaultCapacity || 2,
      extra_bed_capacity: capacity?.extraBedCapacity || 0,
      extra_bed_fee: Number(capacity?.extraBedFee || 0),
    },
    // Alias camelCase & info — dipakai Next.js (reviewCount, info?.rating)
    reviewCount: marketing?.reviewCount || 0,
    info: {
      rating: marketing?.rating ? String(marketing.rating) : '5.0',
      review_count: marketing?.reviewCount || 0,
    },
    bookedDates,
    booked_dates: bookedDates,
    maintenanceDates,
    maintenance_dates: maintenanceDates,
    unavailable_dates: allUnavailableDates,
    unavailable_details: unavailableList.map((u) => ({
      date: u.date,
      reason: u.reason,
      notes: (u as any).notes || null,
    })),
    faqs: (faqList || []).map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
      sort_order: f.sortOrder,
    })),
    airbnb_url: (otaChannelList || []).find((c) => c.channel === 'airbnb')?.listingUrl || marketing?.airbnbLink || '',
    ical_url: (otaChannelList || []).find((c) => c.channel === 'airbnb')?.icalUrl || '',
    ical_export_url: `/api/v1/calendar/ical/${prop.slug}.ics`,
    ota_channels: (otaChannelList || []).map((c) => ({
      id: c.id,
      channel: c.channel,
      channel_name: c.channelName,
      listing_url: c.listingUrl || '',
      ical_url: c.icalUrl || '',
      sync_enabled: c.syncEnabled,
      sync_status: c.syncStatus,
      last_synced_at: c.lastSyncedAt ? c.lastSyncedAt.toISOString() : null,
    })),
    lastCalendarUpdate: new Date().toISOString(),
    last_calendar_update: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export class JsonGeneratorService {
  /**
   * Generate json/index.json (Semua villa yang aktif)
   */
  static async generateIndexJson(): Promise<boolean> {
    try {
      const allProps = await db
        .select()
        .from(properties)
        .where(eq(properties.status, 'published'))
        .orderBy(desc(properties.isFeatured), asc(properties.name));

      const villaDataList = await Promise.all(allProps.map((p) => buildVillaData(p)));

      const content = JSON.stringify(villaDataList, null, 2);
      const ok = await storage.put('json/index.json', content, 'application/json');
      console.log(`✅ Generated json/index.json (${villaDataList.length} villas)`);
      this.triggerNextjsRevalidation('index').catch(() => {});
      return ok;
    } catch (err) {
      console.error('❌ Failed to generate json/index.json:', err);
      return false;
    }
  }

  /**
   * Generate json/{slug}.json untuk 1 villa detail
   */
  static async generateVillaDetailJson(propertyId: number): Promise<boolean> {
    try {
      const prop = await db
        .select()
        .from(properties)
        .where(eq(properties.id, propertyId))
        .then((r) => r[0]);

      if (!prop) return false;

      // NOTE: JSON publik hanya untuk published (dipakai Next.js).
      // Kalau draft/archived, hapus file stale agar tidak bisa diakses via slug langsung.
      if (prop.status !== 'published') {
        await storage.delete(`json/${prop.slug}.json`);
        await storage.delete(`galleries/${prop.id}/index.json`);
        await storage.delete(`json/availability/${prop.slug}.json`);
        console.log(`🧹 Skipped json/${prop.slug}.json (status=${prop.status}), stale file deleted`);
        this.triggerNextjsRevalidation('villa', prop.slug).catch(() => {});
        return true;
      }

      const data = await buildVillaData(prop);
      const content = JSON.stringify(data, null, 2);

      const okSlug = await storage.put(`json/${prop.slug}.json`, content, 'application/json');
      // Juga generate galeri khusus
      await this.generateVillaGalleryJson(prop.id, data.gallery_images);
      // Juga generate availability JSON khusus
      await this.generateVillaAvailabilityJson(prop.id, prop.slug, data.booked_dates, data.maintenance_dates);

      console.log(`✅ Generated json/${prop.slug}.json`);
      this.triggerNextjsRevalidation('villa', prop.slug).catch(() => {});
      return okSlug;
    } catch (err) {
      console.error(`❌ Failed to generate villa detail for ID ${propertyId}:`, err);
      return false;
    }
  }

  /**
   * Generate galleries/{propertyId}/index.json
   */
  static async generateVillaGalleryJson(propertyId: number, images: any[]): Promise<boolean> {
    try {
      const content = JSON.stringify({ data: images }, null, 2);
      return await storage.put(`galleries/${propertyId}/index.json`, content, 'application/json');
    } catch (err) {
      console.error(`❌ Failed to generate gallery for ID ${propertyId}:`, err);
      return false;
    }
  }

  /**
   * Generate json/availability/{slug}.json (Booked & maintenance dates per villa)
   */
  static async generateVillaAvailabilityJson(
    propertyId: number,
    slug: string,
    bookedDates: string[],
    maintenanceDates: string[] = []
  ): Promise<boolean> {
    try {
      const today = new Date();
      const end = new Date(today);
      end.setDate(today.getDate() + 180);

      const availabilityData = {
        id: String(propertyId),
        slug,
        booked_dates: bookedDates || [],
        maintenance_dates: maintenanceDates || [],
        unavailable_dates: Array.from(new Set([...(bookedDates || []), ...(maintenanceDates || [])])),
        range_start: today.toISOString().split('T')[0],
        range_end: end.toISOString().split('T')[0],
        updated_at: new Date().toISOString(),
      };
      const content = JSON.stringify(availabilityData, null, 2);
      return await storage.put(`json/availability/${slug}.json`, content, 'application/json');
    } catch (err) {
      console.error(`❌ Failed to generate availability for ${slug}:`, err);
      return false;
    }
  }

  /**
   * Generate json/calendar.json (Ketersediaan 180 hari ke depan)
   *
   * P2-batch: 3 query total (villas + pricing IN + unavailable IN+range),
   * lalu rakit 180 hari/villa murni di memori. Output JSON identik.
   */
  static async generateCalendarJson(): Promise<boolean> {
    try {
      const allProps = await db.select().from(properties).where(eq(properties.status, 'published'));

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const rangeStartStr = today.toISOString().split('T')[0];
      const rangeEnd = new Date(today);
      rangeEnd.setDate(today.getDate() + 179); // loop i in 0..179
      const rangeEndStr = rangeEnd.toISOString().split('T')[0];

      // Batch: 2 query untuk semua villa (bukan 2 query PER villa).
      const propIds = allProps.map((p) => p.id);
      const [pricingRows, unavailRows] = propIds.length === 0
        ? [[], []]
        : await Promise.all([
            db.select().from(propertyPricing).where(inArray(propertyPricing.propertyId, propIds)),
            db
              .select()
              .from(propertyUnavailableDates)
              .where(
                and(
                  inArray(propertyUnavailableDates.propertyId, propIds),
                  gte(propertyUnavailableDates.date, rangeStartStr),
                  lte(propertyUnavailableDates.date, rangeEndStr)
                )
              ),
          ]);

      const pricingById = new Map(pricingRows.map((r) => [r.propertyId, r]));
      const unavailById = new Map<number, Map<string, { reason: string; notes: string | null }>>();
      for (const u of unavailRows) {
        let m = unavailById.get(u.propertyId);
        if (!m) {
          m = new Map();
          unavailById.set(u.propertyId, m);
        }
        m.set(u.date, { reason: u.reason, notes: (u as any).notes || null });
      }

      const calendarData = allProps.map((prop) => {
          const pricing = pricingById.get(prop.id);
          const unavailMap = unavailById.get(prop.id) ?? new Map<string, { reason: string; notes: string | null }>();

          const weekday = Number(pricing?.priceWeekday || 0);
          const friday = Number(pricing?.priceFriday || 0);
          const weekend = Number(pricing?.priceWeekend || 0);
          const pricingRules = ((pricing as any)?.pricingRules || (pricing as any)?.pricing_rules || []) as any[];

          const dates = [];
          for (let i = 0; i < 180; i++) {
            const cur = new Date(today);
            cur.setDate(today.getDate() + i);
            const dateStr = cur.toISOString().split('T')[0];
            const day = cur.getDay();

            let basePrice = weekday;
            if (day === 5) basePrice = friday;
            else if (day === 6 || day === 0) basePrice = weekend;

            // Apply seasonal pricing rules (high season, etc.)
            let price = basePrice;
            let appliedRule: string | null = null;
            if (basePrice > 0 && pricingRules.length > 0) {
              const targetTime = cur.getTime();
              const sortedRules = [...pricingRules].sort((a: any, b: any) => (Number(b.priority) || 0) - (Number(a.priority) || 0));
              for (const rule of sortedRules) {
                if (!rule || !rule.start_date || !rule.end_date) continue;
                const start = new Date(rule.start_date);
                start.setHours(0, 0, 0, 0);
                const end = new Date(rule.end_date);
                end.setHours(23, 59, 59, 999);
                if (targetTime >= start.getTime() && targetTime <= end.getTime()) {
                  const type = rule.adjustment_type || rule.rule_type;
                  const value = Number(rule.adjustment_value ?? rule.value ?? 0);
                  if (type === 'fixed_price') {
                    price = value;
                  } else if (type === 'percentage') {
                    price = basePrice + (basePrice * (value / 100));
                  } else if (type === 'fixed_amount') {
                    price = basePrice + value;
                  }
                  appliedRule = rule.name || null;
                  break;
                }
              }
            }

            const unavailInfo = unavailMap.get(dateStr);
            const isMaintenance = unavailInfo?.reason === 'maintenance';
            const isBooked = Boolean(unavailInfo && !isMaintenance);
            const isAvailable = !unavailInfo;
            const status = isMaintenance ? 'maintenance' : isBooked ? 'booked' : 'available';

            dates.push({
              date: dateStr,
              price,
              pricing_rule: appliedRule,
              is_booked: isBooked,
              is_maintenance: isMaintenance,
              is_available: isAvailable,
              status,
              reason: unavailInfo?.notes || (isMaintenance ? 'Maintenance' : isBooked ? 'Booked' : ''),
              events: {
                is_booked: isBooked,
                is_maintenance: isMaintenance,
              },
            });
          }

          return {
            id: prop.id,
            villa_id: prop.id,
            numeric_id: prop.id,
            slug: prop.slug,
            villa_slug: prop.slug,
            name: prop.name,
            villa_name: prop.name,
            lastCalendarUpdate: new Date().toISOString(),
            last_calendar_update: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            dates,
          };
      });

      const content = JSON.stringify({
        success: true,
        updated_at: new Date().toISOString(),
        last_calendar_update: new Date().toISOString(),
        data: calendarData
      }, null, 2);
      const ok = await storage.put('json/calendar.json', content, 'application/json');
      console.log('✅ Generated json/calendar.json');
      return ok;
    } catch (err) {
      console.error('❌ Failed to generate json/calendar.json:', err);
      return false;
    }
  }

  // ── P1-race: serialisasi publish ──────────────────────────────────────
  // availability/{slug}.json milik 1 villa → lock per-villa (serialize,
  // antar-villa tetap paralel). calendar.json milik SEMUA villa → single-flight
  // + trailing coalescing: burst N publish ⇒ maksimal ~2 rebuild, dan setiap
  // rebuild dimulai setelah commit DB pemicunya (tak ada lost update).
  private static villaPublishLocks = new Map<number, Promise<void>>();
  private static calendarLock: Promise<void> | null = null;
  private static calendarTrailing = false;
  private static calendarCompleted = 0;

  /**
   * Rebuild calendar.json dengan coalescing. Aman dipanggil paralel dari
   * banyak villa: yang sedang jalan diteruskan, sisanya digabung menjadi
   * maksimal 1 rebuild susulan dari state DB terbaru.
   *
   * Jaminan: pemanggil kembali hanya setelah ≥1 rebuild SELESAI sesudah ia
   * tiba (counter), atau ia sendiri menjalankan rebuild susulan (takeover)
   * bila runner keburu keluar. Burst N publish ⇒ ~2 rebuild, tanpa lost update.
   */
  static async generateCalendarJsonCoalesced(): Promise<boolean> {
    for (;;) {
      const running = this.calendarLock;
      if (!running) {
        return this.runCalendarWithTrailing();
      }
      const seen = this.calendarCompleted;
      this.calendarTrailing = true;
      await running;
      if (this.calendarCompleted !== seen) return true;
      // Runner keluar tanpa rebuild susulan setelah kita tiba → ambil alih.
    }
  }

  private static async runCalendarWithTrailing(): Promise<boolean> {
    let release!: () => void;
    this.calendarLock = new Promise<void>((r) => (release = r));
    try {
      await this.generateCalendarJson();
      this.calendarCompleted++;
      while (this.calendarTrailing) {
        this.calendarTrailing = false;
        await this.generateCalendarJson();
        this.calendarCompleted++;
      }
      return true;
    } finally {
      this.calendarLock = null;
      release();
    }
  }

  /**
   * SATU-SATUNYA entry point setelah MUTASI TANGGAL (P1-full).
   *
   * Jalur tanggal (OTA sync, block/unblock, harga, booking create/approve/
   * cancel/reject, invoice lunas): availability JSON + calendar.json (batch,
   * coalesced) + purge cache Next. TIDAK menyentuh index.json / detail JSON
   * (data villa statis) — /villas & /booking membaca tanggal via /api/availability.
   *
   * Jalur konten (nama, deskripsi, galeri, amenities, room, review, FAQ,
   * konfigurasi OTA): tetap generateVillaDetailJson + generateIndexJson.
   */
  static async publishAvailabilityChange(propertyId: number): Promise<boolean> {
    // Serialize publish villa yang sama (beda villa tetap paralel).
    const prev = this.villaPublishLocks.get(propertyId) ?? Promise.resolve();
    let release!: () => void;
    const cur = new Promise<void>((r) => (release = r));
    this.villaPublishLocks.set(propertyId, cur);
    await prev;
    try {
      return await this.publishAvailabilityChangeInner(propertyId);
    } finally {
      if (this.villaPublishLocks.get(propertyId) === cur) this.villaPublishLocks.delete(propertyId);
      release();
    }
  }

  private static async publishAvailabilityChangeInner(propertyId: number): Promise<boolean> {
    try {
      const prop = await db
        .select()
        .from(properties)
        .where(eq(properties.id, propertyId))
        .then((r) => r[0]);
      if (!prop) return false;

      // Edge langka: villa tidak published → delegasi ke jalur detail
      // (penghapusan file stale persis seperti sebelumnya).
      if (prop.status !== 'published') {
        return this.generateVillaDetailJson(propertyId);
      }

      const unavail = await db
        .select()
        .from(propertyUnavailableDates)
        .where(eq(propertyUnavailableDates.propertyId, propertyId));
      const bookedDates = unavail.filter((u) => u.reason !== 'maintenance').map((u) => u.date);
      const maintenanceDates = unavail.filter((u) => u.reason === 'maintenance').map((u) => u.date);

      await this.generateVillaAvailabilityJson(propertyId, prop.slug, bookedDates, maintenanceDates);
      await this.generateCalendarJsonCoalesced();
      // Selalu purge saat tanggal berubah (murah & terarah). Sebelum P1:
      // auto-sync & block/unblock/price tidak revalidate sama sekali,
      // manual & booking pakai force-all — kini satu perilaku konsisten.
      await this.triggerNextjsRevalidation('villa', prop.slug, { force: true }).catch(() => {});
      return true;
    } catch (err) {
      console.error(`❌ Failed to publish availability for property ${propertyId}:`, err);
      return false;
    }
  }

  /**
   * Generate json/cafe.json (Kategori & Produk Cafe Kopi Nu Sae)
   */
  static async generateCafeJson(): Promise<boolean> {
    try {
      const categories = await db
        .select()
        .from(cafeCategories)
        .where(eq(cafeCategories.isActive, true))
        .orderBy(asc(cafeCategories.sortOrder));

      const products = await db
        .select()
        .from(cafeProducts)
        .where(eq(cafeProducts.isAvailable, true))
        .orderBy(asc(cafeProducts.sortOrder), desc(cafeProducts.isFeatured));

      const productsWithCategory = products.map((p) => {
        const cat = categories.find((c) => c.id === p.categoryId);
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          category_id: p.categoryId,
          category_name: cat ? cat.name : 'Uncategorized',
          category_slug: cat ? cat.slug : '',
          description: p.description,
          price: Number(p.price),
          discounted_price: p.discountedPrice ? Number(p.discountedPrice) : null,
          image_url: p.imageUrl,
          is_featured: p.isFeatured,
          tags: p.tags || [],
        };
      });

      const featuredProducts = productsWithCategory.filter((p) => p.is_featured);

      const groupedByCategory = categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        items: productsWithCategory.filter((p) => p.category_id === cat.id),
      }));

      const cafePayload = {
        cafe_name: 'Kopi Nu Sae',
        tagline: 'Good coffee. Better view.',
        location: 'Puncak, Bogor',
        gmaps_url: 'https://maps.app.goo.gl/HtFSJkrC7Qg9GELL9',
        gofood_url:
          'https://gofood.co.id/jakarta/restaurant/kopi-nu-sae-puncak-ded9df3e-fa6e-42ae-8415-60d40cf5f6c4?as=gmaps',
        featured_products: featuredProducts,
        categories: groupedByCategory,
        all_products: productsWithCategory,
        updated_at: new Date().toISOString(),
      };

      const content = JSON.stringify(cafePayload, null, 2);
      const ok = await storage.put('json/cafe.json', content, 'application/json');
      console.log(`✅ Generated json/cafe.json (${products.length} products, ${categories.length} categories)`);
      return ok;
    } catch (err) {
      console.error('❌ Failed to generate json/cafe.json:', err);
      return false;
    }
  }

  /**
   * Generate json/gallery.json (Koleksi lengkap foto galeri villa ter-kategorisasi)
   */
  static async generateGalleryJson(): Promise<boolean> {
    try {
      const allProps = await db.select().from(properties).where(eq(properties.status, 'published'));
      const galleryList: any[] = [];

      for (const prop of allProps) {
        const mediaList = await db
          .select()
          .from(propertyMedia)
          .where(eq(propertyMedia.propertyId, prop.id))
          .orderBy(asc(propertyMedia.sortOrder));

        for (const media of mediaList) {
          const meta = media.metadata as any;
          const sizes = meta?.sizes || {
            thumbnail: media.url,
            medium: media.url,
            high: media.url,
            original: media.url,
          };
          galleryList.push({
            id: String(media.id),
            villaId: prop.slug,
            category: media.category || 'other',
            imageUrl: sizes.high || media.url,
            originalUrl: sizes.original || media.url,
            thumbnailUrl: sizes.thumbnail || media.url,
            sizes,
            altText: media.altText || `${prop.name} - ${media.category}`,
            order: media.sortOrder || 0,
            isFeatured: media.isCover || false,
            villas: {
              id: prop.slug,
              slug: prop.slug,
              name: prop.name,
            },
          });
        }
      }

      const content = JSON.stringify(galleryList, null, 2);
      const ok = await storage.put('json/gallery.json', content, 'application/json');
      console.log(`✅ Generated json/gallery.json (${galleryList.length} items)`);
      return ok;
    } catch (err) {
      console.error('❌ Failed to generate json/gallery.json:', err);
      return false;
    }
  }

  /**
   * Generate json/admins.json (Daftar kontak admin WhatsApp untuk reservasi)
   */
  static async generateAdminsJson(): Promise<boolean> {
    try {
      const adminsPayload = [
        {
          id: 1,
          name: 'Admin Reservasi Mamang Aldi',
          whatsapp_number: '6285924104493',
          is_available: true,
          sort_order: 1,
        },
      ];

      const content = JSON.stringify(adminsPayload, null, 2);
      const ok = await storage.put('json/admins.json', content, 'application/json');
      console.log(`✅ Generated json/admins.json (1 admin)`);
      return ok;
    } catch (err) {
      console.error('❌ Failed to generate json/admins.json:', err);
      return false;
    }
  }

  /**
   * Generate json/discounts.json (Daftar promo & diskon villa)
   */
  static async generateDiscountsJson(): Promise<boolean> {
    try {
      const allProps = await db.select().from(properties).where(eq(properties.status, 'published'));
      const discountsData: any[] = [];

      for (const prop of allProps) {
        const pricing = await db
          .select()
          .from(propertyPricing)
          .where(eq(propertyPricing.propertyId, prop.id))
          .then((r) => r[0]);

        const coverMedia = await db
          .select()
          .from(propertyMedia)
          .where(eq(propertyMedia.propertyId, prop.id))
          .orderBy(desc(propertyMedia.isCover), asc(propertyMedia.sortOrder))
          .then((r) => r[0]);

        const bp = Number(pricing?.priceWeekday || 0);

        discountsData.push({
          id: prop.slug || String(prop.id),
          villa_name: prop.name,
          villa_slug: prop.slug,
          villa_thumbnail: coverMedia?.url || '',
          base_price: bp,
          discounts: [],
          updated_at: new Date().toISOString(),
        });
      }

      const payload = {
        _meta: {
          generated_at: new Date().toISOString(),
          total_villas: discountsData.length,
          total_discounts: 0,
        },
        data: discountsData,
      };

      const content = JSON.stringify(payload, null, 2);
      const ok = await storage.put('json/discounts.json', content, 'application/json');
      console.log(`✅ Generated json/discounts.json (${discountsData.length} villas)`);
      return ok;
    } catch (err) {
      console.error('❌ Failed to generate json/discounts.json:', err);
      return false;
    }
  }

  /**
   * Generate snapshot json/reviews.json dari ulasan Google Maps yang tersimpan di DB
   */
  static async generateReviewsJson(): Promise<boolean> {
    try {
      const allReviews = await db
        .select({
          id: propertyReviews.id,
          propertyId: propertyReviews.propertyId,
          authorName: propertyReviews.authorName,
          authorPhotoUrl: propertyReviews.authorPhotoUrl,
          rating: propertyReviews.rating,
          reviewText: propertyReviews.reviewText,
          reviewDate: propertyReviews.reviewDate,
          reviewUrl: propertyReviews.reviewUrl,
          propName: properties.name,
          propSlug: properties.slug,
          gmapsUrl: propertyLocations.gmapsUrl,
        })
        .from(propertyReviews)
        .innerJoin(properties, eq(propertyReviews.propertyId, properties.id))
        .leftJoin(propertyLocations, eq(propertyLocations.propertyId, properties.id))
        .orderBy(desc(propertyReviews.rating), desc(propertyReviews.id));

      const formattedReviews = allReviews.map((r) => ({
        title: r.propName,
        url: r.gmapsUrl || '',
        stars: r.rating,
        name: r.authorName,
        reviewerPhotoUrl: r.authorPhotoUrl || '',
        reviewUrl: r.reviewUrl || '',
        text: r.reviewText || '',
        publishAt: r.reviewDate || '',
      }));

      const content = JSON.stringify(formattedReviews, null, 2);
      const ok = await storage.put('json/reviews.json', content, 'application/json');

      // Update file reviews.json di Next.js
      const nextjsPath = '/opt/mamangaldi/nextjs/app/data/reviews.json';
      try {
        await Bun.write(nextjsPath, content);
      } catch (_) {}

      console.log(`✅ Generated json/reviews.json (${formattedReviews.length} reviews)`);
      this.triggerNextjsRevalidation('reviews').catch(() => {});
      return ok;
    } catch (err) {
      console.error('❌ Failed to generate json/reviews.json:', err);
      return false;
    }
  }

  /**
   * Purge all JSON snapshots from storage and revalidate
   */
  static async purgeAllJson(): Promise<{ success: boolean; purged: string[] }> {
    try {
      const allProps = await db.select().from(properties);
      const filesToPurge = [
        'json/index.json',
        'json/property-types.json',
        'json/admins.json',
        'json/gallery.json',
        'json/calendar.json',
        'json/cafe.json',
        'json/discounts.json',
        'json/reviews.json',
      ];

      for (const prop of allProps) {
        filesToPurge.push(`json/${prop.slug}.json`);
        filesToPurge.push(`galleries/${prop.id}/index.json`);
        filesToPurge.push(`json/availability/${prop.slug}.json`);
      }

      const purged: string[] = [];
      for (const file of filesToPurge) {
        await storage.delete(file);
        purged.push(file);
      }

      await this.triggerNextjsRevalidation('all', undefined, { force: true });
      console.log(`🧹 Purged ${purged.length} JSON cache snapshots`);
      return { success: true, purged };
    } catch (err) {
      console.error('❌ Failed to purge JSON snapshots:', err);
      return { success: false, purged: [] };
    }
  }

  /**
   * Generate json/property-types.json (Daftar taxonomy tipe properti aktif)
   */
  static async generatePropertyTypesJson(): Promise<boolean> {
    try {
      const rows = await db
        .select()
        .from(propertyTypes)
        .where(eq(propertyTypes.isActive, true))
        .orderBy(asc(propertyTypes.sortOrder), asc(propertyTypes.id));

      const counts = await db
        .select({
          propertyType: properties.propertyType,
          count: sql<number>`cast(count(*) as integer)`,
        })
        .from(properties)
        .where(eq(properties.status, 'published'))
        .groupBy(properties.propertyType);

      const countMap = new Map(counts.map((r) => [r.propertyType, r.count]));

      const payload = rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description || '',
        sort_order: row.sortOrder,
        is_active: row.isActive,
        property_count: countMap.get(row.slug) || 0,
      }));

      const content = JSON.stringify(payload, null, 2);
      const ok = await storage.put('json/property-types.json', content, 'application/json');
      console.log(`✅ Generated json/property-types.json (${payload.length} types)`);
      this.triggerNextjsRevalidation('index').catch(() => {});
      return ok;
    } catch (err) {
      console.error('❌ Failed to generate json/property-types.json:', err);
      return false;
    }
  }

  /**
   * Sync All JSON snapshots
   */
  static async syncAll(): Promise<{ success: boolean; details: Record<string, boolean> }> {
    const results: Record<string, boolean> = {};

    results['property-types.json'] = await this.generatePropertyTypesJson();
    results['index.json'] = await this.generateIndexJson();
    results['admins.json'] = await this.generateAdminsJson();
    results['gallery.json'] = await this.generateGalleryJson();
    results['calendar.json'] = await this.generateCalendarJson();
    results['cafe.json'] = await this.generateCafeJson();
    results['discounts.json'] = await this.generateDiscountsJson();
    results['reviews.json'] = await this.generateReviewsJson();

    const allProps = await db.select().from(properties).where(eq(properties.status, 'published'));
    for (const prop of allProps) {
      results[`${prop.slug}.json`] = await this.generateVillaDetailJson(prop.id);
    }

    const allOk = Object.values(results).every(Boolean);

    // Trigger on-demand cache revalidation pada Next.js di Vercel
    // (syncAll hanya dipanggil dari endpoint manual /sync/all)
    await this.triggerNextjsRevalidation('all', undefined, { force: true });

    return { success: allOk, details: results };
  }

  /**
   * Panggil webhook Next.js /api/admin/revalidate untuk purge cache on-demand.
   *
   * Revalidasi OTOMATIS dimatikan secara default (AUTO_REVALIDATE=false):
   * alurnya harus fetch data OTA (Airbnb) dulu, dan JSON R2 diregenerate
   * hanya jika data benar-benar ada/berubah. Tanpa flag ini, background
   * auto-sync (Google 30 dtk, OTA 30 mnt) akan memicu revalidate tiap jalan.
   *
   * Path manual/admin (tombol sync, CRUD) tetap bisa revalidate dengan
   * opts { force: true }.
   */
  static async triggerNextjsRevalidation(type = 'all', slug?: string, opts: { force?: boolean } = {}) {
    const autoEnabled = (process.env.AUTO_REVALIDATE || 'false').toLowerCase() === 'true';
    if (!autoEnabled && !opts.force) {
      console.log(`⏭️ Skip Next.js revalidation (type=${type}${slug ? `, slug=${slug}` : ''}) — AUTO_REVALIDATE=off. JSON R2 tetap diregenerate.`);
      return;
    }
    // P3: satu target saja (localhost). NEXTJS_SITE_URL menunjuk ke domain publik
    // yang lewat Cloudflare lalu kembali ke VPS ini — instance Next.js yang sama
    // dengan 127.0.0.1:3007. localhost langsung = tanpa roundtrip CF + secret
    // tidak keluar ke internet. Kalau Next pindah off-box, kembalikan URL publik.
    const secret = process.env.REVALIDATE_SECRET || '459c8e75876fc9dad887f8069b7aa4ddfac82b0fde4d1d8c';
    const nextjsLocalUrl = process.env.NEXTJS_LOCAL_URL || 'http://127.0.0.1:3007';

    const urlsToCall = [
      `${nextjsLocalUrl}/api/admin/revalidate`,
    ];
    const uniqueUrls = Array.from(new Set(urlsToCall));

    for (const url of uniqueUrls) {
      try {
        await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-revalidate-secret': secret,
          },
          body: JSON.stringify({ type, slug, secret }),
        });
        console.log(`📡 Triggered on-demand revalidation on Next.js (${url}) for type: ${type}`);
      } catch (err: any) {
        // Silently catch if one target is unreachable
        console.warn(`⚠️ Failed to trigger Next.js revalidate at ${url}:`, err.message);
      }
    }
  }
}
