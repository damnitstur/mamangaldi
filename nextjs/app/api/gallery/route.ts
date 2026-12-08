import { NextRequest, NextResponse } from 'next/server'
import { validateApiRequest, getCorsHeaders } from '@/lib/api-security'

// Cache gallery for 48 hours (172800 seconds) since photos rarely update
// Stale-while-revalidate allows serving cached content while refreshing in background
export const revalidate = false // Only revalidate on-demand via sync

export async function GET(request: NextRequest) {
  const validationError = validateApiRequest(request)
  if (validationError) {
    return validationError
  }

  const { searchParams } = new URL(request.url)
  const villaId = searchParams.get('villa_id') || searchParams.get('id')
  const category = searchParams.get('category')
  const featured = searchParams.get('featured') === 'true'
  const search = searchParams.get('search') || ''
  const page = parseInt(searchParams.get('page') || '1') || 1
  const perPage = parseInt(searchParams.get('per_page') || '20') || 20
  const validPage = Math.max(1, page)
  const validPerPage = Math.min(Math.max(1, perPage), 1000)

  // ─── R2 JSON PATH ─────────────────────────────────────────────────
  const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '')
  let staticImages: any[] = []

  // Gallery per-villa dari R2: galleries/{villa_id}/index.json
  if (STORAGE_BASE && villaId && !search) {
    try {
      const r2Res = await fetch(`${STORAGE_BASE}/galleries/${villaId}/index.json`, {
        cache: 'force-cache',
        next: { tags: ['r2-json'] },
        headers: { Accept: 'application/json' },
      })
      if (r2Res.ok) {
        const r2Data = await r2Res.json()
        const galleries = r2Data.galleries || []
        staticImages = galleries.map((img: any) => ({
          ...img,
          villaId: img.villaId || String(villaId)
        }))
      }
    } catch { /* fallback ke local JSON */ }
  }

  // Fallback ke local JSON jika R2 CDN tidak dapat diakses atau kosong
  if (staticImages.length === 0) {
    try {
      const { getLocalVillas } = await import('@/lib/local-villas')
      const allVillas = await getLocalVillas()
      if (villaId) {
        const villa = allVillas.find((v: any) => v.id === villaId)
        if (villa) {
          staticImages = villa.gallery || []
        }
      } else {
        // Gabungkan galeri dari semua villa jika tidak difilter per villa
        staticImages = allVillas.flatMap((v: any) => v.gallery || [])
      }
    } catch (err) {
      console.error('❌ Gagal memuat local gallery images:', err)
    }
  }

  if (staticImages.length > 0 && !search) {
    let filtered = staticImages

    if (villaId) {
      filtered = filtered.filter((img: any) => img.villaId === villaId)
    }
    if (category && category !== 'all') {
      filtered = filtered.filter((img: any) => img.category === category)
    }
    if (featured) {
      filtered = filtered.filter((img: any) => img.isFeatured)
    }

    const total = filtered.length
    const skip = (validPage - 1) * validPerPage
    const paginated = validPerPage >= 1000 ? filtered : filtered.slice(skip, skip + validPerPage)
    const lastPage = validPerPage >= 1000 ? 1 : Math.ceil(total / validPerPage) || 1
    const from = total > 0 ? skip + 1 : 0
    const to = total > 0 ? Math.min(skip + validPerPage, total) : 0

    const staticResponse = NextResponse.json({
      data: paginated,
      links: {
        first: `?page=1&per_page=${validPerPage}`,
        last: `?page=${lastPage}&per_page=${validPerPage}`,
        prev: validPage > 1 ? `?page=${validPage - 1}&per_page=${validPerPage}` : null,
        next: validPage < lastPage ? `?page=${validPage + 1}&per_page=${validPerPage}` : null,
      },
      meta: {
        current_page: validPage,
        from,
        last_page: lastPage,
        per_page: validPerPage,
        to,
        total,
      },
      _source: 'static-json',
    })

    staticResponse.headers.set('Cache-Control', 'no-cache, no-store, must-revalidate')
    const corsHeaders = getCorsHeaders(request)
    Object.entries(corsHeaders).forEach(([key, value]) => staticResponse.headers.set(key, value))
    return staticResponse
  }
  // ─── END STATIC JSON PATH ──────────────────────────────────────────────────

  // DB fallback disabled — gallery_images table no longer exists
  const emptyResponse = NextResponse.json({
    data: [],
    links: { first: '', last: '', prev: null, next: null },
    meta: {
      current_page: validPage,
      from: 0,
      last_page: 1,
      per_page: validPerPage,
      to: 0,
      total: 0,
    },
    _source: 'static-json-fallback',
  })

  const corsHeaders2 = getCorsHeaders(request)
  Object.entries(corsHeaders2).forEach(([key, value]) => emptyResponse.headers.set(key, value))
  return emptyResponse
}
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
