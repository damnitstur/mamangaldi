/**
 * Image caching utility untuk gallery yang jarang berubah
 * Simpan images sebagai base64 di localStorage untuk menghindari CORS issues
 */

const CACHE_PREFIX = 'villa_image_cache_'
const CACHE_EXPIRY = 7 * 24 * 60 * 60 * 1000 // 7 days
const ASSETS_ORIGIN = 'https://assets.kuyvillapuncak.com'
const PROXY_PATH = '/proxy-assets'

interface CacheEntry {
  dataUrl: string
  timestamp: number
  lastModified?: string
}

/**
 * Rewrite assets URL to use same-origin proxy to bypass CORS
 * https://assets.villapuncak.store/images/... → /proxy-assets/images/...
 */
function toProxyUrl(imageUrl: string): string {
  if (imageUrl.startsWith(ASSETS_ORIGIN)) {
    return imageUrl.replace(ASSETS_ORIGIN, PROXY_PATH)
  }
  return imageUrl
}

/**
 * Get cached image sebagai data URL
 */
export function getCachedImage(imageUrl: string): string | null {
  if (!imageUrl) return null

  const cacheKey = CACHE_PREFIX + btoa(imageUrl)

  try {
    const cached = localStorage.getItem(cacheKey)
    if (!cached) return null

    const entry: CacheEntry = JSON.parse(cached)
    const age = Date.now() - entry.timestamp

    // Check if cache masih valid (7 hari)
    if (age > CACHE_EXPIRY) {
      localStorage.removeItem(cacheKey)
      return null
    }

    return entry.dataUrl
  } catch (error) {
    console.error('Error reading from cache:', error)
    return null
  }
}

/**
 * Cache image sebagai base64 data URL
 * Uses same-origin proxy for cross-origin assets to avoid CORS issues
 */
export async function cacheImage(imageUrl: string, lastModified?: string): Promise<string | null> {
  if (!imageUrl) return null

  // Check cache dulu
  const cached = getCachedImage(imageUrl)
  if (cached) {
    return cached
  }

  // Rewrite cross-origin URL to same-origin proxy
  const fetchUrl = toProxyUrl(imageUrl)

  try {
    console.log('Fetching image for cache:', fetchUrl)

    const response = await fetch(fetchUrl)

    if (!response.ok) {
      console.error('Failed to fetch image:', response.status, fetchUrl)
      return null
    }

    const blob = await response.blob()
    const reader = new FileReader()

    return new Promise<string | null>((resolve) => {
      reader.onload = () => {
        const dataUrl = reader.result as string

        // Store di cache (use original URL as key)
        const cacheKey = CACHE_PREFIX + btoa(imageUrl)
        try {
          const entry: CacheEntry = {
            dataUrl,
            timestamp: Date.now(),
            lastModified,
          }
          localStorage.setItem(cacheKey, JSON.stringify(entry))
          console.log('Image cached:', imageUrl)
        } catch (e) {
          console.warn('Failed to store in cache (quota?):', e)
        }

        resolve(dataUrl)
      }

      reader.onerror = () => {
        console.error('Failed to read blob:', fetchUrl)
        resolve(null)
      }

      reader.readAsDataURL(blob)
    })
  } catch (error) {
    console.error('Error caching image:', error, fetchUrl)
    return null
  }
}

/**
 * Batch cache images - untuk preload gallery saat load halaman
 */
export async function batchCacheImages(
  imageUrls: string[],
  onProgress?: (current: number, total: number) => void
): Promise<Map<string, string | null>> {
  const results = new Map<string, string | null>()

  for (let i = 0; i < imageUrls.length; i++) {
    const imageUrl = imageUrls[i]
    const dataUrl = await cacheImage(imageUrl)
    results.set(imageUrl, dataUrl)

    if (onProgress) {
      onProgress(i + 1, imageUrls.length)
    }

    // Add small delay antara requests untuk tidak overload
    await new Promise((resolve) => setTimeout(resolve, 50))
  }

  return results
}

/**
 * Clear cache untuk specific image atau semua
 */
export function clearImageCache(imageUrl?: string): void {
  if (imageUrl) {
    const cacheKey = CACHE_PREFIX + btoa(imageUrl)
    localStorage.removeItem(cacheKey)
    console.log('Cleared cache for:', imageUrl)
  } else {
    // Clear semua image cache
    const keys = Object.keys(localStorage).filter((key) => key.startsWith(CACHE_PREFIX))
    keys.forEach((key) => localStorage.removeItem(key))
    console.log('Cleared all image cache')
  }
}

/**
 * Get cache stats
 */
export function getCacheStats(): {
  totalItems: number
  totalSize: string
  oldestItem?: string
  newestItem?: string
} {
  const keys = Object.keys(localStorage).filter((key) => key.startsWith(CACHE_PREFIX))
  let totalBytes = 0
  let oldest: number = Date.now()
  let newest: number = 0
  let oldestUrl = ''
  let newestUrl = ''

  keys.forEach((key) => {
    const cached = localStorage.getItem(key)
    if (cached) {
      totalBytes += cached.length
      const entry: CacheEntry = JSON.parse(cached)
      if (entry.timestamp < oldest) {
        oldest = entry.timestamp
        oldestUrl = atob(key.replace(CACHE_PREFIX, ''))
      }
      if (entry.timestamp > newest) {
        newest = entry.timestamp
        newestUrl = atob(key.replace(CACHE_PREFIX, ''))
      }
    }
  })

  const sizeKB = (totalBytes / 1024).toFixed(2)

  return {
    totalItems: keys.length,
    totalSize: `${sizeKB} KB`,
    oldestItem: oldestUrl,
    newestItem: newestUrl,
  }
}
