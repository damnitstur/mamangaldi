/**
 * Gallery Auto-Ordering Logic
 * Mirrors Laravel's calculateAutoOrder() function
 */

import { GalleryImage } from '@/api/GalleryApiClient'

// Category priority order (highest to lowest)
const CATEGORY_PRIORITY: Record<string, number> = {
  'thumbnail': 0,  // Cover image always first
  'bedroom': 1,
  'pool': 2,
  'living': 3,
  'kitchen': 4,
  'outdoor': 5,
  'exterior': 5, // fallback for legacy
  'bathroom': 6,
  'other': 7,
}

// Category display names for auto-title generation
const CATEGORY_TITLES: Record<string, string> = {
  'bedroom': 'Kamar',
  'pool': 'Kolam Renang',
  'living': 'Ruang Tamu',
  'kitchen': 'Dapur',
  'outdoor': 'Area Luar',
  'exterior': 'Exterior',
  'bathroom': 'Kamar Mandi',
  'other': 'Lainnya',
}

/**
 * Generate auto title based on category and is_cover flag
 */
export function generateAutoTitle(category: string, isCover: boolean): string {
  if (isCover) {
    return 'Thumbnail'
  }
  return CATEGORY_TITLES[category] || category
}

/**
 * Calculate auto sort_order for all images based on:
 * 1. Cover image (is_cover) → always sort_order 1
 * 2. Category priority
 * 3. Existing sort_order within category
 */
export function calculateAutoOrder(images: GalleryImage[]): Record<number, number> {
  const result: Record<number, number> = {}
  
  // Separate images
  const coverImage = images.find(img => img.is_cover)
  const regularImages = images.filter(img => !img.is_cover)
  
  let sortOrder = 1
  
  // Cover image gets sort_order = 1
  if (coverImage) {
    result[coverImage.id] = sortOrder
    sortOrder++
  }
  
  // Group regular images by category
  const imagesByCategory = new Map<string, GalleryImage[]>()
  regularImages.forEach(img => {
    const category = img.category || 'other'
    if (!imagesByCategory.has(category)) {
      imagesByCategory.set(category, [])
    }
    imagesByCategory.get(category)!.push(img)
  })
  
  // Sort categories by priority
  const sortedCategories = Array.from(imagesByCategory.entries())
    .sort(([catA], [catB]) => {
      const priorityA = CATEGORY_PRIORITY[catA] ?? 999
      const priorityB = CATEGORY_PRIORITY[catB] ?? 999
      return priorityA - priorityB
    })
  
  // Assign sort_order for each category
  sortedCategories.forEach(([_, imgsInCategory]) => {
    imgsInCategory.forEach(img => {
      result[img.id] = sortOrder
      sortOrder++
    })
  })
  
  return result
}

/**
 * Apply auto-ordering to images array
 * Returns new images array with updated sort_order values
 */
export function applyAutoOrder(images: GalleryImage[]): GalleryImage[] {
  const autoOrder = calculateAutoOrder(images)
  
  return images.map(img => ({
    ...img,
    sort_order: autoOrder[img.id] ?? img.sort_order,
  }))
}

/**
 * Find new index of an image after auto-ordering
 */
export function findNewIndex(images: GalleryImage[], imageId: number): number {
  const ordered = applyAutoOrder(images)
  const newIndex = ordered.findIndex(img => img.id === imageId)
  return newIndex >= 0 ? newIndex : 0
}

/**
 * Get category priority level
 */
export function getCategoryPriority(category: string): number {
  return CATEGORY_PRIORITY[category] ?? 999
}

/**
 * Validate if category order is correct (for debugging)
 */
export function isOrderedByCategory(images: GalleryImage[]): boolean {
  const ordered = applyAutoOrder(images)
  return images.every((img, idx) => img.id === ordered[idx].id)
}
