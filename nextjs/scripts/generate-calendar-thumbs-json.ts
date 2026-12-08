/**
 * Script: generate-calendar-thumbs-json.ts
 *
 * Generate app/data/calendar-thumbs.json dari tabel calendar_thumbnails.
 * Format output = sama dengan response /api/gallery/calendar-thumbs
 *
 * Run via: npm run generate:thumbs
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
  console.log('🚀 Generating calendar-thumbs.json dari database...')

  const thumbnails = await prisma.calendar_thumbnails.findMany({
    orderBy: [
      { id: 'asc' },
      { sortOrder: 'asc' },
    ],
  })

  console.log(`✅ Ditemukan ${thumbnails.length} thumbnail entries`)

  // Group by id — sama dengan logic di route.ts
  const groupedData: Record<string, { header: string | null; gallery: { url: string; category: string | null }[] }> = {}

  for (const thumb of thumbnails) {
    const postIdStr = thumb.id.toString()
    if (!groupedData[postIdStr]) {
      groupedData[postIdStr] = { header: null, gallery: [] }
    }
    if (thumb.type === 'header') {
      groupedData[postIdStr].header = thumb.thumbUrl
    } else {
      groupedData[postIdStr].gallery.push({
        url: thumb.thumbUrl,
        category: thumb.category,
      })
    }
  }

  const output = {
    success: true,
    data: groupedData,
    _meta: {
      generated_at: new Date().toISOString(),
      source: 'generate-calendar-thumbs-json.ts',
      total_villas: Object.keys(groupedData).length,
      total_thumbnails: thumbnails.length,
    },
  }

  const outputPath = path.join(process.cwd(), 'app', 'data', 'calendar-thumbs.json')
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf-8')

  const fileSizeKB = Math.round(fs.statSync(outputPath).size / 1024)
  console.log(`✅ Berhasil: ${outputPath}`)
  console.log(`📦 Ukuran file: ${fileSizeKB} KB`)
  console.log(`🏡 Total villa: ${Object.keys(groupedData).length}`)
  console.log(`🖼️  Total thumbnail: ${thumbnails.length}`)
  console.log(`🕒 Generated at: ${output._meta.generated_at}`)
}

main()
  .catch((err) => {
    console.error('❌ Error generate calendar-thumbs JSON:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    pool.end()
  })
