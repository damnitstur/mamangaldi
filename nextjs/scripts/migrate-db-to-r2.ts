/**
 * Migrate Local Image Paths to R2 URLs in Database
 * This script updates all /villa-images/ paths to R2 URLs
 */

import { prisma } from '../lib/prisma';

const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL || 'https://storage.itstur.tech';

/**
 * Convert local path to R2 URL
 */
function convertToR2Url(path: string): string {
    if (!path) return path;

    // Already R2 URL
    if (path.startsWith('http://') || path.startsWith('https://')) {
        return path;
    }

    // Local path - convert to R2
    if (path.startsWith('/villa-images/')) {
        const r2Key = path.slice(1); // Remove leading slash
        return `${R2_PUBLIC_URL}/${r2Key}`;
    }

    return path;
}

/**
 * Update villa media JSON
 */
function updateMediaJson(mediaStr: string): string {
    try {
        const media = JSON.parse(mediaStr);

        // Update thumbnail
        if (media.thumbnail) {
            media.thumbnail = convertToR2Url(media.thumbnail);
        }

        // Update cover_image
        if (media.cover_image?.image_url) {
            media.cover_image.image_url = convertToR2Url(media.cover_image.image_url);
        }

        // Update gallery array
        if (Array.isArray(media.gallery)) {
            media.gallery = media.gallery.map((url: string) => convertToR2Url(url));
        }

        return JSON.stringify(media);
    } catch (error) {
        console.error('Error parsing media JSON:', error);
        return mediaStr;
    }
}

async function migrateVillas() {
    console.log('🔄 Starting villa media migration...\n');

    const villas = await prisma.villas.findMany({
        select: {
            id: true,
            name: true,
            media: true,
            thumbnail: true,
        },
    });

    console.log(`Found ${villas.length} villas to process\n`);

    let updatedCount = 0;

    for (const villa of villas) {
        let needsUpdate = false;
        const updates: any = {};

        // Check and update media JSON
        if (villa.media && villa.media.includes('/villa-images/')) {
            const updatedMedia = updateMediaJson(villa.media);
            if (updatedMedia !== villa.media) {
                updates.media = updatedMedia;
                needsUpdate = true;
            }
        }

        // Check and update thumbnail
        if (villa.thumbnail && villa.thumbnail.startsWith('/villa-images/')) {
            updates.thumbnail = convertToR2Url(villa.thumbnail);
            needsUpdate = true;
        }

        if (needsUpdate) {
            await prisma.villas.update({
                where: { id: villa.id },
                data: updates,
            });

            updatedCount++;
            console.log(`✓ Updated: ${villa.name}`);
        } else {
            console.log(`⊘ Skipped: ${villa.name} (already using R2 URLs)`);
        }
    }

    console.log(`\n✅ Migration complete! Updated ${updatedCount}/${villas.length} villas`);
}

async function migrateGalleryImages() {
    console.log('\n🔄 Starting gallery images migration...\n');

    const images = await prisma.gallery_images.findMany({
        select: {
            id: true,
            imageUrl: true,
            thumbnailUrl: true,
        },
    });

    console.log(`Found ${images.length} gallery images to process\n`);

    let updatedCount = 0;

    for (const image of images) {
        let needsUpdate = false;
        const updates: any = {};

        // Check and update imageUrl
        if (image.imageUrl && image.imageUrl.startsWith('/villa-images/')) {
            updates.imageUrl = convertToR2Url(image.imageUrl);
            needsUpdate = true;
        }

        // Check and update thumbnailUrl
        if (image.thumbnailUrl && image.thumbnailUrl.startsWith('/villa-images/')) {
            updates.thumbnailUrl = convertToR2Url(image.thumbnailUrl);
            needsUpdate = true;
        }

        if (needsUpdate) {
            await prisma.gallery_images.update({
                where: { id: image.id },
                data: updates,
            });

            updatedCount++;
            console.log(`✓ Updated gallery image: ${image.id}`);
        }
    }

    console.log(`\n✅ Gallery migration complete! Updated ${updatedCount}/${images.length} images`);
}

async function main() {
    console.log('='.repeat(60));
    console.log('  DATABASE MIGRATION: Local Paths → R2 URLs');
    console.log('='.repeat(60));
    console.log(`R2 Public URL: ${R2_PUBLIC_URL}\n`);

    try {
        await migrateVillas();
        await migrateGalleryImages();

        console.log('\n' + '='.repeat(60));
        console.log('  ✅ ALL MIGRATIONS COMPLETED SUCCESSFULLY!');
        console.log('='.repeat(60));
    } catch (error) {
        console.error('\n❌ Migration failed:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

main();
