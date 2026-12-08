const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const VILLA_IMAGES_DIR = '/var/www/vilarian.com/vilarian/public/villa-images';

async function fixThumbnailsToLocalFiles() {
    console.log('🔧 Fixing thumbnails to use local files...\n');

    try {
        const villas = await prisma.villas.findMany({
            select: { id: true, slug: true, id: true },
            orderBy: { id: 'asc' },
        });

        console.log(`📊 Found ${villas.length} villas\n`);

        let updated = 0;
        let skipped = 0;

        for (const villa of villas) {
            const villaImagesPath = path.join(VILLA_IMAGES_DIR, villa.id.toString());

            // Check if directory exists
            if (!fs.existsSync(villaImagesPath)) {
                console.log(`⏭️  ${villa.slug} (id: ${villa.id}): Directory not found`);
                skipped++;
                continue;
            }

            // Get all files in directory
            const files = fs.readdirSync(villaImagesPath)
                .filter(f => /\.(webp|jpg|jpeg|png|gif)$/i.test(f))
                .sort();

            if (files.length === 0) {
                console.log(`⏭️  ${villa.slug} (id: ${villa.id}): No image files`);
                skipped++;
                continue;
            }

            // Get first file as thumbnail
            const firstFile = files[0];
            const localPath = `/villa-images/${villa.id}/${firstFile}`;

            // Update thumbnail
            await prisma.villas.update({
                where: { id: villa.id },
                data: {
                    thumbnail: localPath,
                    updatedAt: new Date(),
                },
            });

            console.log(`✅ ${villa.slug}: ${localPath}`);
            updated++;
        }

        console.log(`\n📊 Summary:`);
        console.log(`   Updated: ${updated}`);
        console.log(`   Skipped: ${skipped}`);
        console.log(`   Total: ${updated + skipped}`);

        console.log(`\n✅ All local thumbnails fixed!\n`);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

fixThumbnailsToLocalFiles();
