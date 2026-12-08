/**
 * Image conversion utility for client-side processing
 * Converts images to WebP format for efficient storage and bandwidth
 */

export interface ConversionOptions {
    quality?: number; // 0-1, default 0.8
    maxWidth?: number; // optional max width, default unlimited
    maxHeight?: number; // optional max height, default unlimited
}

/**
 * Convert image file to WebP format using Canvas API
 * Runs entirely on client-side, no server processing needed
 * 
 * @param file - Original image file (JPG, PNG, etc)
 * @param options - Conversion options (quality, max dimensions)
 * @returns Promise<Blob> - WebP format blob ready for upload
 */
export async function convertImageToWebP(
    file: File,
    options: ConversionOptions = {}
): Promise<Blob> {
    const { quality = 0.8, maxWidth, maxHeight } = options;

    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const img = new Image();

                img.onload = () => {
                    try {
                        // Calculate dimensions if max size specified
                        let width = img.width;
                        let height = img.height;

                        if (maxWidth || maxHeight) {
                            const maxW = maxWidth || width;
                            const maxH = maxHeight || height;
                            const ratio = Math.min(maxW / width, maxH / height);

                            if (ratio < 1) {
                                width = Math.round(width * ratio);
                                height = Math.round(height * ratio);
                            }
                        }

                        // Create canvas and draw image
                        const canvas = document.createElement('canvas');
                        canvas.width = width;
                        canvas.height = height;

                        const ctx = canvas.getContext('2d');
                        if (!ctx) {
                            reject(new Error('Failed to get canvas context'));
                            return;
                        }

                        // White background for images with transparency
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fillRect(0, 0, width, height);

                        // Draw image
                        ctx.drawImage(img, 0, 0, width, height);

                        // Convert to WebP blob
                        canvas.toBlob(
                            (blob) => {
                                if (!blob) {
                                    reject(new Error('Failed to convert image to WebP'));
                                    return;
                                }
                                resolve(blob);
                            },
                            'image/webp',
                            quality
                        );
                    } catch (error) {
                        reject(error);
                    }
                };

                img.onerror = () => {
                    reject(new Error('Failed to load image'));
                };

                img.src = e.target?.result as string;
            } catch (error) {
                reject(error);
            }
        };

        reader.onerror = () => {
            reject(new Error('Failed to read file'));
        };

        reader.readAsDataURL(file);
    });
}

/**
 * Check if file is a lossy format (JPG, WebP)
 * @param file - File to check
 * @returns boolean
 */
export function isLossyFormat(file: File): boolean {
    const type = file.type.toLowerCase();
    return type === 'image/jpeg' || type === 'image/webp';
}

/**
 * Check if file is already WebP
 * @param file - File to check
 * @returns boolean
 */
export function isWebP(file: File): boolean {
    return file.type.toLowerCase() === 'image/webp';
}

/**
 * Format bytes to human readable size
 * @param bytes - File size in bytes
 * @returns string
 */
export function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Calculate compression ratio
 * @param originalSize - Original file size
 * @param compressedSize - Compressed file size
 * @returns object with ratio and percentage
 */
export function calculateCompressionRatio(
    originalSize: number,
    compressedSize: number
): { ratio: number; percentage: number } {
    const ratio = originalSize / compressedSize;
    const percentage = ((originalSize - compressedSize) / originalSize) * 100;
    return { ratio: Math.round(ratio * 100) / 100, percentage: Math.round(percentage) };
}

/**
 * Process multiple image files for upload
 * Converts JPG/PNG -> WebP, keeps other formats as-is
 * 
 * @param files - Array of files to process
 * @param options - Conversion options
 * @returns Promise<Array<{file: File, original: File, converted: boolean}>>
 */
export async function processImagesForUpload(
    files: File[],
    options: ConversionOptions = { quality: 0.8 }
): Promise<Array<{ file: File; original: File; converted: boolean; stats?: { originalSize: number; newSize: number } }>> {
    const results: Array<{ file: File; original: File; converted: boolean; stats?: { originalSize: number; newSize: number } }> = [];

    for (const file of files) {
        try {
            // Skip if already WebP or if not an image
            if (!file.type.startsWith('image/') || isWebP(file)) {
                results.push({
                    file,
                    original: file,
                    converted: false,
                });
                continue;
            }

            // Convert to WebP
            const blob = await convertImageToWebP(file, options);
            const convertedFile = new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), {
                type: 'image/webp',
                lastModified: Date.now(),
            });

            results.push({
                file: convertedFile,
                original: file,
                converted: true,
                stats: {
                    originalSize: file.size,
                    newSize: convertedFile.size,
                },
            });
        } catch (error) {
            // On error, keep original file
            console.warn(`Failed to convert ${file.name}:`, error);
            results.push({
                file,
                original: file,
                converted: false,
            });
        }
    }

    return results;
}
