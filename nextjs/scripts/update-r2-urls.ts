/**
 * Update R2 URLs in database to use correct Public URL
 * Run: tsx scripts/update-r2-urls.ts
 */

import { PrismaClient } from '@prisma/client'
import { config } from 'dotenv'
import { resolve } from 'path'

// Load environment variables
config({ path: resolve(process.cwd(), '.env.local') })

const prisma = new PrismaClient()

const OLD_URL = 'pub-179c1ba622424d6e9fc1b7aff7cda546.r2.dev' // Old development R2 URL
const NEW_URL = 'storage.itstur.tech' // Updated to use custom domain

async function updateR2Urls() {
  try {
    console.log('\n🔄 Updating R2 URLs in database...\n')
    console.log(`Old URL: ${OLD_URL}`)
    console.log(`New URL: ${NEW_URL}\n`)

    // Find all images with old URL
    const images = await prisma.gallery_images.findMany({
      where: {
        imageUrl: {
          contains: OLD_URL,
        },
      },
      select: {
        id: true,
        imageUrl: true,
      },
    })

    console.log(`Found ${images.length} images to update\n`)

    if (images.length === 0) {
      console.log('✅ No images need updating')
      await prisma.$disconnect()
      return
    }

    // Update each image
    let updated = 0
    for (const image of images) {
      const newUrl = image.imageUrl.replace(OLD_URL, NEW_URL)

      await prisma.gallery_images.update({
        where: { id: image.id },
        data: { imageUrl: newUrl },
      })

      updated++
      if (updated % 50 === 0) {
        console.log(`  Updated ${updated}/${images.length}...`)
      }
    }

    console.log(`\n✅ Successfully updated ${updated} images`)
    console.log(`\n💡 Next step: Restart PM2 to apply changes\n`)
  } catch (error: any) {
    console.error('\n❌ Error updating URLs:', error.message)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

updateR2Urls()

