/**
 * Script: generate-discounts-json.ts
 *
 * Generate app/data/discounts-listing.json dari database.
 * Berisi villa-villa yang memiliki promosi aktif beserta kalkulasi harga diskon.
 * Format = sama persis dengan response /api/discounts
 *
 * Run via: npm run generate:discounts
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
  console.log('🚀 Generating discounts-listing.json dari database...')

  const now = new Date()

  // Ambil SEMUA villa aktif beserta promotions (aktif atau tidak)
  // Sehingga JSON bisa dipakai untuk filter di-memory (bukan hanya yang aktif sekarang)
  const villas = await prisma.villas.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      thumbnail: true,
      updatedAt: true,
      base_price: {
        select: { priceWeekday: true },
      },
      pricing_rules: {
        where: { isActive: true },
        select: {
          startDate: true,
          endDate: true,
          adjustmentType: true,
          adjustmentValue: true,
          priority: true,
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
          validFrom: true,
          validUntil: true,
        },
      },
    },
    orderBy: { id: 'asc' },
  })

  console.log(`✅ Ditemukan ${villas.length} villa aktif`)

  const data = villas
    .filter((villa) => villa.promotions.length > 0) // Hanya villa yang punya promosi
    .map((villa) => {
      const basePrice = villa.base_price?.priceWeekday || 0

      return {
        id: villa.id,
        villa_name: villa.name,
        villa_slug: villa.slug,
        villa_thumbnail: villa.thumbnail,
        base_price: basePrice,
        discounts: villa.promotions.map((p) => {
          const targetDate = p.validFrom || now
          let adjustedPrice = basePrice

          // Apply pricing rules
          const rules = [...villa.pricing_rules].sort((a, b) => (b.priority || 0) - (a.priority || 0))
          for (const rule of rules) {
            const start = new Date(rule.startDate)
            const end = new Date(rule.endDate)
            if (targetDate >= start && targetDate <= end) {
              if (rule.adjustmentType === 'fixed_price') {
                adjustedPrice = rule.adjustmentValue
              } else if (rule.adjustmentType === 'percentage') {
                adjustedPrice = basePrice + basePrice * (rule.adjustmentValue / 100)
              } else if (rule.adjustmentType === 'fixed_amount') {
                adjustedPrice = basePrice + rule.adjustmentValue
              }
              break
            }
          }

          let discountedPrice = adjustedPrice
          if (p.discountType === 'percentage') {
            discountedPrice = adjustedPrice * (1 - p.discountValue / 100)
          } else if (p.discountType === 'fixed_amount') {
            discountedPrice = adjustedPrice - p.discountValue
          }

          return {
            id: p.id,
            name: p.name,
            promo_type: p.promoType,
            discount: p.discountValue,
            discount_type: p.discountType,
            discount_value: p.discountValue,
            start_date: p.validFrom ? new Date(p.validFrom).toISOString().split('T')[0] : null,
            end_date: p.validUntil ? new Date(p.validUntil).toISOString().split('T')[0] : null,
            original_price: adjustedPrice,
            discounted_price: Math.max(0, discountedPrice),
          }
        }),
        updated_at: villa.updatedAt,
      }
    })

  const output = {
    success: true,
    data,
    meta: { total_active: data.length },
    _meta: {
      generated_at: now.toISOString(),
      source: 'generate-discounts-json.ts',
      villa_with_discounts: data.length,
      note: 'Validity check (validFrom/validUntil) is done at runtime in the API route.',
    },
  }

  const outputPath = path.join(process.cwd(), 'app', 'data', 'discounts-listing.json')
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf-8')

  const fileSizeKB = Math.round(fs.statSync(outputPath).size / 1024)
  console.log(`✅ Berhasil: ${outputPath}`)
  console.log(`📦 Ukuran file: ${fileSizeKB} KB`)
  console.log(`🎁 Villa dengan diskon: ${data.length}`)
  console.log(`🕒 Generated at: ${output._meta.generated_at}`)
}

main()
  .catch((err) => {
    console.error('❌ Error generate discounts JSON:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
    pool.end()
  })
