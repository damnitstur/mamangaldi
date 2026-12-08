/**
 * Script: generate-villas-json.ts
 * 
 * Generate app/data/villas-listing.json dari database (Prisma).
 * Format output = sama persis dengan response /api/villas
 * sehingga tidak perlu ubah kode di halaman villas.
 *
 * Jalankan via:
 *   npx tsx scripts/generate-villas-json.ts
 *   atau npm run generate:villas
 */

import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import * as fs from 'fs'
import * as path from 'path'
import * as dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: '.env' })
dotenv.config({ path: '.env.local' })

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error('❌ DATABASE_URL tidak ditemukan di environment')
  process.exit(1)
}

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter } as any)

async function main() {
  console.log('🚀 Generating villas-listing.json dari database...')

  const villas = await prisma.villas.findMany({
    where: {
      isActive: { not: false },
    },
    orderBy: [
      { isFeatured: 'desc' },
      { createdAt: 'desc' },
    ],
    select: {
      id: true,
      id: true,
      slug: true,
      name: true,
      description: true,
      capacity: true,
      bedrooms: true,
      bathrooms: true,
      amenities: true,
      location: true,
      thumbnail: true,
      isFeatured: true,
      isActive: true,
      ratingStr: true,
      summaryPrice: true,
      summaryOriginalPrice: true,
      createdAt: true,
      updatedAt: true,
      base_price: {
        select: {
          priceWeekday: true,
          priceFriday: true,
          priceWeekend: true,
        },
      },
      promotions: {
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          promoType: true,
          discountType: true,
          discountValue: true,
          minStayDays: true,
          advanceBookingDays: true,
          lastMinuteDays: true,
          validFrom: true,
          validUntil: true,
        },
      },
      gallery_images: {
        where: { isFeatured: true },
        select: { imageUrl: true },
        take: 1,
      },
    },
  })

  console.log(`✅ Ditemukan ${villas.length} villa aktif`)

  const parsedVillas = villas.map((villa) => {
    // Parse amenities JSON
    let amenities: Record<string, boolean> = {}
    try {
      amenities = JSON.parse(villa.amenities || '{}')
    } catch {
      // keep empty
    }

    // Parse location JSON — LENGKAP, sama persis dengan /api/villas/[id]
    // Di DB, field location menyimpan SEMUA detail: gmaps, kelebihan, kekurangan, dll
    let loc: Record<string, any> = {}
    try {
      loc = JSON.parse(villa.location || '{}')
    } catch {
      // keep empty
    }

    const locationData = {
      maps_text: loc.maps_text || null,
      maps_url: loc.maps_url || null,
      gmaps: loc.gmaps || null,              // iframe embed Google Maps
      latitude: loc.latitude || null,
      longitude: loc.longitude || null,
      dari_jalan_utama: loc.dari_jalan_utama || null,
      dari_jalan_utama_en: loc.dari_jalan_utama_en || null,
      parkir: loc.parkir || null,
      pemandangan: loc.pemandangan || null,
      pemandangan_en: loc.pemandangan_en || null,
      area: loc.area || null,
      regency: loc.regency || null,
    }

    // Field-field detail yang tersimpan di dalam location JSON di DB
    const pool = loc.pool || {}
    const property = loc.property || {}
    const bed_configuration = loc.bed_configuration || []
    const kelebihan: string[] = loc.kelebihan || []
    const kekurangan: string[] = loc.kekurangan || []
    const additional: any[] = loc.additional || []
    const airbnb_link: string | null = loc.airbnb_link || null
    const ical_url: string | null = loc.ical_url || null

    // Pricing dari relasi base_price
    const bp = villa.base_price
    const pricing = {
      weekday: bp?.priceWeekday || 0,
      friday: bp?.priceFriday || 0,
      weekend: bp?.priceWeekend || 0,
      discounts: villa.promotions.map((p) => ({
        id: p.id,
        name: p.name,
        promo_type: p.promoType,
        discount_type: p.discountType,
        discount_value: p.discountValue,
        min_stay_days: p.minStayDays || null,
        advance_booking_days: p.advanceBookingDays || null,
        last_minute_days: p.lastMinuteDays || null,
        start_date: p.validFrom ? p.validFrom.toISOString().split('T')[0] : null,
        end_date: p.validUntil ? p.validUntil.toISOString().split('T')[0] : null,
      })),
    }

    // Thumbnail: prioritas dari DB thumbnail field
    let thumbnailUrl = villa.thumbnail
    if (thumbnailUrl && thumbnailUrl.includes('/storage/villa-galleries/')) {
      const filename = thumbnailUrl.split('/').pop()
      thumbnailUrl = `/villa-images/${villa.id}/${filename}`
    }

    return {
      id: villa.id,
      id: villa.id,
      slug: villa.slug,
      name: villa.name,
      description: villa.description,
      capacity: villa.capacity,
      bedrooms: villa.bedrooms,
      bathrooms: villa.bathrooms,
      amenities,
      pricing,
      location: locationData,
      pool,
      property,
      bed_configuration,
      kelebihan,
      kekurangan,
      additional,
      airbnb_link,
      ical_url,
      thumbnail: thumbnailUrl,
      isFeatured: villa.isFeatured,
      isActive: villa.isActive,
      rating: villa.ratingStr ? parseFloat(villa.ratingStr) : null,
      summaryPrice: villa.summaryPrice,
      summaryOriginalPrice: villa.summaryOriginalPrice,
      createdAt: villa.createdAt,
      updatedAt: villa.updatedAt,
    }
  })


  const total = parsedVillas.length

  const output = {
    data: parsedVillas,
    links: {
      first: '/api/villas?page=1&per_page=200',
      last: '/api/villas?page=1&per_page=200',
      prev: null,
      next: null,
    },
    meta: {
      current_page: 1,
      from: 1,
      last_page: 1,
      links: [
        { url: null, label: '&laquo; Previous', active: false },
        { url: '/api/villas?page=1&per_page=200', label: '1', active: true },
        { url: null, label: 'Next &raquo;', active: false },
      ],
      path: '/api/villas',
      per_page: total,
      to: total,
      total,
    },
    // Metadata tambahan untuk tracking
    _meta: {
      generated_at: new Date().toISOString(),
      source: 'generate-villas-json.ts',
      villa_count: total,
    },
  }

  const outputPath = path.join(process.cwd(), 'app', 'data', 'villas-listing.json')
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf-8')

  const fileSizeKB = Math.round(fs.statSync(outputPath).size / 1024)
  console.log(`✅ Berhasil: ${outputPath}`)
  console.log(`📦 Ukuran file: ${fileSizeKB} KB`)
  console.log(`🏡 Total villa: ${total}`)
  console.log(`🕒 Generated at: ${output._meta.generated_at}`)
}

main()
  .catch((err) => {
    console.error('❌ Error generate JSON:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
