/**
 * generate-calendar-thumbs.ts
 * 
 * Generate small WebP thumbnails for calendar UI only.
 * Per villa: 4 gallery + 1 header = max 5 thumbnails.
 * Saves to `calendar_thumbnails` table.
 * 
 * Usage: npx tsx scripts/generate-calendar-thumbs.ts
 */

import { prisma } from '../lib/prisma';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';

const THUMB_SIZE = 200;
const THUMB_QUALITY = 50;
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const VILLA_IMAGES_DIR = path.join(PUBLIC_DIR, 'villa-images');
const CALENDAR_THUMBS_DIR = path.join(PUBLIC_DIR, 'calendar-thumbs');

const TARGET_CATEGORIES = ['living', 'outdoor', 'ruang_tamu', 'exterior'];

interface GalleryImage {
    id: string;
    id: number;
    category: string;
    imageUrl: string;
    order: number;
}

function selectImages(images: GalleryImage[]): { header: GalleryImage | null; gallery: GalleryImage[] } {
    const usedIds = new Set<string>();

    // Hanya filter foto yang kategorinya sesuai target
    const targetImages = images.filter(img => TARGET_CATEGORIES.includes(img.category));

    // Header: prioritas dari target kategori (living, outdoor, dsb)
    let header: GalleryImage | null = null;
    for (const cat of TARGET_CATEGORIES) {
        const found = targetImages.find(img => img.category === cat && !usedIds.has(img.id));
        if (found) { header = found; usedIds.add(found.id); break; }
    }
    
    // Fallback: jika tidak ada kategori tersebut, tetap ambil foto pertama (agar kalender tetap punya cover)
    if (!header && images.length > 0) { header = images[0]; usedIds.add(images[0].id); }

    // Gallery: ambil dari target kategori
    const gallery: GalleryImage[] = [];
    for (const cat of TARGET_CATEGORIES) {
        if (gallery.length >= 4) break;
        const found = targetImages.find(img => img.category === cat && !usedIds.has(img.id));
        if (found) { gallery.push(found); usedIds.add(found.id); }
    }
    
    // Jika masih kurang dari 4, penuhi dengan sisa target images yang belum dipakai
    for (const img of targetImages) {
        if (gallery.length >= 4) break;
        if (!usedIds.has(img.id)) { gallery.push(img); usedIds.add(img.id); }
    }

    // Jika MASIH kurang dari 4, penuhi dengan foto apa saja dari seluruh images
    if (gallery.length < 4) {
        for (const img of images) {
            if (gallery.length >= 4) break;
            if (!usedIds.has(img.id)) { gallery.push(img); usedIds.add(img.id); }
        }
    }

    return { header, gallery };
}

async function generateThumb(sourcePath: string, destPath: string): Promise<boolean> {
    try {
        if (!fs.existsSync(sourcePath)) {
            console.warn(`  ⚠ Source not found: ${sourcePath}`);
            return false;
        }

        const destDir = path.dirname(destPath);
        if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

        // Skip if already up to date
        if (fs.existsSync(destPath)) {
            const srcStat = fs.statSync(sourcePath);
            const destStat = fs.statSync(destPath);
            if (destStat.mtimeMs >= srcStat.mtimeMs) return true;
        }

        await sharp(sourcePath)
            .resize(THUMB_SIZE, THUMB_SIZE, { fit: 'cover', position: 'centre' })
            .webp({ quality: THUMB_QUALITY })
            .toFile(destPath);

        return true;
    } catch (err) {
        console.error(`  ✗ Failed: ${sourcePath}`, err);
        return false;
    }
}

function resolveSourcePath(imageUrl: string): string {
    return imageUrl.startsWith('/') ? path.join(PUBLIC_DIR, imageUrl) : imageUrl;
}

function getThumbName(originalFilename: string): string {
    const base = path.basename(originalFilename, path.extname(originalFilename));
    return `${base}-thumb.webp`;
}

async function main() {
    console.log('🖼  Calendar Thumbnail Generator\n');

    const villas = await prisma.villas.findMany({
        where: { isActive: true },
        select: {
            id: true, id: true, slug: true, name: true,
            gallery_images: {
                orderBy: [{ isFeatured: 'desc' }, { order: 'asc' }],
                select: { id: true, id: true, category: true, imageUrl: true, order: true }
            }
        }
    });

    console.log(`Found ${villas.length} active villas\n`);

    // Clear existing calendar thumbnails
    await prisma.calendar_thumbnails.deleteMany();
    let totalGenerated = 0;

    for (const villa of villas) {
        console.log(`▸ ${villa.name} (id: ${villa.id})`);

        if (villa.gallery_images.length === 0) {
            console.log('  No images, skipping\n');
            continue;
        }

        const { header, gallery } = selectImages(villa.gallery_images);
        const thumbsDir = path.join(CALENDAR_THUMBS_DIR, villa.id.toString());

        // Hapus folder thumbs yang lama jika ada, agar bersih sebelum generate baru
        if (fs.existsSync(thumbsDir)) {
            fs.rmSync(thumbsDir, { recursive: true, force: true });
        }

        // Header thumbnail
        if (header) {
            const thumbName = getThumbName(path.basename(header.imageUrl));
            const destPath = path.join(thumbsDir, thumbName);
            const thumbUrl = `/calendar-thumbs/${villa.id}/${thumbName}`;

            if (await generateThumb(resolveSourcePath(header.imageUrl), destPath)) {
                await prisma.calendar_thumbnails.create({
                    data: {
                        id: villa.id,
                        slug: villa.slug,
                        type: 'header',
                        category: header.category,
                        thumbUrl,
                        sortOrder: 0,
                    }
                });
                totalGenerated++;
                console.log(`  ✓ header [${header.category}]`);
            }
        }

        // Gallery thumbnails
        for (let i = 0; i < gallery.length; i++) {
            const img = gallery[i];
            const thumbName = getThumbName(path.basename(img.imageUrl));
            const destPath = path.join(thumbsDir, thumbName);
            const thumbUrl = `/calendar-thumbs/${villa.id}/${thumbName}`;

            if (await generateThumb(resolveSourcePath(img.imageUrl), destPath)) {
                await prisma.calendar_thumbnails.create({
                    data: {
                        id: villa.id,
                        slug: villa.slug,
                        type: 'gallery',
                        category: img.category,
                        thumbUrl,
                        sortOrder: i + 1,
                    }
                });
                totalGenerated++;
                console.log(`  ✓ gallery [${img.category}]`);
            }
        }

        console.log('');
    }

    console.log(`✅ Done! ${totalGenerated} thumbnails generated & saved to DB.`);
    await prisma.$disconnect();
}

main().catch(async (err) => {
    console.error('Fatal error:', err);
    await prisma.$disconnect();
    process.exit(1);
});
