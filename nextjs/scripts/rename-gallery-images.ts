/**
 * Rename Gallery Images by Category
 * Manual script to rename all synced gallery images according to their category
 * Usage: npx tsx scripts/rename-gallery-images.ts
 */

import fs from 'fs/promises'
import path from 'path'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const IMAGE_BASE_DIR = path.join(process.cwd(), 'public', 'villa-images')

interface CategoryCounter {
    [key: string]: number
}

/**
 * Get category label (friendly name for filenames)
 */
function getCategoryLabel(category: string): string {
    const labels: { [key: string]: string } = {
        pool: 'pool',
        bedroom: 'bedroom',
        living: 'living',
        kitchen: 'kitchen',
        bathroom: 'bathroom',
        outdoor: 'outdoor',
        other: 'photo',
    }
    return labels[category] || 'photo'
}

/**
 * Normalize villa name for filename (lowercase, replace spaces with dashes)
 */
function normalizeVillaName(name: string): string {
    return name
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
}

/**
 * Rename image file
 */
async function renameImageFile(
    oldPath: string,
    newPath: string
): Promise<boolean> {
    try {
        await fs.rename(oldPath, newPath)
        return true
    } catch (error) {
        console.error(`[RENAME] Failed to rename ${oldPath} to ${newPath}:`, error)
        return false
    }
}

/**
 * Process all gallery images
 */
async function renameAllGalleryImages(): Promise<void> {
    console.log('🔄 Starting gallery image rename process...\n')

    try {
        // Get all gallery images from database with villa names
        const galleryImages = await prisma.gallery_images.findMany({
            select: {
                id: true,
                villaId: true,
                id: true,
                category: true,
                imageUrl: true,
                villas: {
                    select: {
                        name: true,
                    },
                },
            },
            orderBy: [{ id: 'asc' }, { id: 'asc' }],
        })

        console.log(`📊 Found ${galleryImages.length} images in database\n`)

        const categoryCounters: CategoryCounter = {}
        let successCount = 0
        let failCount = 0
        let skipCount = 0

        // Group by id for processing
        const imagesByPostId: { [key: number]: typeof galleryImages } = {}
        for (const img of galleryImages) {
            if (!imagesByPostId[img.id]) {
                imagesByPostId[img.id] = []
            }
            imagesByPostId[img.id].push(img)
        }

        // Process each villa's images
        for (const [postIdStr, images] of Object.entries(imagesByPostId)) {
            const id = parseInt(postIdStr)
            const postDir = path.join(IMAGE_BASE_DIR, postIdStr)

            // Reset counter for this villa
            const localCounters: CategoryCounter = {}

            console.log(`\n🏠 Processing villa ${id} (${images.length} images)`)

            for (const image of images) {
                try {
                    const oldUrl = image.imageUrl
                    // Remove leading /villa-images/ from URL
                    const relativePath = oldUrl.replace(/^\/villa-images\//, '')
                    const oldFilePath = path.join(IMAGE_BASE_DIR, relativePath)

                    // Check if file exists
                    try {
                        await fs.access(oldFilePath)
                    } catch {
                        console.log(
                            `   ⏭️  Skipped (file not found): ${path.basename(oldFilePath)}`
                        )
                        skipCount++
                        continue
                    }

                    // Generate new filename with villa name
                    const villaName = normalizeVillaName(image.villas.name)
                    const categoryLabel = getCategoryLabel(image.category)
                    localCounters[categoryLabel] = (localCounters[categoryLabel] || 0) + 1
                    const counter = localCounters[categoryLabel]
                    const newFilename = `${villaName}-${categoryLabel}-${counter}.webp`
                    const newFilePath = path.join(postDir, newFilename)

                    // Rename file
                    const renamed = await renameImageFile(oldFilePath, newFilePath)
                    if (!renamed) {
                        failCount++
                        continue
                    }

                    // Update database with new path
                    const newUrl = `/villa-images/${postIdStr}/${newFilename}`
                    await prisma.gallery_images.update({
                        where: { id: image.id },
                        data: { imageUrl: newUrl },
                    })

                    console.log(
                        `   ✓ ${categoryLabel}-${counter}.webp (was: ${path.basename(oldFilePath)})`
                    )
                    successCount++
                } catch (error) {
                    console.error(`   ✗ Error processing image ${image.id}:`, error)
                    failCount++
                }
            }
        }

        console.log(`\n✅ Rename complete!`)
        console.log(`   Success: ${successCount}`)
        console.log(`   Failed: ${failCount}`)
        console.log(`   Skipped: ${skipCount}`)
        console.log(`   Total: ${successCount + failCount + skipCount}`)
    } catch (error) {
        console.error('❌ Error during rename process:', error)
        throw error
    } finally {
        await prisma.$disconnect()
    }
}

// Run the rename
renameAllGalleryImages().catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
})
