import { NextRequest, NextResponse } from 'next/server'
import { validateApiRequest, getCorsHeaders } from '@/lib/api-security'
import { compareVillasElhafzFirst } from '@/app/lib/villa-sort'

// Cache villas for 48 hours since villa data (including thumbnails) rarely changes
export const revalidate = false // Only revalidate on-demand via sync

export async function GET(request: NextRequest) {
  const customHeader = request.headers.get('X-Requested-By')

  // Validate API request (check origin/referer)
  const validationError = validateApiRequest(request)
  if (validationError) {
    return validationError
  }

  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search') || ''
  const id = searchParams.get('id') || ''
  const page = parseInt(searchParams.get('page') || '1')
  const perPage = parseInt(searchParams.get('per_page') || '12')

  // ─── R2 JSON PATH (zero DB) ────────────────────────────────────────────────
  // Baca dari R2 CDN — data di-generate Laravel
  const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '')
  let staticVillas: any[] = []
  if (STORAGE_BASE) {
    try {
      const r2Res = await fetch(`${STORAGE_BASE}/json/index.json`, {
        cache: 'force-cache',
        next: { tags: ['r2-json'] },
        headers: { Accept: 'application/json' },
      })
      if (r2Res.ok) staticVillas = await r2Res.json()
    } catch { /* fallback ke local JSON */ }
  }

  // Fallback ke local JSON jika R2 CDN tidak dapat diakses atau kosong
  if (staticVillas.length === 0) {
    try {
      const { getLocalVillas } = await import('@/lib/local-villas')
      staticVillas = await getLocalVillas()
    } catch (err) {
      console.error('❌ Gagal memuat local villas:', err)
    }
  }

  if (staticVillas.length > 0) {
    // Filter: hanya villa aktif
    let filtered = staticVillas.filter((v: any) => v.isActive !== false)

    if (id) {
      filtered = filtered.filter((v: any) => v.id === id)
    }

    if (search) {
      const query = search.toLowerCase()
      filtered = filtered.filter((v: any) =>
        v.name?.toLowerCase().includes(query) ||
        v.description?.toLowerCase().includes(query)
      )
    }

    // Sort: Elhafz dulu, lalu by name
    filtered.sort((a: any, b: any) => compareVillasElhafzFirst(a, b))

    const total = filtered.length
    const skip = (page - 1) * perPage
    const paginated = perPage >= 200 ? filtered : filtered.slice(skip, skip + perPage)
    const lastPage = perPage >= 200 ? 1 : Math.ceil(total / perPage)

    const staticResponse = NextResponse.json({
      data: paginated,
      links: {
        first: `?page=1&per_page=${perPage}`,
        last: `?page=${lastPage}&per_page=${perPage}`,
        prev: page > 1 ? `?page=${page - 1}&per_page=${perPage}` : null,
        next: page < lastPage ? `?page=${page + 1}&per_page=${perPage}` : null,
      },
      meta: {
        current_page: page,
        from: skip + 1,
        last_page: lastPage,
        links: [
          { url: page > 1 ? `?page=${page - 1}&per_page=${perPage}` : null, label: '&laquo; Previous', active: false },
          { url: `?page=${page}&per_page=${perPage}`, label: page.toString(), active: true },
          { url: page < lastPage ? `?page=${page + 1}&per_page=${perPage}` : null, label: 'Next &raquo;', active: false },
        ],
        path: '',
        per_page: perPage,
        to: Math.min(skip + perPage, total),
        total,
      },
      _source: 'static-json',
    })

    const corsHeaders = getCorsHeaders(request)
    Object.entries(corsHeaders).forEach(([key, value]) => staticResponse.headers.set(key, value))
    return staticResponse
  }
  // ─── END STATIC JSON PATH ─────────────────────────────────────────────────

  console.log('⚡ Static JSON kosong/filter aktif — fallback ke DB (DISABLED)');

  // Return empty list if JSON failed to load, because prisma.villas no longer exists.
  return NextResponse.json({
    data: [],
    links: { first: '', last: '', prev: null, next: null },
    meta: {
      current_page: page,
      from: 0,
      last_page: 1,
      links: [],
      path: '',
      per_page: perPage,
      to: 0,
      total: 0,
    },
    _source: 'static-json-fallback',
  });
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