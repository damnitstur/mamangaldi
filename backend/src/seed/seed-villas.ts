import * as crypto from 'crypto';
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
  propertyRooms,
} from '../db/schema';
import { eq } from 'drizzle-orm';

interface RoomSeed {
  name: string;
  floor: number;
  bathroomType?: string;
  notes: string;
}

interface VillaSeed {
  slug: string;
  name: string;
  propertyType: string;
  timezone: string;
  status: string;
  details: {
    about: string;
    additionalNotes?: string;
    houseRules?: string;
    cancellationPolicy?: string;
  };
  capacity: {
    defaultCapacity: number;
    recommendedGuests: number;
    maxGuests: number;
    extraBedCapacity: number;
    extraBedFee: string;
  };
  specs: {
    bedroomCount: number;
    bathroomCount: number;
    floorCount: number;
    buildingCount: number;
    totalArea: string;
    poolType: string;
    poolLength: string;
    poolWidth: string;
    poolDepthShallow: number | null;
    poolDepthDeep: number | null;
  };
  location: {
    address: string;
    city: string;
    latitude: string;
    longitude: string;
    distanceFromMainRoad: string;
    gmapsUrl: string;
    gmapsText: string;
    parking: string;
    parkingCars: number;
    viewType: string | null;
  };
  marketing: {
    pros: string[];
    cons: string[];
  };
  operations: {
    operationalStatus: string;
    checkinTime: string;
    checkoutTime: string;
  };
  rooms: RoomSeed[];
}

const VILLAS: VillaSeed[] = [
  {
    slug: 'suka-alam',
    name: 'Suka Alam',
    propertyType: 'villa',
    timezone: 'Asia/Jakarta',
    status: 'published',
    details: {
      about:
        'villa suka alam, villa ala modern building dengan 2 lantai yang homie, sejuk, serta bali vibes.',
      additionalNotes:
        'gratis 3 kasur lantai ukuran 90x200,paket kasur lantai(bantal, selimut)',
      houseRules:
        'setiap kedatangan harus menunjukan data diri berupa ktp,jam kedatangan pukul : 14:00,jam kepulangan pukul : 12:00,sebelum jam kedatangan harus menunggu diluar villa,check in dini hari akan dianggap menginap selama 2 hari,mohon pengertiannya untuk tidak masuk ke area villa sebelum jam check in tiba, agar villa dapat dibersihkan dengan maksimal',
      cancellationPolicy:
        'dp sebesar 50% untuk pembookingan villa,pelunasan maks h-3 sebelum menginap,down payment',
    },
    capacity: {
      defaultCapacity: 20,
      recommendedGuests: 15,
      maxGuests: 20,
      extraBedCapacity: 5,
      extraBedFee: '50000',
    },
    specs: {
      bedroomCount: 3,
      bathroomCount: 3,
      floorCount: 2,
      buildingCount: 1,
      totalArea: '700',
      poolType: 'private',
      poolLength: '6',
      poolWidth: '3',
      poolDepthShallow: 50,
      poolDepthDeep: 120,
    },
    location: {
      address:
        'Kp Jl. Pakancilan No.003, RT.003/RW.003, Kuta, Kec. Megamendung, Kabupaten Bogor, Jawa Barat 16770',
      city: 'Bogor',
      latitude: '-6.69313808',
      longitude: '106.92454502',
      distanceFromMainRoad: '1,2km',
      gmapsUrl: 'https://maps.app.goo.gl/gMWiZeb2FLgsUxDk7',
      gmapsText: 'suka alam',
      parking: '10 mobil',
      parkingCars: 10,
      viewType: 'gunung gede',
    },
    marketing: {
      pros: [
        'bangunan modern dan nyaman',
        'dekat dengan lapangan bola',
        'view lt.2 menghadap gunung salak dan gunung gede',
        '2 menit ke kebun teh',
        'parkiran yang sangat luas (muat untuk 10 mobil)',
        'terdapat 2 kolam renang (kolam renang villa, dan kolam renang sharing)',
      ],
      cons: [
        'akses ke villa dari jalan raya sekitar 1 kilo',
        'villa tidak dilengkapi dengan halaman',
      ],
    },
    operations: {
      operationalStatus: 'active',
      checkinTime: '14:00',
      checkoutTime: '12:00',
    },
    rooms: [
      {
        name: 'Kamar Utama',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar utama seluas 4 meter persegi dengan kamar mandi dalam',
      },
      {
        name: 'Kamar Kedua',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar kedua seluas 2 meter persegi dengan kamar mandi dalam',
      },
      {
        name: 'Kamar Ketiga',
        floor: 2,
        bathroomType: 'shared',
        notes: 'kamar ketiga seluas 2 meter persegi',
      },
    ],
  },
  {
    slug: 'bumi-ibu-1',
    name: 'Bumi Ibu 1',
    propertyType: 'villa',
    timezone: 'Asia/Jakarta',
    status: 'published',
    details: {
      about:
        'villa bumi ibu 1 adalah villa berkonsep rumah modern minimalis bernuansa tropis dan kekeluargaan.',
      additionalNotes:
        'gratis 4 kasur lantai 90x200 dengan paket bantal dan selimut',
    },
    capacity: {
      defaultCapacity: 20,
      recommendedGuests: 15,
      maxGuests: 20,
      extraBedCapacity: 10,
      extraBedFee: '50000',
    },
    specs: {
      bedroomCount: 4,
      bathroomCount: 4,
      floorCount: 1,
      buildingCount: 1,
      totalArea: '700',
      poolType: 'private',
      poolLength: '7',
      poolWidth: '4',
      poolDepthShallow: 60,
      poolDepthDeep: 140,
    },
    location: {
      address:
        'Jl. Jogjogan No.RT 01/02, Jogjogan, Kec. Cisarua, Kabupaten Bogor, Jawa Barat 16750',
      city: 'Bogor',
      latitude: '-6.66284973',
      longitude: '106.93644334',
      distanceFromMainRoad: '700m',
      gmapsUrl: 'https://maps.app.goo.gl/YEkugMMiufcHM8sp7',
      gmapsText: 'bumi ibu 1',
      parking: '5 mobil',
      parkingCars: 5,
      viewType: null,
    },
    marketing: {
      pros: [
        'berkonsep rumah modern minimalis bernuansa tropis dan kekeluargaan',
        'dekat dengan wisata curug cilember dan coffeshop hits di puncak',
        'akses jalan mobil dan motor enak dilalui',
        'banyak akses jalan untuk ke villa',
        'villa bersih dan nyaman',
      ],
      cons: [
        'view kurang rekomen',
        'bangunan hanya satu lantai',
        'jalanan menuju villa termasuk jalan padat',
      ],
    },
    operations: {
      operationalStatus: 'active',
      checkinTime: '14:00',
      checkoutTime: '12:00',
    },
    rooms: [
      {
        name: 'Kamar Pertama',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar pertama seluas 3 meter persegi dengan kamar mandi dalam',
      },
      {
        name: 'Kamar Kedua',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar kedua seluas 3x2 meter persegi dengan kamar mandi dalam',
      },
      {
        name: 'Kamar Ketiga',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar ketiga seluas 3x2 meter persegi dengan kamar mandi dalam',
      },
      {
        name: 'Kamar Keempat',
        floor: 1,
        bathroomType: 'shared',
        notes: 'kamar keempat seluas 3x2 meter',
      },
    ],
  },
  {
    slug: 'bumi-ibu-2',
    name: 'Bumi Ibu 2',
    propertyType: 'villa',
    timezone: 'Asia/Jakarta',
    status: 'published',
    details: {
      about:
        'villa bumi ibu 2, adalah villa besar berkapasitas maks. 35 orang dengan bangunan mewah serta halaman yang luas',
      additionalNotes: 'gratis 5 kasur lantai dengan paket bantal dan selimut',
    },
    capacity: {
      defaultCapacity: 30,
      recommendedGuests: 25,
      maxGuests: 30,
      extraBedCapacity: 15,
      extraBedFee: '50000',
    },
    specs: {
      bedroomCount: 6,
      bathroomCount: 3,
      floorCount: 2,
      buildingCount: 1,
      totalArea: '700',
      poolType: 'private',
      poolLength: '6',
      poolWidth: '3',
      poolDepthShallow: 60,
      poolDepthDeep: 160,
    },
    location: {
      address:
        '8WMP+4RJ, Jalan citra alam, Jogjogan, Kec. Cisarua, Kabupaten Bogor, Jawa Barat 16750',
      city: 'Bogor',
      latitude: '-6.66664668',
      longitude: '106.93705509',
      distanceFromMainRoad: '1km',
      gmapsUrl: 'https://maps.app.goo.gl/gTv9UZ4DtE2FswhB6',
      gmapsText: 'bumi ibu 2',
      parking: '5 mobil',
      parkingCars: 5,
      viewType: 'pegunungan',
    },
    marketing: {
      pros: [
        'bangunan besar dan mempunyai halaman yang luas',
        'lantai 2 punya view pegunungan',
        'akses jalan yang proper',
        'dekat dengan wisata curug dan coffeshop hits',
        'bisa masuk bus 3/4',
      ],
      cons: ['dekat dengan pemukiman warga', 'toilet hanya ada 3'],
    },
    operations: {
      operationalStatus: 'active',
      checkinTime: '14:00',
      checkoutTime: '12:00',
    },
    rooms: [
      {
        name: 'Kamar Pertama',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar pertama seluas 3x2 meter dengan kamar mandi dalam',
      },
      {
        name: 'Kamar Kedua',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar kedua seluas 3x2 meter dengan kamar mandi dalam',
      },
      {
        name: 'Kamar Ketiga',
        floor: 1,
        bathroomType: 'shared',
        notes: 'kamar ketiga seluas 3x2 meter',
      },
      {
        name: 'Kamar Keempat',
        floor: 1,
        bathroomType: 'shared',
        notes: 'kamar keempat seluas 3x2 meter',
      },
      {
        name: 'Kamar Kelima',
        floor: 2,
        bathroomType: 'shared',
        notes: 'kamar kelima seluas 3x2 meter dan mempunyai balkon',
      },
      {
        name: 'Kamar Keenam',
        floor: 2,
        bathroomType: 'shared',
        notes: 'kamar keenam seluas 3x2 meter',
      },
    ],
  },
  {
    slug: 'manado',
    name: 'Manado',
    propertyType: 'villa',
    timezone: 'Asia/Jakarta',
    status: 'published',
    details: {
      about:
        'villa manado adalah sebuah villa kayu dengan 2 lantai yang sejuk dan asri',
    },
    capacity: {
      defaultCapacity: 20,
      recommendedGuests: 15,
      maxGuests: 20,
      extraBedCapacity: 7,
      extraBedFee: '50000',
    },
    specs: {
      bedroomCount: 3,
      bathroomCount: 2,
      floorCount: 2,
      buildingCount: 1,
      totalArea: '150',
      poolType: 'private',
      poolLength: '5',
      poolWidth: '3',
      poolDepthShallow: null,
      poolDepthDeep: 120,
    },
    location: {
      address:
        'Jalan Kampung Jawa (RT.01/RW.05), Desa Megamendung / Cilember, Kecamatan Megamendung, Kabupaten Bogor, West Java 16770.',
      city: 'Bogor',
      latitude: '-6.64431187',
      longitude: '106.92905366',
      distanceFromMainRoad: '2km',
      gmapsUrl: 'https://maps.app.goo.gl/FUzVCptx1JFso3VK9',
      gmapsText: 'manado',
      parking: 'sharing',
      parkingCars: 0,
      viewType: 'pegunungan',
    },
    marketing: {
      pros: [
        'satu lokasi dengan olive café & resto',
        'kolam renang ada 2',
        'cuaca dingin',
        'jauh dari pemukiman warga',
        'dekat dengan wisata curug',
      ],
      cons: ['jauh dari jalan utama'],
    },
    operations: {
      operationalStatus: 'active',
      checkinTime: '14:00',
      checkoutTime: '12:00',
    },
    rooms: [
      {
        name: 'Kamar Pertama',
        floor: 1,
        bathroomType: 'shared',
        notes: 'kamar pertama seluas 6x4 meter yang terhubung dengan ruang tamu',
      },
      {
        name: 'Kamar Kedua',
        floor: 2,
        bathroomType: 'shared',
        notes: 'kamar kedua berada di lantai 2 seluas 3x2 meter',
      },
      {
        name: 'Kamar Ketiga',
        floor: 2,
        bathroomType: 'shared',
        notes: 'kamar ketiga di lantai 2 seluas 3x2 meter',
      },
    ],
  },
  {
    slug: 'anfield',
    name: 'Anfield',
    propertyType: 'villa',
    timezone: 'Asia/Jakarta',
    status: 'published',
    details: {
      about:
        'villa enfield merupakan villa bebas karaoke dengan udara sejuk serta dekat dengan gunung mas',
    },
    capacity: {
      defaultCapacity: 15,
      recommendedGuests: 10,
      maxGuests: 15,
      extraBedCapacity: 0,
      extraBedFee: '0',
    },
    specs: {
      bedroomCount: 4,
      bathroomCount: 4,
      floorCount: 1,
      buildingCount: 1,
      totalArea: '150',
      poolType: 'private',
      poolLength: '4',
      poolWidth: '4',
      poolDepthShallow: null,
      poolDepthDeep: 120,
    },
    location: {
      address:
        'Tugu utara kp.sampay Dusun lll cisarua, Jl. Raya Puncak, RT.03/RW.03, Tugu Utara, Kec. Cisarua, Kabupaten Bogor, Jawa Barat 16750',
      city: 'Bogor',
      latitude: '-6.68207433',
      longitude: '106.95310255',
      distanceFromMainRoad: '250m',
      gmapsUrl: 'https://maps.app.goo.gl/TZaCYurr44wLMkYA7',
      gmapsText: 'anfield',
      parking: '3 mobil',
      parkingCars: 3,
      viewType: 'pegunungan',
    },
    marketing: {
      pros: [
        'villa bebas berisik',
        'akses villa dekat dengan jalan utama',
        'dekat dengan gunung mas',
      ],
      cons: ['parkiran terbilang kecil'],
    },
    operations: {
      operationalStatus: 'active',
      checkinTime: '14:00',
      checkoutTime: '12:00',
    },
    rooms: [
      {
        name: 'Kamar Pertama',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar pertama seluas 3x2 meter dengan kamar mandi dalam',
      },
      {
        name: 'Kamar Kedua',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar kedua seluas 3x2 meter dengan kamar mandi dalam',
      },
      {
        name: 'Kamar Ketiga',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar ketiga seluas 3x2 meter dengan kamar mandi dalam',
      },
      {
        name: 'Kamar Keempat',
        floor: 1,
        bathroomType: 'ensuite',
        notes: 'kamar keempat seluas 3x2 meter dengan kamar mandi dalam',
      },
    ],
  },
];

async function run() {
  for (const v of VILLAS) {
    const existing = await db
      .select()
      .from(properties)
      .where(eq(properties.slug, v.slug))
      .then((r) => r[0]);

    let propertyId: number;
    if (existing) {
      propertyId = existing.id;
      console.log(`~ Updating existing property: ${v.name} (id=${propertyId})`);
    } else {
      const [inserted] = await db
        .insert(properties)
        .values({
          uuid: crypto.randomUUID(),
          slug: v.slug,
          name: v.name,
          propertyType: v.propertyType,
          timezone: v.timezone,
          status: v.status,
        })
        .returning({ id: properties.id });
      propertyId = inserted.id;
      console.log(`+ Inserted property: ${v.name} (id=${propertyId})`);
    }

    await db
      .insert(propertyDetails)
      .values({
        propertyId,
        about: v.details.about,
        additionalNotes: v.details.additionalNotes ?? null,
        houseRules: v.details.houseRules ?? null,
        cancellationPolicy: v.details.cancellationPolicy ?? null,
      })
      .onConflictDoUpdate({
        target: propertyDetails.propertyId,
        set: {
          about: v.details.about,
          additionalNotes: v.details.additionalNotes ?? null,
          houseRules: v.details.houseRules ?? null,
          cancellationPolicy: v.details.cancellationPolicy ?? null,
          updatedAt: new Date(),
        },
      });

    await db
      .insert(propertyCapacity)
      .values({ propertyId, ...v.capacity })
      .onConflictDoUpdate({
        target: propertyCapacity.propertyId,
        set: { ...v.capacity, updatedAt: new Date() },
      });

    await db
      .insert(propertySpecs)
      .values({ propertyId, ...v.specs })
      .onConflictDoUpdate({
        target: propertySpecs.propertyId,
        set: { ...v.specs, updatedAt: new Date() },
      });

    await db
      .insert(propertyLocations)
      .values({ propertyId, ...v.location })
      .onConflictDoUpdate({
        target: propertyLocations.propertyId,
        set: { ...v.location, updatedAt: new Date() },
      });

    const prosObj = v.marketing.pros.map((s) => ({ advantage: s.trim() }));
    const consObj = v.marketing.cons.map((s) => ({ disadvantage: s.trim() }));
    await db
      .insert(propertyMarketing)
      .values({ propertyId, pros: prosObj, cons: consObj })
      .onConflictDoUpdate({
        target: propertyMarketing.propertyId,
        set: { pros: prosObj, cons: consObj, updatedAt: new Date() },
      });

    await db
      .insert(propertyOperations)
      .values({
        propertyId,
        ...v.operations,
        bankName: process.env.DEFAULT_BANK_NAME || 'BCA',
        bankAccountNumber: process.env.DEFAULT_BANK_ACCOUNT_NUMBER || '-',
        bankAccountName: process.env.DEFAULT_BANK_ACCOUNT_NAME || 'MAMANG ALDI',
      })
      .onConflictDoUpdate({
        target: propertyOperations.propertyId,
        set: { ...v.operations, updatedAt: new Date() },
      });

    await db.insert(propertyPricing).values({ propertyId }).onConflictDoNothing();

    const existingRooms = await db
      .select()
      .from(propertyRooms)
      .where(eq(propertyRooms.propertyId, propertyId));
    if (existingRooms.length === 0 && v.rooms.length > 0) {
      await db.insert(propertyRooms).values(
        v.rooms.map((r) => ({
          propertyId,
          name: r.name,
          floor: r.floor,
          bathroomType: r.bathroomType ?? null,
          notes: r.notes,
        }))
      );
    }
  }

  console.log('✅ Done updating all 5 villas for Mamang Aldi!');
  process.exit(0);
}

run().catch((err) => {
  console.error('❌ Seed error:', err);
  process.exit(1);
});
