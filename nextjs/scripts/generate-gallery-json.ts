/**
 * Script: generate-gallery-json.ts
 * 
 * Generate app/data/gallery-listing.json dari database (Prisma).
 * Format output = sama dengan response /api/gallery
 * sehingga gallery page langsung jalan tanpa query DB.
 *
 * Run via: npm run generate:gallery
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
  console.log('🚀 Generating gallery-listing.json dari database...')

  const images = await prisma.gallery_images.findMany({
    orderBy: [
      { isFeatured: 'desc' },
      { order: 'asc' },
      { createdAt: 'desc' },
    ],
    include: {
      villas: {
        select: {
          id: true,
          id: true,
          slug: true,
          name: true,
        },
      },
    },
  })

  console.log(`✅ Ditemukan ${images.length} gambar gallery`)

  const transformedImages = images.map((image: any) => {
    const { originalUrl, ...rest } = image
    return {
      id: rest.id,
      villaId: rest.villaId,
      id: rest.id,
      category: rest.category,
      imageUrl: rest.imageUrl,
      thumbnailUrl: rest.thumbnailUrl,
      altText: rest.altText,
      order: rest.order,
      isFeatured: rest.isFeatured,
      createdAt: rest.createdAt,
      updatedAt: rest.updatedAt,
      villas: rest.villas,
    }
  })

  const total = transformedImages.length

  const output = {
    data: transformedImages,
    links: {
      first: '/api/gallery?page=1&per_page=1000',
      last: '/api/gallery?page=1&per_page=1000',
      prev: null,
      next: null,
    },
    meta: {
      current_page: 1,
      from: 1,
      last_page: 1,
      per_page: total,
      to: total,
      total,
    },
    _meta: {
      generated_at: new Date().toISOString(),
      source: 'generate-gallery-json.ts',
      image_count: total,
    },
  }

  const outputPath = path.join(process.cwd(), 'app', 'data', 'gallery-listing.json')
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf-8')

  const fileSizeKB = Math.round(fs.statSync(outputPath).size / 1024)
  console.log(`✅ Berhasil: ${outputPath}`)
  console.log(`📦 Ukuran file: ${fileSizeKB} KB`)
  console.log(`🖼️  Total gambar: ${total}`)
  console.log(`🕒 Generated at: ${output._meta.generated_at}`)
}

main()
  .catch((err) => {
    console.error('❌ Error generate gallery JSON:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    pool.end()
  })
