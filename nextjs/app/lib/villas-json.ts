/**
 * Load villas data from static JSON file
 * This is used by public pages to avoid database queries
 */

import fs from 'fs/promises'
import path from 'path'

export interface VillaJSON {
  id: string
  name: string
  slug: string
  description: string | null
  shortDescription: string | null
  location: string | null
  googleMapsUrl: string | null
  bedrooms: number
  bathrooms: number
  maxGuests: number
  basePrice: number | null
  thumbnail: string | null
  amenities: Array<{
    id: string
    name: string
    icon: string | null
  }>
  gallery: Array<{
    id: string
    category: string
    imageUrl: string
    thumbnailUrl: string | null
    altText: string | null
    order: number
    isFeatured: boolean
  }>
  createdAt: string
  updatedAt: string
}

interface VillasCache {
  data: VillaJSON[] | null
  timestamp: number
}

// Cache in memory (will be fresh after each build/restart)
let villasCache: VillasCache = {
  data: null,
  timestamp: 0,
}

/**
 * Get all villas from static JSON file
 */
export async function getAllVillasFromJSON(): Promise<any[]> {
  // Return cached data if available
  if (villasCache.data) {
    return villasCache.data
  }

  try {
    const jsonPath = path.join(process.cwd(), 'app', 'data', 'villas.json')
    const jsonData = await fs.readFile(jsonPath, 'utf-8')
    const villas = JSON.parse(jsonData) as any[]

    // Cache the data
    villasCache.data = villas
    villasCache.timestamp = Date.now()

    return villas
  } catch (error) {
    console.error('❌ Failed to load villas from JSON:', error)
    return []
  }
}

/**
 * Get single villa by slug from static JSON
 */
export async function getVillaBySlugFromJSON(slug: string): Promise<VillaJSON | null> {
  const villas = await getAllVillasFromJSON()
  return villas.find((v) => v.slug === slug) || null
}

/**
 * Get single villa by ID from static JSON
 */
export async function getVillaByIdFromJSON(id: string): Promise<VillaJSON | null> {
  const villas = await getAllVillasFromJSON()
  return villas.find((v) => v.id === id) || null
}

/**
 * Get multiple villas by IDs from static JSON
 */
export async function getVillasByIdsFromJSON(ids: string[]): Promise<VillaJSON[]> {
  const villas = await getAllVillasFromJSON()
  return villas.filter((v) => ids.includes(v.id))
}

/**
 * Get featured villas (with gallery images) from static JSON
 */
export async function getFeaturedVillasFromJSON(limit?: number): Promise<VillaJSON[]> {
  const villas = await getAllVillasFromJSON()
  const featured = villas
    .filter((v) => v.gallery && v.gallery.length > 0)
    .slice(0, limit)
  return featured
}

/**
 * Search villas by name or description
 */
export async function searchVillasFromJSON(query: string): Promise<VillaJSON[]> {
  const villas = await getAllVillasFromJSON()
  const lowerQuery = query.toLowerCase()

  return villas.filter(
    (v) =>
      v.name.toLowerCase().includes(lowerQuery) ||
      v.description?.toLowerCase().includes(lowerQuery) ||
      v.shortDescription?.toLowerCase().includes(lowerQuery)
  )
}

/**
 * Get all gallery images from all villas
 */
export async function getAllGalleryImagesFromJSON() {
  const villas = await getAllVillasFromJSON()
  const allImages: Array<any> = []

  for (const villa of villas) {
    for (const image of villa.gallery || []) {
      allImages.push({
        ...image,
        villaId: villa.id,
        villaName: villa.name,
        villaSlug: villa.slug,
      })
    }
  }

  return allImages
}

/**
 * Clear cache (useful for testing or manual refresh)
 */
export function clearVillasCache() {
  villasCache.data = null
  villasCache.timestamp = 0
}
