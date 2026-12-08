import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const require = createRequire(import.meta.url)

const ALGOLIA_APP_ID = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || ''
const ALGOLIA_ADMIN_API_KEY = process.env.ALGOLIA_ADMIN_API_KEY || ''
const ALGOLIA_INDEX_NAME = process.env.NEXT_PUBLIC_ALGOLIA_INDEX_NAME || 'villas'

export async function POST(request: NextRequest) {
  try {
    const secretToken = request.headers.get('x-revalidate-secret') || request.nextUrl.searchParams.get('secret')
    const isValidSecret = secretToken && secretToken === process.env.REVALIDATE_SECRET

    if (!isValidSecret) {
      const session = await getServerSession(authOptions)

      if (!session || session.user?.role !== 'admin') {
        return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 }
        )
      }
    }

    if (!ALGOLIA_APP_ID || !ALGOLIA_ADMIN_API_KEY) {
      return NextResponse.json(
        { error: 'Algolia configuration not found. Please set NEXT_PUBLIC_ALGOLIA_APP_ID and ALGOLIA_ADMIN_API_KEY in environment variables.' },
        { status: 400 }
      )
    }

    // Initialize Algolia client using require() for Next.js 15/Turbopack compatibility
    // Use CommonJS require to bypass ESM default export issues
    const algoliaModule = require('algoliasearch')

    // In CommonJS, algoliasearch is a named export, not default
    // Try: named export -> default -> module itself
    const algoliasearch = algoliaModule.algoliasearch || algoliaModule.default || algoliaModule

    if (typeof algoliasearch !== 'function') {
      const moduleKeys = Object.keys(algoliaModule).join(', ')
      throw new Error(`algoliasearch is not a function. Got: ${typeof algoliasearch}. Module keys: ${moduleKeys}. Module type: ${typeof algoliaModule}`)
    }

    const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_ADMIN_API_KEY)

    // Algolia v5 doesn't use initIndex or searchIndex
    // Instead, pass indexName directly to methods like saveObjects, getSettings, etc.

    // Fetch all active villas from R2 JSON (villas DB table removed)
    const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '')
    let villas: any[] = []
    if (STORAGE_BASE) {
      try {
        const r2Res = await fetch(`${STORAGE_BASE}/json/index.json`, { next: { revalidate: 0 } })
        if (r2Res.ok) villas = await r2Res.json()
      } catch { /* ignore */ }
    }

    // Fetch all current objectIDs from the Algolia index to find what needs to be deleted (unpublished or deleted villas)
    let deletedCount = 0
    try {
      const searchResponse = await client.search({
        requests: [
          {
            indexName: ALGOLIA_INDEX_NAME,
            query: '',
            attributesToRetrieve: ['objectID'],
            hitsPerPage: 1000,
          },
        ],
      })
      const existingAlgoliaIds = searchResponse.results?.[0]?.hits?.map((h: any) => String(h.objectID)) || []
      const activeIds = new Set(villas.map((v: any) => String(v.id || v.objectID || v.villaId)))
      const idsToDelete = existingAlgoliaIds.filter((id: string) => !activeIds.has(id))

      if (idsToDelete.length > 0) {
        await client.deleteObjects({
          indexName: ALGOLIA_INDEX_NAME,
          objectIDs: idsToDelete,
        })
        deletedCount = idsToDelete.length
        console.log(`✅ Pruned ${deletedCount} unpublished/deleted villas from Algolia:`, idsToDelete)
      }
    } catch (err: any) {
      console.warn('⚠️ Warning: Failed to query/prune stale Algolia records:', err.message)
    }

    if (villas.length === 0) {
      return NextResponse.json({
        success: true,
        indexed: 0,
        deleted: deletedCount,
        message: `Deleted ${deletedCount} inactive villas from Algolia`,
      })
    }

    // Transform villas to Algolia records
    const records = villas.map((villa: any) => {
      // Support both pre-parsed object/array and legacy stringified JSON
      let amenities: any = {}
      let pricing: any = {}
      let media: any = {}
      let location: any = {}

      try {
        amenities = typeof villa.amenities === 'string'
          ? JSON.parse(villa.amenities || '{}')
          : (villa.amenities || {})
      } catch (e) {
        console.error(`Error parsing amenities for villa ${villa.id}:`, e)
      }

      try {
        pricing = typeof villa.pricing === 'string'
          ? JSON.parse(villa.pricing || '{}')
          : (villa.pricing || {})
      } catch (e) {
        console.error(`Error parsing pricing for villa ${villa.id}:`, e)
      }

      try {
        media = typeof villa.media === 'string'
          ? JSON.parse(villa.media || '{}')
          : (villa.media || {})
      } catch (e) {
        console.error(`Error parsing media for villa ${villa.id}:`, e)
      }

      try {
        location = typeof villa.location === 'string'
          ? JSON.parse(villa.location || '{}')
          : (villa.location || {})
      } catch (e) {
        console.error(`Error parsing location for villa ${villa.id}:`, e)
      }

      // Extract amenities as array
      const amenitiesList = Object.keys(amenities).filter(key => amenities[key])

      return {
        objectID: villa.id,
        slug: villa.slug,
        name: villa.name,
        description: villa.description || '',
        capacity: villa.capacity || 0,
        bedrooms: villa.bedrooms || 0,
        bathrooms: villa.bathrooms || 0,
        location: location.maps_text || '',
        amenities: amenitiesList,
        pricing: {
          weekday: pricing.weekday || 0,
          weekend: pricing.weekend || 0,
        },
        thumbnail: media.cover_image?.sizes?.thumbnail
          || media.cover_image?.thumb_url
          || media.cover_image?.thumbnailUrl
          || media.thumbUrl
          || villa.thumbUrl
          || (typeof villa.thumbnail === 'string' ? villa.thumbnail.replace(/\/(medium|full|high|original)\//, '/thumb/') : '')
          || villa.thumbnail
          || '',
        isFeatured: villa.isFeatured || false,
        _tags: [
          villa.isFeatured ? 'featured' : '',
          amenities.private_pool ? 'pool' : '',
          amenities.wifi ? 'wifi' : '',
          amenities.karaoke ? 'karaoke' : '',
          amenities.water_heater ? 'water_heater' : '',
          amenities.kitchen_set ? 'kitchen' : '',
          amenities.alat_bbq ? 'bbq' : '',
        ].filter(Boolean),
      }
    })

    // Index records - Algolia will automatically create the index if it doesn't exist
    // In Algolia v5, use client.saveObjects() with indexName parameter
    try {
      // Try to save all records at once
      await client.saveObjects({
        indexName: ALGOLIA_INDEX_NAME,
        objects: records,
      })
      console.log(`✅ Successfully indexed ${records.length} records to index ${ALGOLIA_INDEX_NAME}`)
    } catch (error: any) {
      // If error is about index not existing, try creating it first with one record
      const errorMessage = error.message || error.toString() || ''

      if (errorMessage.includes('does not exist') || (errorMessage.includes('Index') && errorMessage.includes('does not exist'))) {
        console.log(`⚠️ Index ${ALGOLIA_INDEX_NAME} does not exist. Creating index with first record...`)

        try {
          // Create index by saving first record
          if (records.length > 0) {
            await client.saveObjects({
              indexName: ALGOLIA_INDEX_NAME,
              objects: [records[0]],
            })
            console.log(`✅ Index ${ALGOLIA_INDEX_NAME} created successfully with first record`)

            // Save remaining records
            if (records.length > 1) {
              await client.saveObjects({
                indexName: ALGOLIA_INDEX_NAME,
                objects: records.slice(1),
              })
              console.log(`✅ Successfully indexed remaining ${records.length - 1} records`)
            }
          }
        } catch (createError: any) {
          console.error('❌ Error creating index:', createError)
          throw new Error(`Failed to create index: ${createError.message || createError.toString()}`)
        }
      } else {
        // Re-throw other errors
        console.error('❌ Error indexing to Algolia:', error)
        throw error
      }
    }

    // Configure searchable attributes (only after index is created)
    // In Algolia v5, use client.setSettings() with indexName parameter
    try {
      await client.setSettings({
        indexName: ALGOLIA_INDEX_NAME,
        indexSettings: {
          searchableAttributes: [
            'name',
            'description',
            'location',
            'amenities',
          ],
          attributesForFaceting: [
            'searchable(isFeatured)',
            'searchable(amenities)',
            'searchable(capacity)',
            'searchable(bedrooms)',
            'searchable(bathrooms)',
          ],
          customRanking: [
            'desc(isFeatured)',
            'desc(capacity)',
          ],
          highlightPreTag: '<mark>',
          highlightPostTag: '</mark>',
        },
      })
      console.log(`✅ Successfully configured index settings for ${ALGOLIA_INDEX_NAME}`)
    } catch (settingsError: any) {
      console.warn(`⚠️ Warning: Failed to configure index settings: ${settingsError.message}`)
      // Continue anyway - settings can be configured later via dashboard
    }

    return NextResponse.json({
      success: true,
      indexed: records.length,
      deleted: deletedCount,
      message: `Successfully indexed ${records.length} villas and deleted ${deletedCount} inactive villas from Algolia`,
    })
  } catch (error: any) {
    console.error('Error indexing to Algolia:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to index data to Algolia' },
      { status: 500 }
    )
  }
}

