import { NextRequest, NextResponse } from 'next/server'
import { validateApiRequest, getCorsHeaders } from '@/lib/api-security'

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY || ''
const GOOGLE_PLACES_API_URL = 'https://maps.googleapis.com/maps/api/place/details/json'

// Simple in-memory cache (in production, use Redis or similar)
const cache = new Map<string, { data: any; expires: number }>()
const CACHE_DURATION = 24 * 60 * 60 * 1000 // 24 hours in milliseconds

/**
 * Extract place_id from Google Maps URL
 * Supports formats like:
 * - https://maps.google.com/?cid=123456789
 * - https://www.google.com/maps/place/?q=place_id:ChIJ...
 * - https://www.google.com/maps/place/Name/@lat,lng,zoom
 */
function extractPlaceId(mapsUrl: string): string | null {
  if (!mapsUrl) return null

  // Try to extract from place_id parameter
  const placeIdMatch = mapsUrl.match(/place_id=([^&]+)/)
  if (placeIdMatch) {
    return decodeURIComponent(placeIdMatch[1])
  }

  // Try to extract from cid parameter and convert to place_id
  const cidMatch = mapsUrl.match(/cid=(\d+)/)
  if (cidMatch) {
    // CID needs to be converted to place_id, but we can't do that directly
    // For now, return null and let user provide place_id directly
    return null
  }

  // Try to extract from place query parameter
  const placeMatch = mapsUrl.match(/place\/([^/]+)/)
  if (placeMatch) {
    const placeParam = placeMatch[1]
    // If it starts with place_id:, extract it
    if (placeParam.startsWith('place_id:')) {
      return placeParam.replace('place_id:', '')
    }
  }

  return null
}

/**
 * Fetch reviews from Google Places API
 */
export async function GET(request: NextRequest) {
  // Validate API request (check origin/referer)
  const validationError = validateApiRequest(request)
  if (validationError) {
    return validationError
  }

  try {
    const { searchParams } = new URL(request.url)
    const placeId = searchParams.get('place_id')
    const mapsUrl = searchParams.get('maps_url')

    if (!GOOGLE_PLACES_API_KEY) {
      return NextResponse.json(
        { error: 'Google Places API key not configured' },
        { status: 500 }
      )
    }

    // Get place_id from parameter or extract from maps_url
    let finalPlaceId = placeId

    if (!finalPlaceId && mapsUrl) {
      finalPlaceId = extractPlaceId(mapsUrl)
    }

    if (!finalPlaceId) {
      return NextResponse.json(
        { error: 'Place ID or Maps URL is required' },
        { status: 400 }
      )
    }

    // Check cache first
    const cacheKey = `reviews:${finalPlaceId}`
    const cached = cache.get(cacheKey)
    
    if (cached && cached.expires > Date.now()) {
      // Return cached data
      const cachedResponse = NextResponse.json(cached.data, {
        headers: {
          'X-Cache': 'HIT',
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=43200',
        },
      })
      
      // Add CORS headers for allowed origins
      const corsHeaders = getCorsHeaders(request)
      Object.entries(corsHeaders).forEach(([key, value]) => {
        cachedResponse.headers.set(key, value)
      })
      
      return cachedResponse
    }

    // Fetch place details from Google Places API
    const apiUrl = new URL(GOOGLE_PLACES_API_URL)
    apiUrl.searchParams.set('place_id', finalPlaceId)
    apiUrl.searchParams.set('key', GOOGLE_PLACES_API_KEY)
    apiUrl.searchParams.set('fields', 'name,rating,user_ratings_total,reviews,photos')

    const googleResponse = await fetch(apiUrl.toString())

    if (!googleResponse.ok) {
      return NextResponse.json(
        { error: `Google Places API error: ${googleResponse.statusText}` },
        { status: googleResponse.status }
      )
    }

    const data = await googleResponse.json()

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      return NextResponse.json(
        { error: `Google Places API error: ${data.status}` },
        { status: 400 }
      )
    }

    if (!data.result) {
      return NextResponse.json(
        { error: 'Place not found' },
        { status: 404 }
      )
    }

    // Extract reviews and format them
    const reviews = (data.result.reviews || []).map((review: any) => ({
      author_name: review.author_name,
      author_url: review.author_url,
      profile_photo_url: review.profile_photo_url,
      rating: review.rating,
      relative_time_description: review.relative_time_description,
      text: review.text,
      time: review.time,
    }))

    const responseData = {
      place_name: data.result.name,
      rating: data.result.rating,
      user_ratings_total: data.result.user_ratings_total,
      reviews: reviews,
      place_id: finalPlaceId,
    }

    // Cache the response
    cache.set(cacheKey, {
      data: responseData,
      expires: Date.now() + CACHE_DURATION,
    })

    // Clean up old cache entries (keep only last 100 entries)
    if (cache.size > 100) {
      const entries = Array.from(cache.entries())
      entries.sort((a, b) => a[1].expires - b[1].expires)
      entries.slice(0, entries.length - 100).forEach(([key]) => cache.delete(key))
    }

    const response = NextResponse.json(responseData, {
      headers: {
        'X-Cache': 'MISS',
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=43200',
      },
    })
    
    // Add CORS headers for allowed origins
    const corsHeaders = getCorsHeaders(request)
    Object.entries(corsHeaders).forEach(([key, value]) => {
      response.headers.set(key, value)
    })

    return response
  } catch (error) {
    console.error('Error fetching Google reviews:', error)
    const errorResponse = NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch reviews' },
      { status: 500 }
    )
    
    // Add CORS headers even for errors
    const corsHeaders = getCorsHeaders(request)
    Object.entries(corsHeaders).forEach(([key, value]) => {
      errorResponse.headers.set(key, value)
    })
    
    return errorResponse
  }
}

// Handle OPTIONS request for CORS preflight
export async function OPTIONS(request: NextRequest) {
  const validationError = validateApiRequest(request)
  if (validationError) {
    return validationError
  }

  const corsHeaders = getCorsHeaders(request)
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders
  })
}

