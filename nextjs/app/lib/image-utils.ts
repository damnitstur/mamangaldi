/**
 * Transform old Laravel storage paths to new /villa-images/ paths
 * @param imageUrl - Image URL that may contain old storage paths
 * @param villaId - Villa string ID for constructing the path
 * @returns Transformed image URL with correct path
 */
export function transformImagePath(imageUrl: string | undefined | null, villaId?: string): string {
  if (!imageUrl) return '/images/fallback.webp'

  // Handle /storage/villa-galleries/ paths
  if (imageUrl.includes('/storage/villa-galleries/')) {
    const filename = imageUrl.split('/').pop()
    if (villaId && filename) {
      return `/villa-images/${villaId}/${filename}`
    }
    return '/images/fallback.webp'
  }

  // Handle old-style timestamp prefixed filenames (e.g., 1762329127_Villa-Bosa-2-17.webp)
  // These are typically just filenames without a directory
  if (/^\d{10,}\_/.test(imageUrl) && !imageUrl.startsWith('/')) {
    if (villaId) {
      return `/villa-images/${villaId}/${imageUrl}`
    }
    return '/images/fallback.webp'
  }

  // Already correct format
  if (imageUrl.startsWith('/villa-images/')) {
    return imageUrl
  }

  return imageUrl
}

/**
 * Convert relative image paths to absolute URLs
 * Serves images directly from the server (/villa-images/)
 * @param imageUrl - Relative or absolute image URL
 * @param villaId - Optional villa string ID for transforming old-style paths
 * @returns Absolute image URL
 */
export function getImageUrl(imageUrl: string | undefined | null, villaId?: string): string {
  if (!imageUrl) {
    // Fallback to placeholder in /public/images
    return '/images/fallback.webp'
  }

  // If already absolute URL and is local, return as is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    // CDN dan domain kita sendiri — langsung dipakai
    if (
      imageUrl.includes('storage.itstur.tech') ||
      imageUrl.includes('elhafz.com') ||
      imageUrl.includes('itstur.tech') ||
      imageUrl.includes(typeof window !== 'undefined' ? window?.location?.hostname : '')
    ) {
      return imageUrl;
    }
    // Return external URLs as-is
    return imageUrl
  }

  // If local path, serve directly from server
  if (
    imageUrl.startsWith('/villa-images/') ||
    imageUrl.startsWith('/calendar-thumbs/') ||
    imageUrl.startsWith('/storage/') ||
    imageUrl.startsWith('/images/')
  ) {
    return imageUrl
  }

  // Transform old-style paths if villaId is provided
  if (villaId) {
    return transformImagePath(imageUrl, villaId)
  }

  // If relative path, return as is
  if (imageUrl.startsWith('/')) {
    return imageUrl
  }

  // If no leading slash, assume it's a relative path
  return `/villa-images/${imageUrl}`
}

/**
 * Convert image URL to absolute URL for SEO/metadata
 * Serves images directly from the server
 * @param imageUrl - Image URL (can be local path or absolute)
 * @param baseUrl - Base URL for the site (optional)
 * @returns Absolute image URL
 */
export function getAbsoluteImageUrl(
  imageUrl: string | undefined | null,
  baseUrl?: string
): string {
  if (!imageUrl) {
    return baseUrl ? `${baseUrl}/images/fallback.webp` : '/images/fallback.webp'
  }

  // Already absolute URL, return as is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl
  }

  // Local path - serve from our server
  if (
    imageUrl.startsWith('/villa-images/') ||
    imageUrl.startsWith('/calendar-thumbs/') ||
    imageUrl.startsWith('/storage/') ||
    imageUrl.startsWith('/images/')
  ) {
    if (baseUrl) {
      return `${baseUrl}${imageUrl}`
    }
    return imageUrl
  }

  // Relative path - assume villa-images
  if (imageUrl.startsWith('/')) {
    if (baseUrl) {
      return `${baseUrl}/villa-images${imageUrl}`
    }
    return `/villa-images${imageUrl}`
  }

  // No leading slash
  if (baseUrl) {
    return `${baseUrl}/villa-images/${imageUrl}`
  }
  return `/villa-images/${imageUrl}`
}
