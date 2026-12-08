const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || ''
const API_KEY = process.env.NEXT_PUBLIC_PUBLIC_API_KEY || process.env.PUBLIC_API_KEY || ''

// Map category from API format to database format
const categoryMap = {
  'kamar': 'bedroom',
  'kamar_mandi': 'bathroom',
  'dapur': 'kitchen',
  'ruang_tamu': 'living',
  'kolam_renang': 'pool',
  'exterior': 'outdoor',
  'lainnya': 'other',
}

async function resyncCategories() {
  try {
    console.log('🔄 Re-syncing gallery categories from API...\n')

    // Get all villas with their postIds
    const villas = await prisma.villa.findMany({
      select: {
        id: true,
        id: true,
        name: true,
      },
      orderBy: {
        id: 'asc'
      }
    })

    console.log(`Found ${villas.length} villas to sync\n`)

    let totalUpdated = 0
    let totalFailed = 0

    for (const villa of villas) {
      try {
        console.log(`Processing Villa: ${villa.name} (Villa ID: ${villa.id})...`)

        // Fetch gallery from API
        const galleryUrl = new URL(`${API_BASE}/villas/${villa.id}/galleries`)
        galleryUrl.searchParams.set('per_page', '100')

        const response = await fetch(galleryUrl.toString(), {
          headers: {
            'X-Public-Api-Key': API_KEY,
            Accept: 'application/json',
          },
        })

        if (!response.ok) {
          console.log(`  ⚠️  Failed to fetch gallery: ${response.statusText}`)
          totalFailed++
          continue
        }

        const data = await response.json()
        const galleryItems = data.data || data || []

        if (galleryItems.length === 0) {
          console.log(`  ⚠️  No gallery items found in API`)
          continue
        }

        console.log(`  Found ${galleryItems.length} gallery items in API`)

        // Get existing gallery images for this villa
        const existingImages = await prisma.gallery_images.findMany({
          where: { villaId: villa.id },
          orderBy: { order: 'asc' }
        })

        console.log(`  Found ${existingImages.length} existing images in database`)

        // Update categories based on API data
        let updatedCount = 0
        for (const apiItem of galleryItems) {
          const apiImageUrl = apiItem.image_url || apiItem.url || apiItem.image || ''
          if (!apiImageUrl) continue

          // Find matching database image by originalUrl or imageUrl
          const dbImage = existingImages.find(img => {
            return img.originalUrl === apiImageUrl || 
                   img.imageUrl === apiImageUrl ||
                   img.originalUrl?.includes(apiImageUrl) ||
                   apiImageUrl.includes(img.originalUrl || '')
          })

          if (dbImage) {
            // Get category from API
            const apiCategory = apiItem.category || 'lainnya'
            const dbCategory = categoryMap[apiCategory] || 'other'

            // Only update if category is different
            if (dbImage.category !== dbCategory) {
              await prisma.gallery_images.update({
                where: { id: dbImage.id },
                data: { category: dbCategory }
              })
              updatedCount++
              console.log(`    ✅ Updated: ${dbCategory} (was: ${dbImage.category || 'other'})`)
            }
          }
        }

        console.log(`  ✅ Updated ${updatedCount} images\n`)
        totalUpdated += updatedCount

      } catch (error) {
        console.error(`  ❌ Error processing villa ${villa.id}:`, error.message)
        totalFailed++
      }
    }

    console.log('\n' + '='.repeat(80))
    console.log(`\n✅ Re-sync completed!`)
    console.log(`  Total updated: ${totalUpdated} images`)
    console.log(`  Total failed: ${totalFailed} villas`)

  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

resyncCategories()

