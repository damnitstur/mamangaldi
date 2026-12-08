const { PrismaClient } = require('@prisma/client');
const path = require('path');
const fs = require('fs');

const prisma = new PrismaClient();
const VILLA_IMAGES_DIR = '/var/www/vilarian.com/vilarian/public/villa-images';

async function setThumbnailsFromFeaturedImages() {
    console.log('🖼️  Setting thumbnails from FEATURED images only...\n');

    try {
        const villas = await prisma.villas.findMany({
            select: { id: true, slug: true, id: true },
            orderBy: { id: 'asc' },
        });

        console.log(`📊 Found ${villas.length} villas\n`);

        let updated = 0;
        let usedFeatured = 0;
        let fallbackToFirst = 0;
        let skipped = 0;
        const issues = [];

        for (const villa of villas) {
            // Find featured images for this villa
            const featuredImages = await prisma.gallery_images.findMany({
                where: {
                    villaId: villa.id,
                    isFeatured: true,
                },
                orderBy: { order: 'asc' },
                select: { imageUrl: true, category: true },
                take: 1,
            });

            if (featuredImages.length > 0) {
                const featuredUrl = featuredImages[0].imageUrl;

                // Transform URL to local path if it's an admin URL
                let localPath = featuredUrl;

                if (featuredUrl.includes('/storage/villa-galleries/')) {
                    const filename = featuredUrl.split('/').pop();
                    if (filename) {
                        localPath = `/villa-images/${villa.id}/${filename}`;
                    }
                } else if (!localPath.startsWith('/villa-images/')) {
                    // Try to match with files in directory
                    const villaImagesPath = path.join(VILLA_IMAGES_DIR, villa.id.toString());
                    if (fs.existsSync(villaImagesPath)) {
                        const files = fs.readdirSync(villaImagesPath)
                            .filter(f => /\.(webp|jpg|jpeg|png|gif)$/i.test(f))
                            .sort();

                        if (files.length > 0) {
                            localPath = `/villa-images/${villa.id}/${files[0]}`;
                            fallbackToFirst++;
                        }
                    }
                }

                // Update thumbnail
                await prisma.villas.update({
                    where: { id: villa.id },
                    data: {
                        thumbnail: localPath,
                        updatedAt: new Date(),
                    },
                });

                console.log(`✅ ${villa.slug}: [FEATURED] ${localPath}`);
                updated++;
                usedFeatured++;
            } else {
                // No featured image - fallback to first file in directory
                const villaImagesPath = path.join(VILLA_IMAGES_DIR, villa.id.toString());

                if (!fs.existsSync(villaImagesPath)) {
                    console.log(`⏭️  ${villa.slug}: No directory`);
                    skipped++;
                    issues.push(`${villa.slug}: No images directory`);
                    continue;
                }

                const files = fs.readdirSync(villaImagesPath)
                    .filter(f => /\.(webp|jpg|jpeg|png|gif)$/i.test(f))
                    .sort();

                if (files.length === 0) {
                    console.log(`⏭️  ${villa.slug}: No image files`);
                    skipped++;
                    issues.push(`${villa.slug}: No image files`);
                    continue;
                }

                const firstFile = files[0];
                const localPath = `/villa-images/${villa.id}/${firstFile}`;

                await prisma.villas.update({
                    where: { id: villa.id },
                    data: {
                        thumbnail: localPath,
                        updatedAt: new Date(),
                    },
                });

                console.log(`⚠️  ${villa.slug}: [FALLBACK] ${localPath}`);
                updated++;
                fallbackToFirst++;
            }
        }

        console.log(`\n📊 Summary:`);
        console.log(`   Total Updated: ${updated}`);
        console.log(`   📸 From Featured Images: ${usedFeatured}`);
        console.log(`   🆘 Fallback to First File: ${fallbackToFirst}`);
        console.log(`   ⏭️  Skipped: ${skipped}`);

        if (issues.length > 0) {
            console.log(`\n⚠️  Issues (${issues.length}):`);
            issues.forEach(i => console.log(`   - ${i}`));
        }

        console.log(`\n✅ Thumbnails set from featured images!\n`);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

setThumbnailsFromFeaturedImages();
