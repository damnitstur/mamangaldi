/**
 * Script: generate-calendar-json.ts
 *
 * Generate app/data/calendar-listing.json dari database (Prisma).
 * Menyalin data calendarRaw (6 bulan ke depan) dari setiap villa.
 * Format output = sama dengan response /api/calendar
 *
 * Run via: npm run generate:calendar
 */

import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import * as fs from 'fs'
import * as path from 'path'
import * as dotenv from 'dotenv'

dotenv.config({ path: '.env' })
dotenv.config({ path: '.env.local' })

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error('❌ DATABASE_URL tidak ditemukan')
  process.exit(1)
}

const pool = new Pool({ connectionString })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter } as any)

async function main() {
  console.log('🚀 Generating calendar-listing.json dari database...')

  const villas = await prisma.villas.findMany({
    where: { isActive: { not: false } },
    select: {
      id: true,
      slug: true,
      name: true,
      calendarRaw: true,
      base_price: {
        select: {
          priceWeekday: true,
          priceFriday: true,
          priceWeekend: true,
        },
      },
    },
    orderBy: { id: 'asc' },
  })

  console.log(`✅ Ditemukan ${villas.length} villa aktif`)

  const calendarDataList = []

  for (const villa of villas) {
    if (!villa.calendarRaw) {
      // Villa tanpa calendarRaw: buat entry kosong dengan pricing saja
      const bp = villa.base_price
      calendarDataList.push({
        id: villa.id,
        villa_name: villa.name,
        villa_slug: villa.slug,
        slug: villa.slug,
        pricing: {
          weekday: bp?.priceWeekday || 0,
          friday: bp?.priceFriday || 0,
          weekend: bp?.priceWeekend || 0,
        },
        dates: [],
        updated_at: new Date().toISOString(),
      })
      continue
    }

    try {
      const rawData = JSON.parse(villa.calendarRaw)
      // Pastikan ada field yang diperlukan
      calendarDataList.push({
        ...rawData,
        id: rawData.id || villa.id,
        villa_name: rawData.villa_name || villa.name,
        villa_slug: rawData.villa_slug || villa.slug,
        slug: rawData.slug || rawData.villa_slug || villa.slug,
      })
    } catch (e) {
      console.warn(`⚠️  Gagal parse calendarRaw untuk villa ${villa.id} (${villa.name})`)
    }
  }

  const output = {
    success: true,
    data: calendarDataList,
    meta: {
      total_active: calendarDataList.length,
    },
    _meta: {
      generated_at: new Date().toISOString(),
      source: 'generate-calendar-json.ts',
      villa_count: calendarDataList.length,
      note: 'Calendar data is static and cached. Booking availability may not reflect real-time changes.',
    },
  }

  const outputPath = path.join(process.cwd(), 'app', 'data', 'calendar-listing.json')
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf-8')

  const fileSizeKB = Math.round(fs.statSync(outputPath).size / 1024)
  console.log(`✅ Berhasil: ${outputPath}`)
  console.log(`📦 Ukuran file: ${fileSizeKB} KB`)
  console.log(`🏡 Total villa: ${calendarDataList.length}`)
  console.log(`🕒 Generated at: ${output._meta.generated_at}`)
}

main()
  .catch((err) => {
    console.error('❌ Error generate calendar JSON:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    pool.end()
  })
