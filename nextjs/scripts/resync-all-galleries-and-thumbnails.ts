/**
 * Complete Gallery & Thumbnail Resync
 * Syncs all gallery images and updates thumbnails from featured images
 * Run: npx ts-node --project tsconfig.json scripts/resync-all-galleries-and-thumbnails.ts
 */

import { prisma } from '../lib/prisma'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || ''
const API_KEY = process.env.NEXT_PUBLIC_PUBLIC_API_KEY || process.env.PUBLIC_API_KEY || ''

interface GalleryItem {
    id?: number | string
    image_url?: string
    imageUrl?: string
    category?: string
    order?: number
    is_featured?: boolean
    isFeatured?: boolean
    alt_text?: string
    altText?: string
    original_url?: string
    originalUrl?: string
    thumbnail_url?: string
    thumbnailUrl?: string
}

async function resyncAllGalleriesAndThumbnails() {
    console.log('🚀 Starting complete gallery & thumbnail resync...\n')

    if (!API_BASE || !API_KEY) {
        console.error('❌ API not configured. Set NEXT_PUBLIC_API_BASE_URL and NEXT_PUBLIC_PUBLIC_API_KEY')
        process.exit(1)
    }

    try {
        // Get all villas
        const villas = await prisma.villas.findMany({
            include: {
                gallery_images: true,
            },
            orderBy: {
                id: 'asc',
            },
        })

        console.log(`📊 Found ${villas.length} villas\n`)

        let gallerySuccess = 0
        let galleryFail = 0
        let thumbnailUpdated = 0
        let thumbnailSkipped = 0
        let totalGalleryItems = 0
        let totalGalleryItemsAdded = 0

        // Step 1: Sync all galleries from API
        console.log('='.repeat(60))
        console.log('STEP 1: Syncing Gallery Images from API')
        console.log('='.repeat(60) + '\n')

        for (const villa of villas) {
            try {
                console.log(`🏠 Processing: ${villa.name} (VillaID: ${villa.id})`)

                // Fetch gallery from API
                const galleryUrl = new URL(`${API_BASE}/villas/${villa.id}/galleries`)
                galleryUrl.searchParams.set('per_page', '100')

                const galleryResponse = await fetch(galleryUrl.toString(), {
                    headers: {
                        'X-Public-Api-Key': API_KEY,
                        Accept: 'application/json',
                    },
                })

                if (!galleryResponse.ok) {
                    console.error(`   ❌ Failed to fetch gallery: ${galleryResponse.status}`)
                    galleryFail++
                    continue
                }

                const galleryData = await galleryResponse.json()
                const galleryItems = (galleryData.data || galleryData || []) as GalleryItem[]

                if (!Array.isArray(galleryItems) || galleryItems.length === 0) {
                    console.log(`   ⏭️  No gallery items found`)
                    gallerySuccess++
                    continue
                }

                console.log(`   📸 Found ${galleryItems.length} images`)

                // Delete old gallery items for this villa
                await prisma.gallery_images.deleteMany({
                    where: {
                        villaId: villa.id,
                    },
                })

                // Insert new gallery items
                const itemsToCreate = galleryItems
                    .map((item: GalleryItem, index: number) => ({
                        id: `${villa.id}-${index}-${Date.now()}`,
                        villaId: villa.id,
                        id: villa.id,
                        category: item.category || 'other',
                        imageUrl: item.image_url || item.imageUrl || '',
                        originalUrl: item.original_url || item.originalUrl || item.image_url || item.imageUrl || '',
                        thumbnailUrl: item.thumbnail_url || item.thumbnailUrl || null,
                        altText: item.alt_text || item.altText || null,
                        order: item.order || index,
                        isFeatured: item.is_featured || item.isFeatured || false,
                        createdAt: new Date(),
                        updatedAt: new Date(),
                    }))
                    .filter((item) => item.imageUrl)

                if (itemsToCreate.length > 0) {
                    await prisma.gallery_images.createMany({
                        data: itemsToCreate,
                        skipDuplicates: true,
                    })
                    console.log(`   ✅ Added ${itemsToCreate.length} images`)
                    totalGalleryItemsAdded += itemsToCreate.length
                    gallerySuccess++
                } else {
                    console.log(`   ⚠️  No valid images to add`)
                    galleryFail++
                }

                totalGalleryItems += galleryItems.length
            } catch (error) {
                console.error(`   ❌ Error syncing gallery:`, error instanceof Error ? error.message : error)
                galleryFail++
            }
        }

        console.log('')

        // Step 2: Sync thumbnails from featured images
        console.log('='.repeat(60))
        console.log('STEP 2: Syncing Thumbnails from Featured Images')
        console.log('='.repeat(60) + '\n')

        for (const villa of villas) {
            try {
                // Find featured image
                const featuredImage = await prisma.gallery_images.findFirst({
                    where: {
                        villaId: villa.id,
                        isFeatured: true,
                    },
                    orderBy: {
                        order: 'asc',
                    },
                })

                if (featuredImage) {
                    await prisma.villas.update({
                        where: { id: villa.id },
                        data: {
                            thumbnail: featuredImage.imageUrl,
                            updatedAt: new Date(),
                        },
                    })
                    console.log(`✅ ${villa.slug}: Updated from featured image`)
                    thumbnailUpdated++
                } else {
                    // Fallback to first image if no featured
                    const firstImage = await prisma.gallery_images.findFirst({
                        where: { villaId: villa.id },
                        orderBy: { order: 'asc' },
                    })

                    if (firstImage) {
                        await prisma.villas.update({
                            where: { id: villa.id },
                            data: {
                                thumbnail: firstImage.imageUrl,
                                updatedAt: new Date(),
                            },
                        })
                        console.log(`ℹ️  ${villa.slug}: Updated from first image (no featured)`)
                        thumbnailUpdated++
                    } else {
                        console.log(`⏭️  ${villa.slug}: No images available`)
                        thumbnailSkipped++
                    }
                }
            } catch (error) {
                console.error(`   ❌ Error updating thumbnail:`, error instanceof Error ? error.message : error)
                thumbnailSkipped++
            }
        }

        console.log('')

        // Summary
        console.log('='.repeat(60))
        console.log('📊 RESYNC SUMMARY')
        console.log('='.repeat(60))
        console.log(`\n📸 Gallery Sync:`)
        console.log(`   Total Villas: ${villas.length}`)
        console.log(`   Successful: ${gallerySuccess}`)
        console.log(`   Failed: ${galleryFail}`)
        console.log(`   Total Items Processed: ${totalGalleryItems}`)
        console.log(`   Items Added to DB: ${totalGalleryItemsAdded}`)

        console.log(`\n🖼️  Thumbnail Sync:`)
        console.log(`   Updated: ${thumbnailUpdated}`)
        console.log(`   Skipped: ${thumbnailSkipped}`)

        // Final verification
        const finalGalleryCount = await prisma.gallery_images.count()
        const villasWithThumbnails = await prisma.villas.count({
            where: {
                thumbnail: {
                    not: null,
                },
            },
        })

        console.log(`\n✨ Final Statistics:`)
        console.log(`   Total Gallery Images in DB: ${finalGalleryCount}`)
        console.log(`   Villas with Thumbnails: ${villasWithThumbnails}/${villas.length}`)

        console.log(`\n✅ Resync completed successfully!\n`)
    } catch (error) {
        console.error('❌ Error during resync:', error)
        process.exit(1)
    } finally {
        await prisma.$disconnect()
    }
}

resyncAllGalleriesAndThumbnails()
