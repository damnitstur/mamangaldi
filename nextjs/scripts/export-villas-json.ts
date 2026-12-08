/**
 * Export villas data from Next.js database to static JSON
 * Usage: npm run export:data
 */

import { prisma } from '../lib/prisma'
import fs from 'fs/promises'
import path from 'path'

interface VillaDataForJSON {
  id: string
  id: number
  name: string
  slug: string
  description: string
  shortDescription: string | null
  location: string
  googleMapsUrl: string | null
  bedrooms: number
  bathrooms: number
  maxGuests: number
  basePrice: number | null
  thumbnail: string | null
  amenities: any[]
  gallery: any[]
  createdAt: string
  updatedAt: string
}

async function exportVillasToJSON() {
  console.log('🚀 Starting export villas to JSON...\n')

  try {
    // Fetch all villas from Next.js database
    const villas = await prisma.villas.findMany({
      orderBy: { name: 'asc' },
    })

    console.log(`📊 Found ${villas.length} villas in database\n`)

    // Fetch all gallery images
    const allGalleryImages = await prisma.gallery_images.findMany({
      orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }],
    })

    // Transform data for JSON export
    const villaDataForJSON: VillaDataForJSON[] = villas.map((villa: any) => {
      // Parse amenities JSON string
      let amenitiesParsed = []
      try {
        amenitiesParsed = villa.amenities ? JSON.parse(villa.amenities) : []
      } catch (e) {
        console.warn(`⚠️  Failed to parse amenities for villa ${villa.id}`)
      }

      // Filter gallery images for this villa
      const villaGallery = allGalleryImages.filter((img: any) => img.villaId === villa.id)

      return {
        id: villa.id,
        id: villa.id,
        name: villa.name,
        slug: villa.slug,
        description: villa.description,
        shortDescription: villa.shortDescription,
        location: villa.location,
        googleMapsUrl: villa.googleMapsUrl,
        bedrooms: villa.bedrooms,
        bathrooms: villa.bathrooms,
        maxGuests: villa.capacity,
        basePrice: villa.priceWeekday,
        thumbnail: villa.thumbnail,
        amenities: amenitiesParsed,
        gallery: villaGallery.map((img: any) => ({
          id: img.id,
          id: img.id,
          category: img.category,
          imageUrl: img.imageUrl,
          thumbnailUrl: img.thumbnailUrl,
          altText: img.altText,
          order: img.order,
          isFeatured: img.isFeatured,
        })),
        createdAt: villa.createdAt?.toISOString() || new Date().toISOString(),
        updatedAt: villa.updatedAt?.toISOString() || new Date().toISOString(),
      }
    })

    // Ensure output directory exists
    const outputDir = path.join(process.cwd(), 'app', 'data')
    await fs.mkdir(outputDir, { recursive: true })

    // Write to JSON file
    const outputPath = path.join(outputDir, 'villas.json')
    await fs.writeFile(outputPath, JSON.stringify(villaDataForJSON, null, 2))

    console.log(`✅ Exported ${villaDataForJSON.length} villas`)
    console.log(`📁 Saved to: ${outputPath}`)

    // Print summary
    console.log('\n📋 Summary:')
    villaDataForJSON.forEach((villa) => {
      console.log(
        `   • ${villa.name} (${villa.id}): ${villa.gallery.length} images, ${villa.amenities.length} amenities`
      )
    })

    console.log('\n✨ Export completed successfully!')
    console.log('📝 Next step: npm run build && npm run start')
  } catch (error) {
    console.error('❌ Export failed:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

exportVillasToJSON()
