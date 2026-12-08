import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function updateFeaturedImagesToWebp() {
    try {
        console.log('🔄 Updating featured images to WebP format...\n');

        const villas = await prisma.villas.findMany({
            select: {
                id: true,
                id: true,
                slug: true,
                gallery_images: {
                    where: { isFeatured: true },
                    take: 1,
                },
            },
        });





        let updated = 0;
        let skipped = 0;

        for (const villa of villas) {
            const featuredImage = villa.gallery_images[0];

            if (featuredImage) {
                // Convert imageUrl to webp from public/villa-images
                // Original: /storage/images/villa-xxx/image.jpg
                // Convert to: /villa-images/{id}/villa-xxx-*.webp (first webp)

                const villaId = villa.id;
                const villaSlug = villa.slug;

                const villImagesDir = path.join(
                    process.cwd(),
                    'public/villa-images',
                    villaId.toString()
                );

                if (fs.existsSync(villImagesDir)) {
                    const files = fs.readdirSync(villImagesDir);
                    const webpFiles = files.filter(f => f.endsWith('.webp'));

                    if (webpFiles.length > 0) {
                        // Use first webp as featured image
                        const webpUrl = `/villa-images/${villaId}/${webpFiles[0]}`;

                        await prisma.gallery_images.update({
                            where: { id: featuredImage.id },
                            data: {
                                imageUrl: webpUrl,
                            },
                        });

                        // Also update villas thumbnail
                        await prisma.villas.update({
                            where: { id: villa.id },
                            data: {
                                thumbnail: webpUrl,
                                updatedAt: new Date(),
                            },
                        });

                        updated++;
                        console.log(`✅ ${villaSlug}: ${webpUrl}`);
                    } else {
                        skipped++;
                        console.log(`⏭️  ${villaSlug}: No WebP files found in public/villa-images/${villaId}`);
                    }
                } else {
                    skipped++;
                    console.log(`⏭️  ${villaSlug}: Directory public/villa-images/${villaId} not found`);
                }
            } else {
                skipped++;
                console.log(`⏭️  ${villaSlug}: No featured image`);
            }
        }

        console.log(`\n📊 Update Summary:`);
        console.log(`   Total villas: ${villas.length}`);
        console.log(`   Updated to WebP: ${updated}`);
        console.log(`   Skipped: ${skipped}`);

    } catch (error) {
        console.error('❌ Error updating featured images:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

updateFeaturedImagesToWebp();
