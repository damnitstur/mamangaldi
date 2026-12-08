import { Hono } from 'hono';
import { db } from '../db';
import {
  properties,
  propertyDetails,
  propertyCapacity,
  propertySpecs,
  propertyLocations,
  propertyMarketing,
  propertyOperations,
  propertyPricing,
  propertyReviews,
  propertyRooms,
  propertyBeds,
  propertyFaqs,
  amenities,
  propertyAmenities,
} from '../db/schema';
import { eq, sql, desc, asc, ilike, and } from 'drizzle-orm';
import { buildVillaData, JsonGeneratorService } from '../services/json-generator';
import { authMiddleware } from '../middleware/auth';
import { randomUUID } from 'crypto';

// Sub-modules
import { locationApp } from './villas/location';
import { pricingApp } from './villas/pricing';
import { galleryApp } from './villas/gallery';
import { otaApp } from './villas/ota';
import { resolveProperty } from './villas/helpers';

const villasApp = new Hono();

// ─── MOUNT SUB-MODULES ──────────────────────────────────────────────────────
villasApp.route('/', locationApp);
villasApp.route('/', pricingApp);
villasApp.route('/', galleryApp);
villasApp.route('/', otaApp);

// ─── 1. LIST VILLAS ─────────────────────────────────────────────────────────
villasApp.get('/', async (c) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const perPage = parseInt(c.req.query('per_page') || '20');
    const search = c.req.query('search') || '';
    const isFeatured = c.req.query('is_featured');
    const status = c.req.query('status') || 'published';

    const conditions = [];
    if (status !== 'all') {
      conditions.push(eq(properties.status, status));
    }
    if (isFeatured !== undefined) {
      conditions.push(eq(properties.isFeatured, isFeatured === 'true'));
    }
    if (search) {
      conditions.push(ilike(properties.name, `%${search}%`));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [totalCountResult] = await db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(properties)
      .where(whereClause);

    const total = totalCountResult?.count || 0;
    const offset = (page - 1) * perPage;

    const propList = await db
      .select()
      .from(properties)
      .where(whereClause)
      .orderBy(desc(properties.isFeatured), asc(properties.name))
      .limit(perPage)
      .offset(offset);

    const data = await Promise.all(propList.map((p) => buildVillaData(p)));

    return c.json({
      success: true,
      data,
      meta: {
        current_page: page,
        per_page: perPage,
        total,
        last_page: Math.ceil(total / perPage) || 1,
      },
    });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 2. DETAIL VILLA ────────────────────────────────────────────────────────
villasApp.get('/:idOrSlug', async (c) => {
  try {
    const prop = await resolveProperty(c.req.param('idOrSlug'));

    if (!prop) {
      return c.json({ success: false, message: 'Villa not found' }, 404);
    }

    const data = await buildVillaData(prop);
    return c.json({ success: true, data });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 3. CREATE VILLA (TRANSACTIONAL) ────────────────────────────────────────
villasApp.post('/', authMiddleware, async (c) => {
  try {
    const body = await c.req.json();

    if (!body.name) {
      return c.json({ success: false, message: 'Nama villa wajib diisi' }, 400);
    }

    const slug =
      body.slug ||
      body.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const uuid = randomUUID();

    const newProperty = await db.transaction(async (tx) => {
      // 1. Insert Property induk
      const [prop] = await tx
        .insert(properties)
        .values({
          uuid,
          name: body.name,
          slug,
          propertyType: body.property_type || 'villa',
          timezone: body.timezone || 'Asia/Jakarta',
          status: body.status || 'published',
          isFeatured: !!body.is_featured,
        })
        .returning();

      const propertyId = prop.id;

      // 2. Insert Details
      await tx.insert(propertyDetails).values({
        propertyId,
        about: body.tentang_villa || body.description || body.about || '',
        additionalNotes: body.additional || body.additional_notes || null,
        houseRules: body.house_rules || null,
        cancellationPolicy: body.cancellation_policy || null,
        customAmenities: Array.isArray(body.custom_facilities || body.custom_amenities)
          ? (body.custom_facilities || body.custom_amenities).filter((s: any) => typeof s === 'string' && s.trim())
          : [],
        acNotes: body.ac_notes ?? body.acNotes ?? null,
      });

      // 3. Insert Capacity
      const cap = body.kapasitas || body.capacity || 2;
      const recGuests = body.kapasitas_rekomendasi || body.recommended_guests || cap;
      const maxGuests = body.kapasitas_max || body.max_guests || cap;
      const extraBedCap = body.max_extrabed || body.extra_bed_capacity || 0;
      const extraBedFee = body.biaya_extrabed || body.extra_bed_fee || 0;
      await tx.insert(propertyCapacity).values({
        propertyId,
        defaultCapacity: Number(cap),
        recommendedGuests: Number(recGuests),
        maxGuests: Number(maxGuests),
        extraBedCapacity: Number(extraBedCap),
        extraBedFee: String(extraBedFee),
      });

      // 4. Insert Specs
      await tx.insert(propertySpecs).values({
        propertyId,
        bedroomCount: body.bedroom || body.bedrooms || 1,
        bathroomCount: body.bathroom || body.bathrooms || 1,
        floorCount: body.jumlah_lantai || body.floor_count || 1,
        buildingCount: body.jumlah_bangunan || body.building_count || 1,
        totalArea: body.luas_total || body.total_area ? String(body.luas_total || body.total_area) : null,
        poolType: body.pool_type || (body.private_pool ? 'private' : 'none'),
        poolLength: body.pool_length ? String(body.pool_length) : null,
        poolWidth: body.pool_width ? String(body.pool_width) : null,
        poolDepthShallow: body.pool_depth_shallow ? parseInt(String(body.pool_depth_shallow)) : null,
        poolDepthDeep: body.pool_depth_deep ? parseInt(String(body.pool_depth_deep)) : null,
        poolRules: body.pool_rules || null,
        floatiesIncluded: body.floaties_included !== undefined ? !!body.floaties_included : (body.floaties !== undefined ? !!body.floaties : false),
        floatiesIsFree: body.floaties_is_free !== undefined ? !!body.floaties_is_free : true,
        floatiesFee: body.floaties_fee ? String(body.floaties_fee) : '0',
      });

      // 5. Insert Locations
      await tx.insert(propertyLocations).values({
        propertyId,
        address: body.address || body.alamat || null,
        city: body.city || 'Puncak',
        latitude: body.latitude ? String(body.latitude) : null,
        longitude: body.longitude ? String(body.longitude) : null,
        distanceFromMainRoad: body.distance_from_main_road || body.dari_jalan_utama || null,
        gmapsUrl: body.gmaps_url || body.maps_url || body.gmaps || null,
        gmapsText: body.gmaps_text || body.maps_text || body.name,
        parking: body.parking || body.parkir || null,
        parkingCars: body.parkir_mobil !== undefined ? Number(body.parkir_mobil) : (body.parking_cars !== undefined ? Number(body.parking_cars) : 0),
        parkingMotorcycles: body.parkir_motor !== undefined ? Number(body.parkir_motor) : (body.parking_motorcycles !== undefined ? Number(body.parking_motorcycles) : 0),
        viewType: body.view_type || body.pemandangan || null,
      });

      // 6. Insert Marketing
      await tx.insert(propertyMarketing).values({
        propertyId,
        rating: body.rating ? String(body.rating) : '5.00',
        reviewCount:
          body.review_count !== undefined
            ? Number(body.review_count)
            : body.reviews_count !== undefined
            ? Number(body.reviews_count)
            : 0,
        pros: body.kelebihan || body.pros || [],
        cons: body.kekurangan || body.cons || [],
        seoTitle: body.seo_title || null,
        seoDescription: body.seo_description || null,
        airbnbLink: body.airbnb_link || null,
      });

      // 6.1 Insert Reviews (top 5 reviews)
      if (body.reviews && Array.isArray(body.reviews) && body.reviews.length > 0) {
        await tx.insert(propertyReviews).values(
          body.reviews.slice(0, 5).map((r: any) => ({
            propertyId,
            authorName: r.author_name || r.name || 'Tamu Google Maps',
            authorPhotoUrl: r.author_photo_url || r.reviewerPhotoUrl || null,
            rating: Number(r.rating || r.stars || 5),
            reviewText: r.review_text || r.text || '',
            reviewDate: r.review_date || r.publishAt || null,
            publishedAtDate: r.published_at_date ? new Date(r.published_at_date) : null,
            reviewUrl: r.review_url || r.reviewUrl || null,
          }))
        );
      }

      // 7. Insert Operations
      await tx.insert(propertyOperations).values({
        propertyId,
        operationalStatus: body.operational_status || 'active',
        checkinTime: body.checkin_time || '14:00',
        checkoutTime: body.checkout_time || '12:00',
        picName: body.pic_name || null,
        picPhone: body.pic_phone || null,
        internalNotes: body.internal_notes || null,
        bankName: body.bank_name || body.bankName || 'BCA',
        bankAccountNumber: body.bank_account_number || body.bankAccountNumber || process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-',
        bankAccountName: body.bank_account_name || body.bankAccountName || process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI',
      });

      // 8. Insert Pricing
      const pricing = body.pricing || {};
      const discounts = body.discounts !== undefined ? body.discounts : body.diskon;
      await tx.insert(propertyPricing).values({
        propertyId,
        priceWeekday: String(pricing.weekday || body.price_weekday || 0),
        priceFriday: String(pricing.friday || body.price_friday || 0),
        priceWeekend: String(pricing.weekend || body.price_weekend || 0),
        cleaningFee: String(body.cleaning_fee || 0),
        depositAmount: String(body.deposit_amount || 0),
        discounts: discounts || [],
      });

      // 9. Insert Amenities
      const amenityKeys = [
        'private_pool', 'wifi', 'kitchen_set', 'karaoke', 'water_heater', 'alat_bbq',
        'biliard', 'tenis', 'gathering_space', 'playground', 'floaties', 'smart_tv',
        'rooftop', 'mountain_view', 'ac'
      ];
      const selectedSlugs: string[] = [];
      for (const k of amenityKeys) {
        if (body[k] === true || body[k] === 'true' || body[k] === 1 || body[k] === '1') {
          selectedSlugs.push(k);
        }
      }
      if (Array.isArray(body.amenities)) {
        for (const item of body.amenities) {
          const s = typeof item === 'string' ? item : item?.slug;
          if (s && !selectedSlugs.includes(s)) selectedSlugs.push(s);
        }
      }
      if (selectedSlugs.length > 0) {
        const allAmenities = await tx.select().from(amenities);
        const slugToId = new Map(allAmenities.map((a) => [a.slug, a.id]));
        const toInsert = [];
        for (const slug of selectedSlugs) {
          let aId = slugToId.get(slug);
          if (!aId) {
            const label = slug.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
            const [createdAmenity] = await tx
              .insert(amenities)
              .values({ name: label, slug, category: 'facility' })
              .onConflictDoNothing()
              .returning({ id: amenities.id });
            if (createdAmenity) {
              aId = createdAmenity.id;
              slugToId.set(slug, aId);
            }
          }
          if (aId) {
            toInsert.push({ propertyId, amenityId: aId });
          }
        }
        if (toInsert.length > 0) {
          await tx.insert(propertyAmenities).values(toInsert);
        }
      }

      // 10. Insert Rooms & Beds
      const roomsInput = body.rooms || body.room_configurations;
      if (Array.isArray(roomsInput) && roomsInput.length > 0) {
        for (let rIdx = 0; rIdx < roomsInput.length; rIdx++) {
          const r = roomsInput[rIdx];
          const [newRoom] = await tx
            .insert(propertyRooms)
            .values({
              propertyId,
              name: r.name || `Kamar ${rIdx + 1}`,
              floor: Number(r.floor || 1),
              capacity: Number(r.capacity || 2),
              bathroomType: r.bathroom_type || r.bathroomType || null,
              notes: r.notes || null,
            })
            .returning();

          const bedsInput = r.beds || r.bed_configuration;
          if (Array.isArray(bedsInput) && bedsInput.length > 0) {
            await tx.insert(propertyBeds).values(
              bedsInput.map((b: any) => ({
                propertyRoomId: newRoom.id,
                bedType: b.bed_type || b.type || 'double',
                quantity: Number(b.quantity || b.count || 1),
                size: b.size || null,
              }))
            );
          }
        }
      } else if (Array.isArray(body.bed_configuration) && body.bed_configuration.length > 0) {
        const [newRoom] = await tx
          .insert(propertyRooms)
          .values({
            propertyId,
            name: 'Kamar 1',
            floor: 1,
            capacity: Number(cap),
          })
          .returning();

        await tx.insert(propertyBeds).values(
          body.bed_configuration.map((b: any) => ({
            propertyRoomId: newRoom.id,
            bedType: b.type || b.bed_type || 'double',
            quantity: Number(b.count || b.quantity || 1),
            size: b.size || null,
          }))
        );
      }

      // 12. FAQ Properti
      if (Array.isArray(body.faqs) && body.faqs.length > 0) {
        const validFaqs = body.faqs
          .filter((f: any) => f && f.question?.trim() && f.answer?.trim())
          .map((f: any, idx: number) => ({
            propertyId,
            question: f.question.trim(),
            answer: f.answer.trim(),
            sortOrder: typeof f.sort_order === 'number' ? f.sort_order : idx,
          }));
        if (validFaqs.length > 0) {
          await tx.insert(propertyFaqs).values(validFaqs);
        }
      }

      return prop;
    });

    // Otomatis generate snapshot JSON
    await JsonGeneratorService.generateIndexJson();
    await JsonGeneratorService.generateVillaDetailJson(newProperty.id);
    await JsonGeneratorService.generateReviewsJson();

    const fullData = await buildVillaData(newProperty);
    return c.json({ success: true, message: 'Villa berhasil dibuat', data: fullData }, 201);
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 4. UPDATE VILLA ────────────────────────────────────────────────────────
villasApp.put('/:id', authMiddleware, async (c) => {
  try {
    const propParam = c.req.param('id');
    const body = await c.req.json();

    const existing = await resolveProperty(propParam);

    if (!existing) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }
    const id = existing.id;

    await db.transaction(async (tx) => {
      // 1. Update Property
      await tx
        .update(properties)
        .set({
          name: body.name !== undefined ? body.name : existing.name,
          slug: body.slug !== undefined ? body.slug : existing.slug,
          status: body.status !== undefined ? body.status : existing.status,
          propertyType: body.property_type !== undefined ? body.property_type : existing.propertyType,
          timezone: body.timezone !== undefined ? body.timezone : existing.timezone,
          isFeatured: body.is_featured !== undefined ? !!body.is_featured : existing.isFeatured,
          updatedAt: new Date(),
        })
        .where(eq(properties.id, id));

      // 2. Update Details
      const hasDetailsUpdate =
        body.description !== undefined ||
        body.about !== undefined ||
        body.tentang_villa !== undefined ||
        body.house_rules !== undefined ||
        body.cancellation_policy !== undefined ||
        body.additional !== undefined ||
        body.additional_notes !== undefined ||
        body.custom_facilities !== undefined ||
        body.custom_amenities !== undefined ||
        body.ac_notes !== undefined ||
        body.acNotes !== undefined;

      if (hasDetailsUpdate) {
        const aboutVal = body.tentang_villa ?? body.description ?? body.about;
        const notesVal = body.additional ?? body.additional_notes;
        const acNotesVal = body.ac_notes !== undefined ? body.ac_notes : body.acNotes;
        const customAmVal = Array.isArray(body.custom_facilities || body.custom_amenities)
          ? (body.custom_facilities || body.custom_amenities).filter((s: any) => typeof s === 'string' && s.trim())
          : undefined;

        await tx
          .insert(propertyDetails)
          .values({
            propertyId: id,
            about: aboutVal || '',
            additionalNotes: notesVal || null,
            houseRules: body.house_rules || null,
            cancellationPolicy: body.cancellation_policy || null,
            customAmenities: customAmVal || [],
            acNotes: acNotesVal ?? null,
          })
          .onConflictDoUpdate({
            target: propertyDetails.propertyId,
            set: {
              ...(aboutVal !== undefined ? { about: aboutVal } : {}),
              ...(notesVal !== undefined ? { additionalNotes: notesVal } : {}),
              ...(body.house_rules !== undefined ? { houseRules: body.house_rules } : {}),
              ...(body.cancellation_policy !== undefined ? { cancellationPolicy: body.cancellation_policy } : {}),
              ...(customAmVal !== undefined ? { customAmenities: customAmVal } : {}),
              ...(acNotesVal !== undefined ? { acNotes: acNotesVal || null } : {}),
              updatedAt: new Date(),
            },
          });
      }

      // 3. Update Capacity
      const hasCapUpdate =
        body.capacity !== undefined ||
        body.kapasitas !== undefined ||
        body.max_guests !== undefined ||
        body.kapasitas_max !== undefined ||
        body.recommended_guests !== undefined ||
        body.kapasitas_rekomendasi !== undefined ||
        body.extra_bed_capacity !== undefined ||
        body.max_extrabed !== undefined ||
        body.extra_bed_fee !== undefined ||
        body.biaya_extrabed !== undefined;

      if (hasCapUpdate) {
        const capVal = body.kapasitas !== undefined ? body.kapasitas : body.capacity;
        const capInt = capVal !== undefined ? parseInt(String(capVal)) : undefined;
        const maxGuestsVal = body.kapasitas_max !== undefined ? parseInt(String(body.kapasitas_max)) : (body.max_guests !== undefined ? parseInt(String(body.max_guests)) : capInt);
        const recGuestsVal = body.kapasitas_rekomendasi !== undefined ? parseInt(String(body.kapasitas_rekomendasi)) : (body.recommended_guests !== undefined ? parseInt(String(body.recommended_guests)) : capInt);
        const extraBedCapVal = body.max_extrabed !== undefined ? parseInt(String(body.max_extrabed)) : (body.extra_bed_capacity !== undefined ? parseInt(String(body.extra_bed_capacity)) : undefined);
        const extraBedFeeVal = body.biaya_extrabed !== undefined ? String(body.biaya_extrabed) : (body.extra_bed_fee !== undefined ? String(body.extra_bed_fee) : undefined);

        await tx
          .insert(propertyCapacity)
          .values({
            propertyId: id,
            defaultCapacity: capInt ?? 2,
            recommendedGuests: recGuestsVal ?? 2,
            maxGuests: maxGuestsVal ?? 2,
            extraBedCapacity: extraBedCapVal ?? 0,
            extraBedFee: extraBedFeeVal ?? '0',
          })
          .onConflictDoUpdate({
            target: propertyCapacity.propertyId,
            set: {
              ...(capInt !== undefined ? { defaultCapacity: capInt } : {}),
              ...(recGuestsVal !== undefined ? { recommendedGuests: recGuestsVal } : {}),
              ...(maxGuestsVal !== undefined ? { maxGuests: maxGuestsVal } : {}),
              ...(extraBedCapVal !== undefined ? { extraBedCapacity: extraBedCapVal } : {}),
              ...(extraBedFeeVal !== undefined ? { extraBedFee: extraBedFeeVal } : {}),
              updatedAt: new Date(),
            },
          });
      }

      // 4. Update Specs
      const hasSpecsUpdate =
        body.bedrooms !== undefined ||
        body.bedroom !== undefined ||
        body.bathrooms !== undefined ||
        body.bathroom !== undefined ||
        body.pool_type !== undefined ||
        body.pool_length !== undefined ||
        body.pool_width !== undefined ||
        body.pool_depth_shallow !== undefined ||
        body.pool_depth_deep !== undefined ||
        body.pool_rules !== undefined ||
        body.floaties_included !== undefined ||
        body.floaties_is_free !== undefined ||
        body.floaties_fee !== undefined ||
        body.total_area !== undefined ||
        body.luas_total !== undefined ||
        body.floor_count !== undefined ||
        body.jumlah_lantai !== undefined ||
        body.building_count !== undefined ||
        body.jumlah_bangunan !== undefined;

      if (hasSpecsUpdate) {
        const bedCount = body.bedroom !== undefined ? body.bedroom : body.bedrooms;
        const bathCount = body.bathroom !== undefined ? body.bathroom : body.bathrooms;
        const floorCount = body.jumlah_lantai !== undefined ? body.jumlah_lantai : body.floor_count;
        const bldCount = body.jumlah_bangunan !== undefined ? body.jumlah_bangunan : body.building_count;
        const totArea = body.luas_total !== undefined ? body.luas_total : body.total_area;

        const specUpdates: any = { updatedAt: new Date() };
        if (bedCount !== undefined) specUpdates.bedroomCount = bedCount ? parseInt(String(bedCount)) : null;
        if (bathCount !== undefined) specUpdates.bathroomCount = bathCount ? parseInt(String(bathCount)) : null;
        if (floorCount !== undefined) specUpdates.floorCount = floorCount ? parseInt(String(floorCount)) : null;
        if (bldCount !== undefined) specUpdates.buildingCount = bldCount ? parseInt(String(bldCount)) : null;
        if (totArea !== undefined) specUpdates.totalArea = totArea ? String(totArea) : null;
        if (body.pool_type !== undefined) specUpdates.poolType = body.pool_type;
        if (body.pool_length !== undefined) specUpdates.poolLength = body.pool_length ? String(body.pool_length) : null;
        if (body.pool_width !== undefined) specUpdates.poolWidth = body.pool_width ? String(body.pool_width) : null;
        if (body.pool_depth_shallow !== undefined) specUpdates.poolDepthShallow = body.pool_depth_shallow ? parseInt(String(body.pool_depth_shallow)) : null;
        if (body.pool_depth_deep !== undefined) specUpdates.poolDepthDeep = body.pool_depth_deep ? parseInt(String(body.pool_depth_deep)) : null;
        if (body.pool_rules !== undefined) specUpdates.poolRules = body.pool_rules;
        if (body.floaties_included !== undefined) specUpdates.floatiesIncluded = !!body.floaties_included;
        if (body.floaties_is_free !== undefined) specUpdates.floatiesIsFree = !!body.floaties_is_free;
        if (body.floaties_fee !== undefined) specUpdates.floatiesFee = String(body.floaties_fee);

        await tx
          .insert(propertySpecs)
          .values({
            propertyId: id,
            bedroomCount: specUpdates.bedroomCount ?? 1,
            bathroomCount: specUpdates.bathroomCount ?? 1,
            floorCount: specUpdates.floorCount ?? 1,
            buildingCount: specUpdates.buildingCount ?? 1,
            totalArea: specUpdates.totalArea ?? null,
            poolType: specUpdates.poolType ?? 'none',
            poolLength: specUpdates.poolLength ?? null,
            poolWidth: specUpdates.poolWidth ?? null,
            poolDepthShallow: specUpdates.poolDepthShallow ?? null,
            poolDepthDeep: specUpdates.poolDepthDeep ?? null,
            poolRules: specUpdates.poolRules ?? null,
            floatiesIncluded: specUpdates.floatiesIncluded ?? false,
            floatiesIsFree: specUpdates.floatiesIsFree ?? true,
            floatiesFee: specUpdates.floatiesFee ?? '0',
          })
          .onConflictDoUpdate({
            target: propertySpecs.propertyId,
            set: specUpdates,
          });
      }

      // 5. Update Locations
      const hasLocationUpdate =
        body.address !== undefined ||
        body.alamat !== undefined ||
        body.city !== undefined ||
        body.gmaps_url !== undefined ||
        body.maps_url !== undefined ||
        body.gmaps !== undefined ||
        body.gmaps_text !== undefined ||
        body.maps_text !== undefined ||
        body.latitude !== undefined ||
        body.longitude !== undefined ||
        body.parking !== undefined ||
        body.parkir !== undefined ||
        body.parking_cars !== undefined ||
        body.parkir_mobil !== undefined ||
        body.parking_motorcycles !== undefined ||
        body.parkir_motor !== undefined ||
        body.view_type !== undefined ||
        body.pemandangan !== undefined ||
        body.distance_from_main_road !== undefined ||
        body.dari_jalan_utama !== undefined;

      if (hasLocationUpdate) {
        const addressVal = body.address !== undefined ? body.address : body.alamat;
        const gmapsUrlVal =
          body.maps_url !== undefined
            ? body.maps_url
            : body.gmaps_url !== undefined
            ? body.gmaps_url
            : undefined;
        const latVal = body.latitude !== undefined ? (body.latitude ? String(body.latitude) : null) : undefined;
        const lngVal = body.longitude !== undefined ? (body.longitude ? String(body.longitude) : null) : undefined;
        const gmapsVal =
          body.gmaps !== undefined
            ? body.gmaps
            : (latVal && lngVal)
            ? `<iframe src="https://maps.google.com/maps?q=${latVal},${lngVal}&hl=id&z=15&output=embed" width="100%" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>`
            : undefined;
        const gmapsTextVal = body.gmaps_text !== undefined ? body.gmaps_text : body.maps_text;
        const parkingVal = body.parking !== undefined ? body.parking : body.parkir;
        const carsVal = body.parkir_mobil !== undefined ? Number(body.parkir_mobil) : (body.parking_cars !== undefined ? Number(body.parking_cars) : undefined);
        const motorsVal = body.parkir_motor !== undefined ? Number(body.parkir_motor) : (body.parking_motorcycles !== undefined ? Number(body.parking_motorcycles) : undefined);
        const viewTypeVal = body.view_type !== undefined ? body.view_type : body.pemandangan;
        const distVal =
          body.distance_from_main_road !== undefined
            ? body.distance_from_main_road
            : body.dari_jalan_utama;

        const updateData: any = {
          updatedAt: new Date(),
        };
        if (addressVal !== undefined) updateData.address = addressVal;
        if (body.city !== undefined) updateData.city = body.city;
        if (latVal !== undefined) updateData.latitude = latVal;
        if (lngVal !== undefined) updateData.longitude = lngVal;
        if (gmapsUrlVal !== undefined) updateData.gmapsUrl = gmapsUrlVal;
        if (gmapsVal !== undefined) updateData.gmaps = gmapsVal;
        if (gmapsTextVal !== undefined) updateData.gmapsText = gmapsTextVal;
        if (parkingVal !== undefined) updateData.parking = parkingVal;
        if (carsVal !== undefined) updateData.parkingCars = carsVal;
        if (motorsVal !== undefined) updateData.parkingMotorcycles = motorsVal;
        if (viewTypeVal !== undefined) updateData.viewType = viewTypeVal;
        if (distVal !== undefined) updateData.distanceFromMainRoad = distVal;

        const existingLoc = await tx
          .select()
          .from(propertyLocations)
          .where(eq(propertyLocations.propertyId, id))
          .then((r) => r[0]);

        if (existingLoc) {
          await tx
            .update(propertyLocations)
            .set(updateData)
            .where(eq(propertyLocations.propertyId, id));
        } else {
          await tx.insert(propertyLocations).values({
            propertyId: id,
            address: addressVal || null,
            city: body.city || 'Puncak',
            latitude: latVal || null,
            longitude: lngVal || null,
            distanceFromMainRoad: distVal || null,
            gmapsUrl: gmapsUrlVal || null,
            gmaps: gmapsVal || null,
            gmapsText: gmapsTextVal || existing.name,
            parking: parkingVal || null,
            parkingCars: carsVal || 0,
            parkingMotorcycles: motorsVal || 0,
            viewType: viewTypeVal || null,
          });
        }
      }

      // 6. Update Pricing
      if (body.pricing || body.price_weekday || body.discounts !== undefined || body.diskon !== undefined) {
        const p = body.pricing || {};
        const discounts = body.discounts !== undefined ? body.discounts : body.diskon;
        await tx
          .insert(propertyPricing)
          .values({
            propertyId: id,
            priceWeekday: String(p.weekday || body.price_weekday || 0),
            priceFriday: String(p.friday || body.price_friday || 0),
            priceWeekend: String(p.weekend || body.price_weekend || 0),
            discounts: discounts || [],
          })
          .onConflictDoUpdate({
            target: propertyPricing.propertyId,
            set: {
              ...(p.weekday !== undefined ? { priceWeekday: String(p.weekday) } : body.price_weekday ? { priceWeekday: String(body.price_weekday) } : {}),
              ...(p.friday !== undefined ? { priceFriday: String(p.friday) } : body.price_friday ? { priceFriday: String(body.price_friday) } : {}),
              ...(p.weekend !== undefined ? { priceWeekend: String(p.weekend) } : body.price_weekend ? { priceWeekend: String(body.price_weekend) } : {}),
              ...(discounts !== undefined ? { discounts } : {}),
              updatedAt: new Date(),
            },
          });
      }

      // 7. Update Marketing
      if (
        body.rating !== undefined ||
        body.review_count !== undefined ||
        body.reviews_count !== undefined ||
        body.kelebihan !== undefined ||
        body.pros !== undefined ||
        body.kekurangan !== undefined ||
        body.cons !== undefined ||
        body.seo_title !== undefined ||
        body.seo_description !== undefined ||
        body.airbnb_link !== undefined
      ) {
        const ratingVal = body.rating !== undefined ? String(body.rating) : undefined;
        const reviewCountVal =
          body.review_count !== undefined
            ? Number(body.review_count)
            : body.reviews_count !== undefined
            ? Number(body.reviews_count)
            : undefined;

        await tx
          .insert(propertyMarketing)
          .values({
            propertyId: id,
            rating: ratingVal || '5.00',
            reviewCount: reviewCountVal || 0,
            pros: body.kelebihan || body.pros || [],
            cons: body.kekurangan || body.cons || [],
            seoTitle: body.seo_title || null,
            seoDescription: body.seo_description || null,
            airbnbLink: body.airbnb_link || null,
          })
          .onConflictDoUpdate({
            target: propertyMarketing.propertyId,
            set: {
              ...(ratingVal !== undefined ? { rating: ratingVal } : {}),
              ...(reviewCountVal !== undefined ? { reviewCount: reviewCountVal } : {}),
              ...(body.kelebihan !== undefined || body.pros !== undefined
                ? { pros: body.kelebihan || body.pros }
                : {}),
              ...(body.kekurangan !== undefined || body.cons !== undefined
                ? { cons: body.kekurangan || body.cons }
                : {}),
              ...(body.seo_title !== undefined ? { seoTitle: body.seo_title } : {}),
              ...(body.seo_description !== undefined ? { seoDescription: body.seo_description } : {}),
              ...(body.airbnb_link !== undefined ? { airbnbLink: body.airbnb_link } : {}),
              updatedAt: new Date(),
            },
          });
      }

      // 8. Update Reviews (ambil maksimal 5 review)
      if (body.reviews && Array.isArray(body.reviews)) {
        await tx.delete(propertyReviews).where(eq(propertyReviews.propertyId, id));
        if (body.reviews.length > 0) {
          await tx.insert(propertyReviews).values(
            body.reviews.slice(0, 5).map((r: any) => ({
              propertyId: id,
              authorName: r.author_name || r.name || 'Tamu Google Maps',
              authorPhotoUrl: r.author_photo_url || r.reviewerPhotoUrl || null,
              rating: Number(r.rating || r.stars || 5),
              reviewText: r.review_text || r.text || '',
              reviewDate: r.review_date || r.publishAt || null,
              publishedAtDate: r.published_at_date ? new Date(r.published_at_date) : null,
              reviewUrl: r.review_url || r.reviewUrl || null,
            }))
          );
        }
      }

      // 9. Update Operations
      const hasOperationsUpdate =
        body.checkin_time !== undefined ||
        body.checkout_time !== undefined ||
        body.pic_name !== undefined ||
        body.pic_phone !== undefined ||
        body.operational_status !== undefined ||
        body.internal_notes !== undefined ||
        body.bank_name !== undefined || body.bankName !== undefined ||
        body.bank_account_number !== undefined || body.bankAccountNumber !== undefined ||
        body.bank_account_name !== undefined || body.bankAccountName !== undefined;

      if (hasOperationsUpdate) {
        await tx
          .insert(propertyOperations)
          .values({
            propertyId: id,
            checkinTime: body.checkin_time || '14:00',
            checkoutTime: body.checkout_time || '12:00',
            picName: body.pic_name || null,
            picPhone: body.pic_phone || null,
            operationalStatus: body.operational_status || 'active',
            internalNotes: body.internal_notes || null,
            bankName: body.bank_name || body.bankName || 'BCA',
            bankAccountNumber: body.bank_account_number || body.bankAccountNumber || process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-',
            bankAccountName: body.bank_account_name || body.bankAccountName || process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI',
          })
          .onConflictDoUpdate({
            target: propertyOperations.propertyId,
            set: {
              ...(body.checkin_time !== undefined ? { checkinTime: body.checkin_time } : {}),
              ...(body.checkout_time !== undefined ? { checkoutTime: body.checkout_time } : {}),
              ...(body.pic_name !== undefined ? { picName: body.pic_name } : {}),
              ...(body.pic_phone !== undefined ? { picPhone: body.pic_phone } : {}),
              ...(body.operational_status !== undefined ? { operationalStatus: body.operational_status } : {}),
              ...(body.internal_notes !== undefined ? { internalNotes: body.internal_notes } : {}),
              ...(body.bank_name !== undefined ? { bankName: body.bank_name } : {}),
              ...(body.bankName !== undefined ? { bankName: body.bankName } : {}),
              ...(body.bank_account_number !== undefined ? { bankAccountNumber: body.bank_account_number } : {}),
              ...(body.bankAccountNumber !== undefined ? { bankAccountNumber: body.bankAccountNumber } : {}),
              ...(body.bank_account_name !== undefined ? { bankAccountName: body.bank_account_name } : {}),
              ...(body.bankAccountName !== undefined ? { bankAccountName: body.bankAccountName } : {}),
              updatedAt: new Date(),
            },
          });
      }

      // 10. Update Amenities
      const amenityKeys = [
        'private_pool', 'wifi', 'kitchen_set', 'karaoke', 'water_heater', 'alat_bbq',
        'biliard', 'tenis', 'gathering_space', 'playground', 'floaties', 'smart_tv',
        'rooftop', 'mountain_view', 'ac'
      ];
      const hasAmenityUpdate =
        amenityKeys.some((k) => body[k] !== undefined) ||
        body.amenities !== undefined;

      if (hasAmenityUpdate) {
        const selectedSlugs: string[] = [];
        for (const k of amenityKeys) {
          if (body[k] === true || body[k] === 'true' || body[k] === 1 || body[k] === '1') {
            selectedSlugs.push(k);
          }
        }
        if (Array.isArray(body.amenities)) {
          for (const item of body.amenities) {
            const s = typeof item === 'string' ? item : item?.slug;
            if (s && !selectedSlugs.includes(s)) selectedSlugs.push(s);
          }
        } else if (body.amenities && typeof body.amenities === 'object') {
          for (const [slug, val] of Object.entries(body.amenities)) {
            if (val && !selectedSlugs.includes(slug)) selectedSlugs.push(slug);
          }
        }

        await tx.delete(propertyAmenities).where(eq(propertyAmenities.propertyId, id));

        if (selectedSlugs.length > 0) {
          const allAmenities = await tx.select().from(amenities);
          const slugToId = new Map(allAmenities.map((a) => [a.slug, a.id]));
          const toInsert = [];
          for (const slug of selectedSlugs) {
            let aId = slugToId.get(slug);
            if (!aId) {
              const label = slug.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
              const [createdAmenity] = await tx
                .insert(amenities)
                .values({ name: label, slug, category: 'facility' })
                .onConflictDoNothing()
                .returning({ id: amenities.id });
              if (createdAmenity) {
                aId = createdAmenity.id;
                slugToId.set(slug, aId);
              }
            }
            if (aId) {
              toInsert.push({ propertyId: id, amenityId: aId });
            }
          }
          if (toInsert.length > 0) {
            await tx.insert(propertyAmenities).values(toInsert);
          }
        }
      }

      // 11. Update Rooms & Beds
      const roomsInput = body.rooms || body.room_configurations;
      if (Array.isArray(roomsInput)) {
        await tx.delete(propertyRooms).where(eq(propertyRooms.propertyId, id));
        for (let rIdx = 0; rIdx < roomsInput.length; rIdx++) {
          const r = roomsInput[rIdx];
          const [newRoom] = await tx
            .insert(propertyRooms)
            .values({
              propertyId: id,
              name: r.name || `Kamar ${rIdx + 1}`,
              floor: Number(r.floor || 1),
              capacity: Number(r.capacity || 2),
              bathroomType: r.bathroom_type || r.bathroomType || null,
              notes: r.notes || null,
            })
            .returning();

          const bedsInput = r.beds || r.bed_configuration;
          if (Array.isArray(bedsInput) && bedsInput.length > 0) {
            await tx.insert(propertyBeds).values(
              bedsInput.map((b: any) => ({
                propertyRoomId: newRoom.id,
                bedType: b.bed_type || b.type || 'double',
                quantity: Number(b.quantity || b.count || 1),
                size: b.size || null,
              }))
            );
          }
        }
      } else if (Array.isArray(body.bed_configuration) && body.bed_configuration.length > 0) {
        await tx.delete(propertyRooms).where(eq(propertyRooms.propertyId, id));
        const [newRoom] = await tx
          .insert(propertyRooms)
          .values({
            propertyId: id,
            name: 'Kamar 1',
            floor: 1,
            capacity: 2,
          })
          .returning();

        await tx.insert(propertyBeds).values(
          body.bed_configuration.map((b: any) => ({
            propertyRoomId: newRoom.id,
            bedType: b.type || b.bed_type || 'double',
            quantity: Number(b.count || b.quantity || 1),
            size: b.size || null,
          }))
        );
      }

      // 12. Update FAQ Properti
      if (body.faqs !== undefined && Array.isArray(body.faqs)) {
        await tx.delete(propertyFaqs).where(eq(propertyFaqs.propertyId, id));
        const validFaqs = body.faqs
          .filter((f: any) => f && f.question?.trim() && f.answer?.trim())
          .map((f: any, idx: number) => ({
            propertyId: id,
            question: f.question.trim(),
            answer: f.answer.trim(),
            sortOrder: typeof f.sort_order === 'number' ? f.sort_order : idx,
          }));
        if (validFaqs.length > 0) {
          await tx.insert(propertyFaqs).values(validFaqs);
        }
      }
    });

    // Otomatis regenerate file static JSON
    await JsonGeneratorService.generateIndexJson();
    await JsonGeneratorService.generateVillaDetailJson(id);
    await JsonGeneratorService.generateReviewsJson();

    const updated = await db
      .select()
      .from(properties)
      .where(eq(properties.id, id))
      .then((r) => r[0]);

    const data = await buildVillaData(updated);
    return c.json({ success: true, message: 'Villa berhasil diperbarui', data });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

// ─── 5. DELETE VILLA ────────────────────────────────────────────────────────
villasApp.delete('/:id', authMiddleware, async (c) => {
  try {
    const id = parseInt(c.req.param('id') || '0');

    const existing = await db
      .select()
      .from(properties)
      .where(eq(properties.id, id))
      .then((r) => r[0]);

    if (!existing) {
      return c.json({ success: false, message: 'Villa tidak ditemukan' }, 404);
    }

    await db.delete(properties).where(eq(properties.id, id));

    // Regenerate static JSON
    await JsonGeneratorService.generateIndexJson();
    await JsonGeneratorService.generateReviewsJson();

    return c.json({ success: true, message: 'Villa berhasil dihapus' });
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500);
  }
});

export default villasApp;
