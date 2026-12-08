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
const ALGOLIA_GALLERY_INDEX_NAME = process.env.NEXT_PUBLIC_ALGOLIA_GALLERY_INDEX_NAME || 'gallery'

const categoryLabels: Record<string, string> = {
  bedroom: 'Kamar Tidur',
  bathroom: 'Kamar Mandi',
  kitchen: 'Dapur',
  living: 'Ruang Tamu',
  pool: 'Kolam Renang',
  outdoor: 'Eksterior',
  other: 'Lainnya',
}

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
    const algoliaModule = require('algoliasearch')
    const algoliasearch = algoliaModule.algoliasearch || algoliaModule.default || algoliaModule

    if (typeof algoliasearch !== 'function') {
      throw new Error(`algoliasearch is not a function`)
    }

    const client = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_ADMIN_API_KEY)

    // Ambil daftar villa dari R2 index.json
    const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '')
    if (!STORAGE_BASE) {
      return NextResponse.json({ error: 'NEXT_PUBLIC_STORAGE_URL not configured' }, { status: 400 })
    }

    const indexRes = await fetch(`${STORAGE_BASE}/json/index.json`, { next: { revalidate: 0 } })
    if (!indexRes.ok) {
      return NextResponse.json({ error: 'Failed to fetch villa index from R2' }, { status: 500 })
    }
    const villas: any[] = await indexRes.json()

    if (villas.length === 0) {
      return NextResponse.json({ success: true, indexed: 0, message: 'No villas found in R2 index' })
    }

    function getSmallestImageUrl(img: any): string {
      if (!img) return ''
      return (
        img.sizes?.thumbnail ||
        img.thumbUrl ||
        img.thumbnailUrl ||
        (typeof img.imageUrl === 'string' ? img.imageUrl.replace(/\/(medium|full|high|original)\//, '/thumb/') : '') ||
        (typeof img.originalUrl === 'string' ? img.originalUrl.replace(/\/(medium|full|high|original)\//, '/thumb/') : '') ||
        img.imageUrl ||
        img.originalUrl ||
        ''
      )
    }

    let allRecords: any[] = []

    // 1. Cek apakah ada file gabungan json/gallery.json di storage
    try {
      const galleryRes = await fetch(`${STORAGE_BASE}/json/gallery.json`, { next: { revalidate: 0 } })
      if (galleryRes.ok) {
        const rawGallery: any[] = await galleryRes.json()
        if (Array.isArray(rawGallery) && rawGallery.length > 0) {
          allRecords = rawGallery.map((img: any) => {
            const villaName = img.villas?.name || img.villaName || 'Villa'
            const villaSlug = img.villas?.slug || img.villaSlug || img.villaId || ''
            const villaId = String(img.villas?.id || img.villaId || '')
            const cat = img.category || 'other'
            return {
              objectID: String(img.objectID || `${villaId}-${img.id}`),
              villaId,
              villaSlug,
              villaName,
              thumbUrl: getSmallestImageUrl(img),
              category: cat,
              categoryLabel: categoryLabels[cat] || cat || 'Lainnya',
              altText: img.altText || img.title || `${villaName} - ${cat}`,
              isFeatured: !!img.isFeatured,
              isCover: !!img.isCover,
              sortOrder: img.sortOrder ?? img.order ?? 99,
            }
          })
          console.log(`✅ Loaded ${allRecords.length} gallery images from json/gallery.json`)
        }
      }
    } catch (e: any) {
      console.warn('⚠️ Could not load json/gallery.json, falling back to per-villa JSON:', e.message)
    }

    // 2. Fallback: jika gallery.json tidak ada, fetch per villa dari {slug}.json
    if (allRecords.length === 0) {
      const BATCH = 10
      for (let i = 0; i < villas.length; i += BATCH) {
        const batch = villas.slice(i, i + BATCH)
        const results = await Promise.allSettled(
          batch.map(async (villa: any) => {
            try {
              const detailRes = await fetch(`${STORAGE_BASE}/json/${villa.slug}.json`, { next: { revalidate: 0 } })
              if (!detailRes.ok) return []
              const detail = await detailRes.json()
              const gallery: any[] = detail.gallery || detail.gallery_images || detail.media?.gallery || []
              return gallery.map((img: any) => ({
                objectID: String(img.objectID || `${villa.id || villa.slug}-${img.id}`),
                villaId: String(villa.id || villa.slug),
                villaSlug: villa.slug,
                villaName: villa.name,
                thumbUrl: getSmallestImageUrl(img),
                category: img.category || 'other',
                categoryLabel: categoryLabels[img.category] || img.category || 'Lainnya',
                altText: img.altText || img.title || villa.name,
                isFeatured: !!img.isFeatured,
                isCover: !!img.isCover,
                sortOrder: img.sortOrder ?? img.order ?? 99,
              }))
            } catch {
              return []
            }
          })
        )
        for (const result of results) {
          if (result.status === 'fulfilled') allRecords.push(...result.value)
        }
      }
    }

    if (allRecords.length === 0) {
      return NextResponse.json({ success: true, indexed: 0, message: 'No gallery images found in R2 JSON' })
    }

    // Save ke Algolia
    await client.saveObjects({
      indexName: ALGOLIA_GALLERY_INDEX_NAME,
      objects: allRecords,
    })

    // Configure index settings
    try {
      await client.setSettings({
        indexName: ALGOLIA_GALLERY_INDEX_NAME,
        indexSettings: {
          searchableAttributes: ['villaName', 'categoryLabel', 'altText'],
          attributesForFaceting: ['searchable(villaId)', 'searchable(category)', 'searchable(isFeatured)'],
          customRanking: ['desc(isCover)', 'desc(isFeatured)', 'asc(sortOrder)'],
        },
      })
    } catch (settingsErr: any) {
      console.warn('⚠️ Gallery index settings warning:', settingsErr.message)
    }

    return NextResponse.json({
      success: true,
      indexed: allRecords.length,
      villas: villas.length,
      message: `Successfully indexed ${allRecords.length} gallery images from ${villas.length} villas`,
    })

  } catch (error: any) {
    console.error('Error indexing gallery to Algolia:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to index gallery data to Algolia' },
      { status: 500 }
    )
  }
}
