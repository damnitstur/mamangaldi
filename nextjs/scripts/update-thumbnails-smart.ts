import { prisma } from '../lib/prisma';

/**
 * Smart thumbnail selection based on category priority + order
 * Priority: pool > living > bedroom > outdoor > kitchen > bathroom > other
 * Within category: pick the one with lowest order (first image)
 */
async function updateThumbnailsWithSmartSelection() {
    try {
        console.log('🎨 Updating thumbnails with smart category selection...\n');

        const CATEGORY_PRIORITY = {
            pool: 1,
            living: 2,
            bedroom: 3,
            outdoor: 4,
            kitchen: 5,
            bathroom: 6,
            other: 7,
        };

        const villas = await prisma.villas.findMany({
            include: {
                gallery_images: {
                    orderBy: [
                        { category: 'asc' }, // Category priority
                        { order: 'asc' }, // Order within category (first image)
                    ],
                },
            },
        });

        let updated = 0;
        let skipped = 0;
        const results: { slug: string; category: string; imageUrl: string }[] = [];

        for (const villa of villas) {
            if (!villa.gallery_images || villa.gallery_images.length === 0) {
                skipped++;
                console.log(`⏭️  ${villa.slug}: No images available\n`);
                continue;
            }

            // Sort images by category priority then by order
            const sortedImages = [...villa.gallery_images].sort((a, b) => {
                const priorityA = (CATEGORY_PRIORITY as Record<string, number>)[a.category] || 99;
                const priorityB = (CATEGORY_PRIORITY as Record<string, number>)[b.category] || 99;

                if (priorityA !== priorityB) {
                    return priorityA - priorityB;
                }
                return a.order - b.order;
            });

            const bestImage = sortedImages[0];

            if (bestImage && bestImage.imageUrl) {
                // Only update if different from current thumbnail
                if (villa.thumbnail !== bestImage.imageUrl) {
                    await prisma.villas.update({
                        where: { id: villa.id },
                        data: {
                            thumbnail: bestImage.imageUrl,
                            updatedAt: new Date(),
                        },
                    });

                    updated++;
                    console.log(`✅ ${villa.slug}`);
                    console.log(`   Category: ${bestImage.category}`);
                    console.log(`   Image: ${bestImage.imageUrl}`);
                    console.log(`   Priority: ${(CATEGORY_PRIORITY as Record<string, number>)[bestImage.category]}/7\n`);

                    results.push({
                        slug: villa.slug,
                        category: bestImage.category,
                        imageUrl: bestImage.imageUrl,
                    });
                } else {
                    console.log(`⏭️  ${villa.slug}: Already optimal (${bestImage.category})\n`);
                    skipped++;
                }
            }
        }

        console.log(`\n📊 Smart Thumbnail Update Complete:`);
        console.log(`   ✅ Updated: ${updated}`);
        console.log(`   ⏭️  Already optimal: ${skipped}`);
        console.log(`   📊 Total villas: ${villas.length}`);

        if (results.length > 0) {
            console.log('\n📸 Updated Thumbnails (Category Priority):');
            results.forEach((r) => {
                console.log(`   ${r.slug}: ${r.category}`);
            });
        }
    } catch (error) {
        console.error('❌ Error updating thumbnails:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

updateThumbnailsWithSmartSelection();
