import { NextRequest, NextResponse } from 'next/server'
import { getCorsHeaders } from '@/lib/api-security'

/**
 * GET /api/villas/email-meta
 *
 * Returns a simplified list of villa data specifically for email template rendering.
 * Sourced from R2 index.json (same source as /api/villas).
 *
 * Response format:
 * {
 *   "data": [
 *     {
 *       "id": "v-003",
 *       "name": "Villa Abah Dua",
 *       "slug": "villa-abah-dua",
 *       "thumbnail": "https://storage.itstur.tech/images/villas/elhafz-1/thumbnail.jpg",
 *       "detail_url": "https://projecthjiip.vercel.app/id/villa/elhafz-1",
 *       "capacity": 20,
 *       "bedrooms": 4,
 *       "bathrooms": 4
 *     },
 *     ...
 *   ]
 * }
 *
 * Pure On-Demand (revalidate = false). No auth required — data is public.
 * Intended consumer: admin panel (EmailDrawer).
 */

// On-Demand ISR via tag r2-json
export const revalidate = false

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://projecthjiip.vercel.app').replace(/\/$/, '')
const STORAGE_BASE  = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '')

/** Derive the best thumbnail URL from a raw villa record in index.json */
function resolveThumbnail(v: any): string | null {
  // 1. Direct thumbnail field (already an absolute URL)
  if (v.thumbnail && v.thumbnail.startsWith('http')) return v.thumbnail

  // 2. media.thumbnail
  const mediaThumbnail = v.media?.thumbnail
  if (mediaThumbnail && mediaThumbnail.startsWith('http')) return mediaThumbnail

  // 3. media.cover_image.image_url
  const coverUrl = v.media?.cover_image?.image_url
  if (coverUrl && coverUrl.startsWith('http')) return coverUrl

  // 4. First gallery image
  const firstGallery = v.gallery_images?.[0] || v.gallery?.[0]
  const galleryUrl = firstGallery?.imageUrl || firstGallery?.image_url
  if (galleryUrl && galleryUrl.startsWith('http')) return galleryUrl

  return null
}

export async function GET(request: NextRequest) {
  const corsHeaders = getCorsHeaders(request)

  if (!STORAGE_BASE) {
    return NextResponse.json(
      { error: 'STORAGE_BASE_URL not configured', data: [] },
      { status: 503, headers: corsHeaders }
    )
  }

  try {
    const r2Res = await fetch(`${STORAGE_BASE}/json/index.json`, {
      cache: 'force-cache',
      next: { tags: ['r2-json'] },
      headers: { Accept: 'application/json' },
    })

    if (!r2Res.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch villa index', data: [] },
        { status: 502, headers: corsHeaders }
      )
    }

    const allVillas: any[] = await r2Res.json()

    const data = allVillas
      .filter((v: any) => v.isActive !== false && v.id && v.slug)
      .map((v: any) => ({
        id:         v.id,
        name:       v.name || '',
        slug:       v.slug || '',
        thumbnail:  resolveThumbnail(v),
        detail_url: `${SITE_URL}/id/villa/${v.slug}`,
        capacity:   v.capacity   ?? null,
        bedrooms:   v.bedrooms   ?? null,
        bathrooms:  v.bathrooms  ?? null,
      }))

    const response = NextResponse.json({ data }, { headers: corsHeaders })
    return response
  } catch (err) {
    console.error('[email-meta] fetch error:', err)
    return NextResponse.json(
      { error: 'Internal error', data: [] },
      { status: 500, headers: corsHeaders }
    )
  }
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(request),
  })
}
