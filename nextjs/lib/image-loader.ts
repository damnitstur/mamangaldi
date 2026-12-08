/**
 * Custom Next.js Image Loader for local villa-images
 * 
 * Handles images stored in /public/villa-images/ directory
 * Bypasses Next.js Image Optimizer for local static images to avoid 400 errors
 * 
 * Images are already optimized (stored as .webp) and properly cached,
 * so we don't need additional optimization from Next.js
 */

import type { ImageLoaderProps } from 'next/image';

export default function villarianImageLoader({ src, width, quality }: ImageLoaderProps) {
    // For local villa-images, serve directly (already optimized as WebP)
    // For remote images, use Next.js Image Optimizer
    if (src.startsWith('/villa-images/')) {
        return src;
    }

    // For remote URLs, construct Image Optimizer URL
    const params = new URLSearchParams();
    params.set('url', src);
    params.set('w', width.toString());

    if (quality) {
        params.set('q', quality.toString());
    }

    return `/_next/image?${params.toString()}`;
}
