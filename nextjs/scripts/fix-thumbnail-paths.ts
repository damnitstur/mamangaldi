import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixThumbnailPaths() {
    try {
        console.log('Fixing thumbnail paths to WebP format...\n');

        const villas = await prisma.villas.findMany({
            select: {
                id: true,
                id: true,
                slug: true,
                thumbnail: true,
                gallery_images: {
                    where: { isFeatured: true },
                    take: 1,
                    select: {
                        id: true,
                        imageUrl: true,
                    },
                },
            },
        });


        let updated = 0;
        let skipped = 0;

        const results: { slug: string; old: string; new: string }[] = [];

        for (const villa of villas) {
            const featuredImage = villa.gallery_images[0];

            if (!featuredImage?.imageUrl) {
                skipped++;
                console.log(`⊘ ${villa.slug}: No featured image found\n`);
                continue;
            }

            const imageUrl = featuredImage.imageUrl;

            // Only update if path is old format
            if (!imageUrl.startsWith('/villa-images/')) {
                skipped++;
                console.log(`⊘ ${villa.slug}: Image URL not in correct format\n`);
                continue;
            }

            await prisma.villas.update({
                where: { id: villa.id },
                data: {
                    thumbnail: imageUrl,
                    updatedAt: new Date(),
                },
            });

            updated++;
            results.push({
                slug: villa.slug,
                old: villa.thumbnail ?? 'NULL',
                new: imageUrl,
            });

            console.log(`✅ ${villa.slug}`);
            console.log(`   Old: ${villa.thumbnail ?? 'NULL'}`);
            console.log(`   New: ${imageUrl}\n`);
        }

        console.log('\n📊 Thumbnail Fix Summary:');
        console.log(`   Total villas: ${villas.length}`);
        console.log(`   Updated: ${updated}`);
        console.log(`   Skipped: ${skipped}`);

        if (results.length > 0) {
            console.log('\n Updated Thumbnails:');
            results.forEach((r) => {
                console.log(`   ${r.slug}: ${r.new}`);
            });
        }
    } catch (error) {
        console.error('Error fixing thumbnails:', error);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

fixThumbnailPaths();
