/**
 * Sync all gallery images from storage CDN to local storage
 * Run: npx ts-node --project tsconfig.json scripts/sync-all-galleries.ts
 */

import { prisma } from '../lib/prisma'
import { syncGalleryWithCategories } from '../app/lib/sync-gallery-util'

const API_BASE = process.env.NEXT_PUBLIC_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || ''
const API_KEY = process.env.NEXT_PUBLIC_PUBLIC_API_KEY || process.env.PUBLIC_API_KEY || ''

async function syncAllGalleries() {
    console.log('🎬 Starting sync all galleries...\n')

    if (!API_BASE || !API_KEY) {
        console.error('❌ API not configured. Set NEXT_PUBLIC_API_BASE_URL and NEXT_PUBLIC_PUBLIC_API_KEY')
        process.exit(1)
    }

    try {
        // Get all villas
        const villas = await prisma.villas.findMany({
            where: { isActive: true },
            select: {
                id: true,
                id: true,
                name: true,
            },
        })

        console.log(`📊 Found ${villas.length} villas\n`)

        let successCount = 0
        let failCount = 0

        for (const villa of villas) {
            try {
                console.log(`🏠 Syncing gallery for: ${villa.name} (id: ${villa.id})`)

                // Fetch gallery from admin API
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
                    failCount++
                    continue
                }

                const galleryData = await galleryResponse.json()
                const galleryItems = galleryData.data || galleryData || []

                if (!Array.isArray(galleryItems) || galleryItems.length === 0) {
                    console.log(`   ⏭️  No gallery items found`)
                    continue
                }

                console.log(`   📸 Found ${galleryItems.length} images`)

                // Sync gallery with categories
                const result = await syncGalleryWithCategories({
                    villaId: villa.id,
                    id: villa.id,
                    villaName: villa.name,
                    galleryItems,
                })

                if (result.success) {
                    console.log(`   ✅ Synced ${result.count} images\n`)
                    successCount++
                } else {
                    console.error(`   ❌ Sync failed: ${result.error}\n`)
                    failCount++
                }
            } catch (error) {
                console.error(`   ❌ Error: ${error instanceof Error ? error.message : error}\n`)
                failCount++
            }
        }

        console.log(`\n✅ Sync complete!`)
        console.log(`   Success: ${successCount}`)
        console.log(`   Failed: ${failCount}`)
        console.log(`   Total: ${villas.length}`)

        process.exit(0)
    } catch (error) {
        console.error('❌ Fatal error:', error)
        process.exit(1)
    }
}

// Run
syncAllGalleries()
