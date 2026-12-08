/**
 * Update Villa Thumbnails to use local gallery images
 * Manual script to update villa media.thumbnail to point to first synced gallery image
 * Usage: npx tsx scripts/update-villa-thumbnails.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function updateVillaThumbnails(): Promise<void> {
  console.log('🔄 Starting villa thumbnail update...\n')

  try {
    // Get all villas with their gallery images
    const villas = await prisma.villas.findMany({
      select: {
        id: true,
        name: true,
        media: true,
        id: true,
      },
    })

    console.log(`📊 Found ${villas.length} villas\n`)

    let successCount = 0
    let skipCount = 0

    for (const villa of villas) {
      try {
        const media = villa.media ? JSON.parse(villa.media) : { gallery: [] }

        // Get first gallery image for this villa
        const firstGalleryImage = await prisma.gallery_images.findFirst({
          where: { id: villa.id },
          select: { imageUrl: true },
          orderBy: { createdAt: 'asc' },
        })

        if (!firstGalleryImage) {
          console.log(`   ⏭️  Skipped (no gallery images): ${villa.name}`)
          skipCount++
          continue
        }

        // Update media.thumbnail
        media.thumbnail = firstGalleryImage.imageUrl
        media.gallery = media.gallery || []

        // Update villa
        await prisma.villas.update({
          where: { id: villa.id },
          data: { media: JSON.stringify(media) },
        })

        console.log(`   ✓ ${villa.name} -> ${firstGalleryImage.imageUrl}`)
        successCount++
      } catch (error) {
        console.error(`   ✗ Error processing villa ${villa.name}:`, error)
      }
    }

    console.log(`\n✅ Thumbnail update complete!`)
    console.log(`   Success: ${successCount}`)
    console.log(`   Skipped: ${skipCount}`)
    console.log(`   Total: ${successCount + skipCount}`)
  } catch (error) {
    console.error('❌ Error during update process:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the update
updateVillaThumbnails().catch((error) => {
  console.error('Fatal error:', error)
  process.exit(1)
})
