import { NextRequest, NextResponse } from 'next/server'
import { validateApiRequest, getCorsHeaders } from '@/lib/api-security'

export const revalidate = false // Only revalidate on-demand via sync

export async function GET(request: NextRequest) {
  // Validate API request (check origin/referer)
  const validationError = validateApiRequest(request)
  if (validationError) {
    return validationError
  }

  // Return static categories since gallery_images DB table is removed
  // Categories are now managed by Laravel and served via R2 JSON
  const standardCategories = [
    { category: 'bedroom', count: 0 },
    { category: 'bathroom', count: 0 },
    { category: 'pool', count: 0 },
    { category: 'living', count: 0 },
    { category: 'kitchen', count: 0 },
    { category: 'outdoor', count: 0 },
    { category: 'other', count: 0 },
  ]

  const response = NextResponse.json({
    categories: standardCategories,
    total: 0,
  })

  // Add CORS headers for allowed origins
  const corsHeaders = getCorsHeaders(request)
  Object.entries(corsHeaders).forEach(([key, value]) => {
    response.headers.set(key, value)
  })

  return response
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
