import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function syncThumbnails() {
    try {
        console.log('🔄 Starting thumbnail sync from featured images...\n');

        // Get all villas with their featured images
        const villas = await prisma.villas.findMany({
            include: {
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
                // Update thumbnail dari featured image
                await prisma.villas.update({
                    where: { id: villa.id },
                    data: {
                        thumbnail: featuredImage.imageUrl,
                        updatedAt: new Date(),
                    },
                });
                updated++;
                console.log(`✅ ${villa.slug}: ${featuredImage.imageUrl}`);
            } else {
                skipped++;
                console.log(`⏭️  ${villa.slug}: No featured image`);
            }
        }

        console.log(`\n📊 Sync Summary:`);
        console.log(`   Total villas: ${villas.length}`);
        console.log(`   Updated: ${updated}`);
        console.log(`   Skipped: ${skipped}`);

    } catch (error) {
        console.error('❌ Error syncing thumbnails:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

syncThumbnails();
