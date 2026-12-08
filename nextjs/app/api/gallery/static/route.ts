import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs/promises'
import path from 'path'

// Must be dynamic to handle request.url
export const dynamic = 'force-dynamic'

// Cache gallery from JSON for 24 hours
export const revalidate = false // Only revalidate on-demand via sync
export const maxDuration = 60

interface StaticGalleryResponse {
  data: any[]
  meta: {
    total: number
    cache_duration: string
    served_from: 'json-static'
  }
}

let galleryCacheInMemory: any[] | null = null
let cacheTimestamp = 0

async function loadGalleryFromJSON(): Promise<any[]> {
  // Return cached if available
  if (galleryCacheInMemory && Date.now() - cacheTimestamp < 3600000) {
    // Cache for 1 hour
    return galleryCacheInMemory
  }

  try {
    const jsonPath = path.join(process.cwd(), 'app', 'data', 'villas.json')
    const jsonData = await fs.readFile(jsonPath, 'utf-8')
    const villas = JSON.parse(jsonData)

    // Flatten all gallery images from all villas
    const allGalleryImages: any[] = []
    for (const villa of villas) {
      for (const image of villa.gallery || []) {
        allGalleryImages.push({
          ...image,
          villaId: villa.id,
          villaName: villa.name,
          villaSlug: villa.slug,
          villas: {
            id: villa.id,
            slug: villa.slug,
            name: villa.name,
          },
        })
      }
    }

    galleryCacheInMemory = allGalleryImages
    cacheTimestamp = Date.now()

    return allGalleryImages
  } catch (error) {
    console.error('Failed to load gallery from villas.json:', error)
    return []
  }
}

export async function GET(request: NextRequest): Promise<NextResponse<StaticGalleryResponse>> {
  try {
    const { searchParams } = new URL(request.url)
    const villaId = searchParams.get('villa_id')
    const category = searchParams.get('category')
    const search = searchParams.get('search') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const perPage = parseInt(searchParams.get('per_page') || '20')

    // Load gallery from static JSON
    let images = await loadGalleryFromJSON()

    // Filter by villa_id if provided
    if (villaId) {
      images = images.filter((img: any) => img.villaId === villaId)
    }

    // Filter by category if provided
    if (category && category !== 'all') {
      images = images.filter((img: any) => img.category === category)
    }

    // Filter by search if provided
    if (search) {
      const searchLower = search.toLowerCase()
      images = images.filter(
        (img: any) =>
          img.villaName?.toLowerCase().includes(searchLower) ||
          img.altText?.toLowerCase().includes(searchLower)
      )
    }

    // Pagination
    const total = images.length
    const lastPage = Math.ceil(total / perPage)
    const skip = (page - 1) * perPage
    const paginatedImages = images.slice(skip, skip + perPage)

    const response: StaticGalleryResponse = {
      data: paginatedImages,
      meta: {
        total,
        cache_duration: '24 hours (ISR)',
        served_from: 'json-static',
      },
    }

    const nextResponse = NextResponse.json(response)

    // Aggressive caching
    nextResponse.headers.set(
      'Cache-Control',
      'public, s-maxage=86400, stale-while-revalidate=604800, immutable'
    )
    nextResponse.headers.set('X-Served-From', 'json-static')

    return nextResponse
  } catch (error) {
    console.error('Error serving static gallery:', error)
    return NextResponse.json(
      { data: [], meta: { total: 0, cache_duration: '24 hours', served_from: 'json-static' } },
      {
        status: 500,
        headers: { 'X-Served-From': 'error' },
      }
    )
  }
}
