import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs/promises'
import path from 'path'

// Must be dynamic to handle request.url
export const dynamic = 'force-dynamic'

// Cache villas JSON in memory for entire lifetime - no database queries!
export const revalidate = false // Only revalidate on-demand via sync
export const maxDuration = 60 // Max 60 seconds

interface StaticVillasResponse {
  data: any[]
  meta: {
    total: number
    cache_duration: string
    served_from: 'json-static'
  }
}

let villasCacheInMemory: any[] | null = null
let cacheTimestamp = 0

async function loadVillasFromJSON(): Promise<any[]> {
  // Return cached if available
  if (villasCacheInMemory && Date.now() - cacheTimestamp < 3600000) {
    // Cache for 1 hour
    return villasCacheInMemory
  }

  try {
    const jsonPath = path.join(process.cwd(), 'app', 'data', 'villas.json')
    const jsonData = await fs.readFile(jsonPath, 'utf-8')
    const villas = JSON.parse(jsonData)

    villasCacheInMemory = villas
    cacheTimestamp = Date.now()

    return villas
  } catch (error) {
    console.error('Failed to load villas.json:', error)
    return []
  }
}

export async function GET(request: NextRequest): Promise<NextResponse<StaticVillasResponse>> {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const id = searchParams.get('id')
    const page = parseInt(searchParams.get('page') || '1')
    const perPage = parseInt(searchParams.get('per_page') || '12')

    // Load villas from static JSON
    let villas = await loadVillasFromJSON()

    // Filter by id if provided
    if (id) {
      villas = villas.filter((v: any) => v.id === id)
    }

    // Filter by search if provided
    if (search) {
      const searchLower = search.toLowerCase()
      villas = villas.filter(
        (v: any) =>
          v.name.toLowerCase().includes(searchLower) ||
          v.description?.toLowerCase().includes(searchLower) ||
          (typeof v.location === 'string'
            ? v.location.toLowerCase().includes(searchLower)
            : v.location?.maps_text?.toLowerCase().includes(searchLower) ||
              v.location?.pemandangan?.toLowerCase().includes(searchLower))
      )
    }

    // Pagination
    const total = villas.length
    const lastPage = Math.ceil(total / perPage)
    const skip = (page - 1) * perPage
    const paginatedVillas = villas.slice(skip, skip + perPage)

    const response: StaticVillasResponse = {
      data: paginatedVillas,
      meta: {
        total,
        cache_duration: '24 hours (ISR)',
        served_from: 'json-static',
      },
    }

    const nextResponse = NextResponse.json(response)

    // Aggressive caching: 24 hours + 7 days stale-while-revalidate
    // Perfect for static data that updates via export script
    nextResponse.headers.set(
      'Cache-Control',
      'public, s-maxage=86400, stale-while-revalidate=604800, immutable'
    )
    nextResponse.headers.set('X-Served-From', 'json-static')
    nextResponse.headers.set('X-Cache-Duration', '24 hours')

    return nextResponse
  } catch (error) {
    console.error('Error serving static villas:', error)
    return NextResponse.json(
      { data: [], meta: { total: 0, cache_duration: '24 hours', served_from: 'json-static' } },
      {
        status: 500,
        headers: { 'X-Served-From': 'error' },
      }
    )
  }
}
