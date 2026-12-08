import { NextRequest, NextResponse } from 'next/server'
import { validateApiRequest, getCorsHeaders } from '@/lib/api-security'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Validate API request (check origin/referer)
  const validationError = validateApiRequest(request)
  if (validationError) {
    return validationError
  }

  const { id } = await params

  // ─── R2 JSON PATH ────────────────────────────────────────────────────
  const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '')
  let staticVilla: any = null

  if (STORAGE_BASE) {
    try {
      // Coba baca dari {slug}.json dulu (per-villa detail JSON)
      const r2DetailRes = await fetch(`${STORAGE_BASE}/json/${id}.json`, {
        cache: 'force-cache',
        next: { tags: ['r2-json'] },
        headers: { Accept: 'application/json' },
      })
      if (r2DetailRes.ok) {
        staticVilla = await r2DetailRes.json()
      } else {
        // Fallback: cari di index.json
        const r2IndexRes = await fetch(`${STORAGE_BASE}/json/index.json`, {
          cache: 'force-cache',
          next: { tags: ['r2-json'] },
          headers: { Accept: 'application/json' },
        })
        if (r2IndexRes.ok) {
          const allVillas: any[] = await r2IndexRes.json()
          staticVilla = allVillas.find((v: any) => v.slug === id || v.id === id) || null
        }
      }
    } catch { /* fallback ke local JSON */ }
  }

  // Fallback ke local JSON jika R2 CDN tidak dapat diakses atau kosong
  if (!staticVilla) {
    try {
      const { getLocalVillas } = await import('@/lib/local-villas')
      const allVillas = await getLocalVillas()
      staticVilla = allVillas.find((v: any) => v.slug === id || v.id === id) || null
    } catch (err) {
      console.error('❌ Gagal memuat local villa detail:', err)
    }
  }

  if (staticVilla) {
    // Galeri sudah ada di dalam detail JSON (villa.gallery)
    const villaGallery: any[] = staticVilla.gallery || []
    const featuredImage = villaGallery.find((img: any) => img.isCover) || villaGallery[0]
    const thumbnailUrl = staticVilla.thumbnail || staticVilla.media?.thumbnail || featuredImage?.imageUrl

    // Build response sesuai format /api/villas/[id]
    const detailVilla = {
      ...staticVilla,
      thumbnail: thumbnailUrl,
      // Fields detail yang ada di listing JSON
      location: staticVilla.location || {},
      pool: staticVilla.pool || {},
      property: staticVilla.property || {},
      bed_configuration: staticVilla.bed_configuration || [],
      rating: staticVilla.rating,
      kelebihan: staticVilla.kelebihan || [],
      kekurangan: staticVilla.kekurangan || [],
      additional: staticVilla.additional || [],
      airbnb_link: staticVilla.airbnb_link || null,
      ical_url: staticVilla.ical_url || null,
      // Gallery dari static
      gallery_images: villaGallery,
      media: {
        gallery: villaGallery.map((img: any) => img.imageUrl),
        thumbnail: thumbnailUrl,
        cover_image: featuredImage ? {
          image_url: featuredImage.imageUrl,
          category: featuredImage.category,
        } : null,
      },
      _source: 'static-json',
    }

    const response = NextResponse.json(detailVilla)
    const corsHeaders = getCorsHeaders(request)
    Object.entries(corsHeaders).forEach(([key, value]) => response.headers.set(key, value))
    return response
  }
  // ─── END STATIC JSON PATH ──────────────────────────────────────────────────

  console.log('[GET /api/villas/[id]] Not in static JSON, fallback ke DB (DISABLED):', id)

  // Return 404 if JSON failed to load, because prisma.villas no longer exists.
  const errorResponse = NextResponse.json(
    { error: 'Villa not found in static JSON data' },
    { status: 404 }
  )

  const corsHeaders = getCorsHeaders(request)
  Object.entries(corsHeaders).forEach(([key, value]) => {
    errorResponse.headers.set(key, value)
  })

  return errorResponse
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

