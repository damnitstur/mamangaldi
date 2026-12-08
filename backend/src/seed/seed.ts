import { db } from '../db';
import {
  users,
  amenities,
  properties,
  propertyDetails,
  propertyCapacity,
  propertySpecs,
  propertyLocations,
  propertyMarketing,
  propertyOperations,
  propertyPricing,
  propertyMedia,
  propertyAmenities,
  cafeCategories,
  cafeProducts,
} from '../db/schema';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import { JsonGeneratorService } from '../services/json-generator';

async function seed() {
  console.log('🌱 Memulai proses seeding database Mamang Aldi...');

  // 1. Seed Admin User
  console.log('👤 Seeding admin user...');
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('adminpassword123', salt);

  await db
    .insert(users)
    .values({
      name: 'Admin Mamang Aldi',
      email: 'admin@mamangaldi.com',
      passwordHash,
      role: 'admin',
    })
    .onConflictDoNothing({ target: users.email });

  // 2. Seed Master Amenities
  console.log('✨ Seeding master amenities...');
  const masterAmenities = [
    { name: 'Kolam Renang Pribadi', slug: 'private_pool', icon: 'pool', category: 'outdoor' },
    { name: 'Karaoke', slug: 'karaoke', icon: 'mic', category: 'entertainment' },
    { name: 'WiFi Kecepatan Tinggi', slug: 'wifi', icon: 'wifi', category: 'facility' },
    { name: 'Pemanas Air / Water Heater', slug: 'water_heater', icon: 'bath', category: 'facility' },
    { name: 'Kitchen Set Lengkap', slug: 'kitchen_set', icon: 'kitchen', category: 'kitchen' },
    { name: 'Alat BBQ', slug: 'alat_bbq', icon: 'flame', category: 'outdoor' },
    { name: 'Meja Biliard', slug: 'biliard', icon: 'game', category: 'entertainment' },
    { name: 'Ruang Kumpul Luas', slug: 'gathering_space', icon: 'users', category: 'indoor' },
    { name: 'Floaties Kolam', slug: 'floaties', icon: 'sun', category: 'outdoor' },
    { name: 'Smart TV & Netflix', slug: 'smart_tv', icon: 'tv', category: 'entertainment' },
    { name: 'Rooftop Pegunungan', slug: 'rooftop', icon: 'mountain', category: 'view' },
    { name: 'Pemandangan Gunung', slug: 'mountain_view', icon: 'mountain', category: 'view' },
  ];

  for (const a of masterAmenities) {
    await db.insert(amenities).values(a).onConflictDoNothing({ target: amenities.slug });
  }

  const allAmenities = await db.select().from(amenities);
  const amenityMap = new Map(allAmenities.map((a) => [a.slug, a.id]));

  // 3. Seed Cafe Nu Sae
  console.log('☕ Seeding Cafe Nu Sae (Kategori & Produk)...');
  const catList = [
    { name: 'Signature Coffee', slug: 'signature-coffee', sortOrder: 1 },
    { name: 'Tea & Refreshers', slug: 'tea-refreshers', sortOrder: 2 },
    { name: 'Main Course', slug: 'main-course', sortOrder: 3 },
    { name: 'Snacks & Bites', slug: 'snacks-bites', sortOrder: 4 },
  ];

  const categoryMap = new Map<string, number>();
  for (const c of catList) {
    const [cat] = await db
      .insert(cafeCategories)
      .values(c)
      .onConflictDoUpdate({ target: cafeCategories.slug, set: { name: c.name } })
      .returning();
    categoryMap.set(c.slug, cat.id);
  }

  const sampleProducts = [
    {
      categorySlug: 'tea-refreshers',
      name: 'Teh Leci (Ice)',
      slug: 'teh-leci-ice',
      description:
        'Teh segar dengan buah leci manis pilihan dan es batu menyegarkan, cocok dinikmati di udara sejuk Puncak.',
      price: '25000',
      imageUrl: '/images/villas/kopinusae/tehleci(ice).webp',
      isFeatured: true,
      sortOrder: 1,
      tags: ['signature', 'cold', 'bestseller'],
    },
    {
      categorySlug: 'signature-coffee',
      name: 'Kopi Susu Nu Sae',
      slug: 'kopi-susu-nu-sae',
      description: 'Espresso blend premium dipadu susu segar dan gula aren alami khas racikan barista Nu Sae.',
      price: '28000',
      imageUrl: '/images/villas/kopinusae/kopinusae.webp',
      isFeatured: true,
      sortOrder: 2,
      tags: ['signature', 'cold', 'favorite'],
    },
    {
      categorySlug: 'signature-coffee',
      name: 'Americano Puncak Breeze',
      slug: 'americano-puncak-breeze',
      description: 'Double shot espresso dari biji kopi Nusantara pilihan dengan aroma yang clean dan bold.',
      price: '22000',
      imageUrl: null,
      isFeatured: false,
      sortOrder: 3,
      tags: ['hot', 'cold'],
    },
    {
      categorySlug: 'snacks-bites',
      name: 'Pisang Goreng Keju Aren',
      slug: 'pisang-goreng-keju-aren',
      description: 'Pisang tanduk renyah bertabur keju cheddar melimpah dan drizzle saus gula aren hangat.',
      price: '25000',
      imageUrl: null,
      isFeatured: true,
      sortOrder: 4,
      tags: ['bestseller', 'snack'],
    },
    {
      categorySlug: 'main-course',
      name: 'Nasi Goreng Nu Sae Spesial',
      slug: 'nasi-goreng-nu-sae-spesial',
      description: 'Nasi goreng bumbu rempah dengan suwiran ayam gurih, telur mata sapi, acar segar, dan kerupuk.',
      price: '38000',
      imageUrl: null,
      isFeatured: false,
      sortOrder: 5,
      tags: ['main-course'],
    },
  ];

  for (const p of sampleProducts) {
    const categoryId = categoryMap.get(p.categorySlug);
    if (categoryId) {
      await db
        .insert(cafeProducts)
        .values({
          categoryId,
          name: p.name,
          slug: p.slug,
          description: p.description,
          price: p.price,
          imageUrl: p.imageUrl,
          isFeatured: p.isFeatured,
          isAvailable: true,
          sortOrder: p.sortOrder,
          tags: p.tags,
        })
        .onConflictDoNothing({ target: cafeProducts.slug });
    }
  }

  // 4. Seed Villas dari nextjs/app/data/villas.json
  console.log('🏡 Seeding Villas dari local villas.json...');
  try {
    const localJsonPath = path.resolve('../nextjs/app/data/villas.json');
    const rawData = await fs.readFile(localJsonPath, 'utf-8');
    const villas = JSON.parse(rawData);

    for (const v of villas) {
      // Periksa apakah properti sudah ada
      const existing = await db
        .select()
        .from(properties)
        .where(properties.slug.getSQL() ? undefined : undefined)
        .then(() => null);

      const [prop] = await db
        .insert(properties)
        .values({
          uuid: randomUUID(),
          slug: v.slug,
          name: v.name,
          propertyType: 'villa',
          status: 'published',
          isFeatured: !!v.isFeatured,
        })
        .onConflictDoUpdate({
          target: properties.slug,
          set: { name: v.name, isFeatured: !!v.isFeatured },
        })
        .returning();

      const propertyId = prop.id;

      // Details
      await db
        .insert(propertyDetails)
        .values({
          propertyId,
          about: v.description || '',
          additionalNotes: v.rules?.additional_notes || null,
          houseRules: v.rules?.house_rules || null,
          cancellationPolicy: v.rules?.cancellation_policy || null,
        })
        .onConflictDoNothing({ target: propertyDetails.propertyId });

      // Capacity
      await db
        .insert(propertyCapacity)
        .values({
          propertyId,
          defaultCapacity: v.capacity || 2,
          recommendedGuests: v.recommended_guests || v.capacity || 2,
          maxGuests: v.max_capacity || v.capacity || 2,
          extraBedCapacity: v.extra_bed_capacity || 0,
          extraBedFee: String(v.extra_bed_fee || 0),
        })
        .onConflictDoNothing({ target: propertyCapacity.propertyId });

      // Specs
      await db
        .insert(propertySpecs)
        .values({
          propertyId,
          bedroomCount: v.bedrooms || 1,
          bathroomCount: v.bathrooms || 1,
          floorCount: v.property?.jumlah_lantai ? parseInt(v.property.jumlah_lantai) : 1,
          buildingCount: v.property?.jumlah_bangunan ? parseInt(v.property.jumlah_bangunan) : 1,
          totalArea: v.property?.luas_total ? String(v.property.luas_total) : null,
          poolLength: v.pool?.length ? String(v.pool.length) : null,
          poolWidth: v.pool?.width ? String(v.pool.width) : null,
          poolDepthShallow: v.pool?.depth_shallow ? parseInt(v.pool.depth_shallow) : null,
          poolDepthDeep: v.pool?.depth_deep ? parseInt(v.pool.depth_deep) : null,
        })
        .onConflictDoNothing({ target: propertySpecs.propertyId });

      // Locations
      await db
        .insert(propertyLocations)
        .values({
          propertyId,
          address: v.location?.address || null,
          city: v.location?.area || 'Puncak',
          latitude: v.location?.latitude ? String(v.location.latitude) : null,
          longitude: v.location?.longitude ? String(v.location.longitude) : null,
          distanceFromMainRoad: v.location?.dari_jalan_utama || null,
          gmapsUrl: v.location?.gmaps || v.location?.maps_url || null,
          gmapsText: v.location?.maps_text || v.name,
          parking: v.location?.parkir || null,
          viewType: v.location?.pemandangan || null,
        })
        .onConflictDoNothing({ target: propertyLocations.propertyId });

      // Marketing
      await db
        .insert(propertyMarketing)
        .values({
          propertyId,
          rating: v.rating ? String(v.rating) : '5.00',
          reviewCount: v.review_count || 0,
          pros: v.kelebihan || [],
          cons: v.kekurangan || [],
          seoTitle: v.name,
          seoDescription: v.description,
          airbnbLink: v.airbnb_link || null,
        })
        .onConflictDoNothing({ target: propertyMarketing.propertyId });

      // Operations
      await db
        .insert(propertyOperations)
        .values({
          propertyId,
          operationalStatus: v.isActive !== false ? 'active' : 'inactive',
          checkinTime: v.operational?.checkin_time || '14:00',
          checkoutTime: v.operational?.checkout_time || '12:00',
        })
        .onConflictDoNothing({ target: propertyOperations.propertyId });

      // Pricing
      await db
        .insert(propertyPricing)
        .values({
          propertyId,
          priceWeekday: String(v.pricing?.weekday || 0),
          priceFriday: String(v.pricing?.friday || 0),
          priceWeekend: String(v.pricing?.weekend || 0),
        })
        .onConflictDoNothing({ target: propertyPricing.propertyId });

      // Media
      const gallery = v.media?.gallery || [];
      for (let i = 0; i < gallery.length; i++) {
        await db.insert(propertyMedia).values({
          propertyId,
          url: gallery[i],
          altText: `${v.name} foto ${i + 1}`,
          category: i === 0 ? 'exterior' : 'general',
          isCover: i === 0,
          sortOrder: i,
        });
      }

      // Amenities mapping
      if (v.amenities && typeof v.amenities === 'object') {
        for (const [key, val] of Object.entries(v.amenities)) {
          if (val === true && amenityMap.has(key)) {
            const amenityId = amenityMap.get(key)!;
            await db.insert(propertyAmenities).values({
              propertyId,
              amenityId,
            });
          }
        }
      }
    }
  } catch (err) {
    console.error('⚠️ Gagal membaca local villas.json, lanjut ke sync:', err);
  }

  // 5. Generate & Publish JSON
  console.log('📑 Men-generate static JSON (index.json, {slug}.json, calendar.json, cafe.json)...');
  const syncResult = await JsonGeneratorService.syncAll();
  console.log('🎉 Hasil generate static JSON:', syncResult);

  console.log('✅ Seeding selesai dengan sukses!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Error saat seeding:', err);
  process.exit(1);
});
