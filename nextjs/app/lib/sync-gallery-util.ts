/**
 * Utility function to sync gallery items with categories
 * Used by both bulk sync and individual villa sync endpoints
 */

import { syncImages } from '@/app/lib/image-sync';

interface GalleryItem {
    image_url?: string;
    url?: string;
    image?: string;
    thumbnail?: string;
    category?: string;
    category_label?: string;
    title?: string;
    description?: string;
    sort_order?: number;
    order?: number;
    is_featured?: boolean;
    isFeatured?: boolean;
    is_cover?: boolean;
    isCover?: boolean;
}

interface SyncGalleryParams {
    villaId: string;
    villaName: string;
    galleryItems: GalleryItem[];
}

interface SyncGalleryResult {
    success: boolean;
    count: number;
    imageUrls: string[];
    error?: string;
}

const categoryMap: Record<string, string> = {
    kamar: 'bedroom',
    kamar_mandi: 'bathroom',
    dapur: 'kitchen',
    ruang_tamu: 'living',
    kolam_renang: 'pool',
    exterior: 'outdoor',
    lainnya: 'other',
};

const validCategories = ['bedroom', 'bathroom', 'kitchen', 'living', 'pool', 'outdoor', 'other'];

function mapCategory(apiCategory: string): string {
    const mapped = categoryMap[apiCategory];
    if (mapped && validCategories.includes(mapped)) {
        return mapped;
    }
    if (validCategories.includes(apiCategory)) {
        return apiCategory;
    }
    return 'other';
}

export async function syncGalleryWithCategories(
    params: SyncGalleryParams
): Promise<SyncGalleryResult> {
    const { villaId, villaName, galleryItems } = params;

    try {
        console.log(`[SyncGalleryUtil] Found ${galleryItems.length} gallery items for villa ${villaId}`);

        // Log first gallery item to debug category field
        if (galleryItems.length > 0) {
            console.log(`[SyncGalleryUtil] First gallery item structure:`, JSON.stringify(galleryItems[0]).substring(0, 500));
        }

        // Extract image URLs and their categories
        const imageUrls = galleryItems
            .map((item) => item.image_url || item.url || item.image || item.thumbnail || '')
            .filter((url: string) => url);

        const imageCategories = galleryItems
            .map((item) => mapCategory(item.category || 'other'))
            .filter((_, i) => (galleryItems[i].image_url || galleryItems[i].url || galleryItems[i].image || galleryItems[i].thumbnail));

        if (imageUrls.length === 0) {
            console.warn(`[SyncGalleryUtil] No valid image URLs for villa ${villaId}`);
            return { success: false, count: 0, imageUrls: [], error: 'No valid image URLs' };
        }

        console.log(`[SyncGalleryUtil] Syncing ${imageUrls.length} images for villa ${villaId}`);

        // Sync images to local storage with categories and villa name
        const syncedImages = await syncImages(imageUrls, villaId, imageCategories, villaName);

        if (syncedImages.length === 0) {
            console.warn(`[SyncGalleryUtil] Image sync returned 0 images for villa ${villaId}`);
            return { success: false, count: 0, imageUrls: [], error: 'Image sync failed' };
        }

        console.log(`[SyncGalleryUtil] Successfully synced ${syncedImages.length} images for villa ${villaId}`);

        // Note: Prisma DB write is removed because DB listing tables are cleaned up.
        // We only download the image assets locally to be served.

        const localImageUrls = syncedImages.map((img) => img.localUrl);

        return {
            success: true,
            count: syncedImages.length,
            imageUrls: localImageUrls,
        };
    } catch (error: any) {
        console.error(`[SyncGalleryUtil] Error syncing gallery for villa ${villaId}:`, error);
        return {
            success: false,
            count: 0,
            imageUrls: [],
            error: error.message,
        };
    }
}
