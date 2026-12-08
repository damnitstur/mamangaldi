/**
 * Multi-size WebP Image Converter for Client-Side Background Processing
 * Converts raw images to 4 standard sizes:
 * 1. thumbnail: max 360px (quality 0.80)
 * 2. medium: max 768px (quality 0.85)
 * 3. high: max 1440px (quality 0.90)
 * 4. original: max 2048px (quality 0.92)
 */

export type SizeKey = 'thumbnail' | 'medium' | 'high' | 'original';

export interface SizeConfig {
  key: SizeKey;
  label: string;
  maxWidth: number;
  quality: number;
}

export const SIZE_CONFIGS: SizeConfig[] = [
  { key: 'thumbnail', label: 'Thumbnail (360px)', maxWidth: 360, quality: 0.80 },
  { key: 'medium', label: 'Medium (768px)', maxWidth: 768, quality: 0.85 },
  { key: 'high', label: 'High Res (1440px)', maxWidth: 1440, quality: 0.90 },
  { key: 'original', label: 'Original (Max 2048px)', maxWidth: 2048, quality: 0.92 },
];

export interface ProcessedSizeResult {
  key: SizeKey;
  blob: Blob;
  width: number;
  height: number;
  sizeBytes: number;
  previewUrl: string;
}

export interface MultiSizeImageItem {
  id: string; // client-side temp id
  originalFile: File;
  originalFileName: string;
  originalSizeBytes: number;
  category: string;
  altText: string;
  isCover: boolean;
  status: 'pending' | 'resizing' | 'ready' | 'uploading' | 'success' | 'error';
  progressText: string;
  currentSizeStep?: SizeKey;
  completedSizes: SizeKey[];
  sizes: Record<SizeKey, ProcessedSizeResult | null>;
  error?: string;
}

/**
 * Load image file into HTMLImageElement
 */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Gagal memuat gambar: ${file.name}`));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error(`Gagal membaca file: ${file.name}`));
    reader.readAsDataURL(file);
  });
}

/**
 * Resize image and output as WebP Blob
 */
function resizeToWebP(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number
): Promise<{ blob: Blob; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > maxWidth) {
      const ratio = maxWidth / width;
      width = Math.round(maxWidth);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      return reject(new Error('Canvas context tidak tersedia'));
    }

    // White background for transparent PNGs
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return reject(new Error('Gagal mengkonversi ke WebP blob'));
        }
        resolve({ blob, width, height });
      },
      'image/webp',
      quality
    );
  });
}

/**
 * Process a single image into 4 sizes with progressive callback
 */
export async function processMultiSizeImage(
  file: File,
  category: string = 'general',
  onProgress?: (sizeKey: SizeKey, percent: number) => void
): Promise<Record<SizeKey, ProcessedSizeResult>> {
  const img = await loadImage(file);
  const result: Partial<Record<SizeKey, ProcessedSizeResult>> = {};

  for (let i = 0; i < SIZE_CONFIGS.length; i++) {
    const config = SIZE_CONFIGS[i];
    if (onProgress) {
      const percent = Math.round(((i) / SIZE_CONFIGS.length) * 100);
      onProgress(config.key, percent);
    }

    const { blob, width, height } = await resizeToWebP(img, config.maxWidth, config.quality);
    const previewUrl = URL.createObjectURL(blob);

    result[config.key] = {
      key: config.key,
      blob,
      width,
      height,
      sizeBytes: blob.size,
      previewUrl,
    };
  }

  if (onProgress) {
    onProgress('original', 100);
  }

  return result as Record<SizeKey, ProcessedSizeResult>;
}
