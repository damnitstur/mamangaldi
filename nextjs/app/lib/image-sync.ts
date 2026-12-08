/**
 * Image Sync Utilities
 * Download and save images from storage CDN to local storage
 */

import fs from 'fs/promises'
import path from 'path'
import sharp from 'sharp'

const IMAGE_BASE_DIR = path.join(process.cwd(), 'public', 'villa-images')

const ADMIN_DOMAIN = (process.env.NEXT_PUBLIC_STORAGE_URL || 'https://storage.itstur.tech').replace(/\/$/, '')

/**
 * Ensure directory exists
 */
async function ensureDir(dirPath: string): Promise<void> {
  try {
    await fs.mkdir(dirPath, { recursive: true })
  } catch (error) {
    console.error(`Error creating directory ${dirPath}:`, error)
    throw error
  }
}

/**
 * Download image from URL
 */
async function downloadImage(imageUrl: string): Promise<Buffer> {
  const url = imageUrl.startsWith('http') ? imageUrl : `${ADMIN_DOMAIN}${imageUrl}`

  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`)
    }
    const arrayBuffer = await response.arrayBuffer()
    return Buffer.from(arrayBuffer)
  } catch (error) {
    console.error(`Error downloading image ${url}:`, error)
    throw error
  }
}

/**
 * Save image to local storage (converted to WebP)
 * @param imageUrl - URL of the image to download
 * @param folderName - Folder name to save image into (typically villaId)
 * @param filename - Filename for the saved image
 * @param category - Image category for better file naming
 * @param villaName - Optional villa name for better file naming
 * @param index - Optional index for counter in filename
 * @returns Local path relative to /public
 */
export async function saveImageToLocal(
  imageUrl: string,
  folderName: string,
  filename: string,
  category?: string,
  villaName?: string,
  index?: number
): Promise<string> {
  try {
    const folderDir = path.join(IMAGE_BASE_DIR, folderName)
    await ensureDir(folderDir)

    const imageBuffer = await downloadImage(imageUrl)

    // Generate descriptive filename based on villa name and category
    let webpFilename: string
    if (villaName && category) {
      // Normalize villa name (lowercase, replace spaces/special chars with dashes)
      const normalizedVilla = villaName
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '')

      // Use index as counter if provided, otherwise use timestamp
      const counter = index !== undefined ? index + 1 : Date.now()
      webpFilename = `${normalizedVilla}-${category}-${counter}.webp`
    } else if (category) {
      const timestamp = Date.now()
      const ext = path.extname(filename)
      const base = path.basename(filename, ext)
      webpFilename = `${category}-${base}-${timestamp}.webp`
    } else {
      webpFilename = filename.replace(/\.[^.]+$/, '.webp')
    }

    // Convert to WebP format with optimized quality
    const webpBuffer = await sharp(imageBuffer)
      .webp({ quality: 80, alphaQuality: 80 })
      .toBuffer()

    const filePath = path.join(folderDir, webpFilename)
    await fs.writeFile(filePath, webpBuffer)
    console.log(`[IMAGE-SYNC] ✓ Saved to local (WebP): /villa-images/${folderName}/${webpFilename}`)

    // Return relative path from public directory
    return `/villa-images/${folderName}/${webpFilename}`
  } catch (error) {
    console.error(`[IMAGE-SYNC] ✗ Error saving image ${imageUrl}:`, error)
    throw error
  }
}

/**
 * Get image filename from URL
 */
export function getImageFilename(imageUrl: string): string {
  const url = imageUrl.startsWith('http') ? imageUrl : `${ADMIN_DOMAIN}${imageUrl}`
  const urlPath = new URL(url).pathname
  const filename = path.basename(urlPath)
  return filename || `image-${Date.now()}.jpg`
}

/**
 * Determine category from image URL or filename
 */
export function getImageCategory(imageUrl: string, altText?: string): string {
  const url = imageUrl.toLowerCase()
  const alt = (altText || '').toLowerCase()
  const combined = `${url} ${alt}`

  // Category detection logic
  if (combined.includes('pool') || combined.includes('kolam')) return 'pool'
  if (combined.includes('bedroom') || combined.includes('kamar')) return 'bedroom'
  if (combined.includes('living') || combined.includes('ruang tamu')) return 'living'
  if (combined.includes('kitchen') || combined.includes('dapur')) return 'kitchen'
  if (combined.includes('bathroom') || combined.includes('kamar mandi')) return 'bathroom'
  if (combined.includes('outdoor') || combined.includes('luar')) return 'outdoor'

  return 'other'
}

/**
 * Sync single image from storage CDN
 * @param imageUrl - URL of the image to sync
 * @param folderName - Folder name to save into (typically villaId)
 * @param altText - Alternative text for the image
 * @param order - Order/index of the image
 * @param category - Image category for naming
 * @param villaName - Optional villa name for better file naming
 * @param index - Optional index for counter
 */
export async function syncImage(
  imageUrl: string,
  folderName: string,
  altText?: string,
  order?: number,
  category?: string,
  villaName?: string,
  index?: number
): Promise<{
  localUrl: string
  category: string
  filename: string
}> {
  const filename = getImageFilename(imageUrl)
  const detectedCategory = category || getImageCategory(imageUrl, altText)

  // Save to local storage with category-based naming and villa name
  const localUrl = await saveImageToLocal(
    imageUrl,
    folderName,
    filename,
    detectedCategory,
    villaName,
    index
  )

  return {
    localUrl,
    category: detectedCategory,
    filename,
  }
}

/**
 * Sync multiple images
 * @param imageUrls - Array of image URLs to sync
 * @param folderName - Folder name to save images into (typically villaId)
 * @param categories - Optional array of categories matching imageUrls
 * @param villaName - Optional villa name for better file naming
 */
export async function syncImages(
  imageUrls: string[],
  folderName: string,
  categories?: string[],
  villaName?: string
): Promise<Array<{
  localUrl: string
  category: string
  filename: string
  originalUrl: string
}>> {
  const results = []
  console.log(`[SYNC] Starting sync for ${imageUrls.length} images, folder: ${folderName}`)

  for (let i = 0; i < imageUrls.length; i++) {
    const imageUrl = imageUrls[i]
    const category = categories?.[i]
    try {
      console.log(`[SYNC] Syncing image ${i + 1}/${imageUrls.length}: ${imageUrl}`)
      const { localUrl, category: detectedCategory, filename } = await syncImage(
        imageUrl,
        folderName,
        undefined,
        i,
        category,
        villaName,
        i
      )

      results.push({
        localUrl,
        category: detectedCategory,
        filename,
        originalUrl: imageUrl,
      })
      console.log(`[SYNC] ✓ Successfully synced: ${filename}`)
    } catch (error) {
      console.error(`[SYNC] ✗ Failed to sync image ${i + 1} ${imageUrl}:`, error)
      // Continue with other images
    }
  }

  console.log(`[SYNC] Completed: ${results.length}/${imageUrls.length} images synced`)
  return results
}

