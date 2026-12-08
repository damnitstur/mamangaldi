const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const prisma = new PrismaClient();
const VILLA_IMAGES_DIR = '/var/www/vilarian.com/vilarian/public/villa-images';

// Helper to download file
async function downloadFile(url, targetPath) {
    return new Promise((resolve, reject) => {
        const protocol = url.startsWith('https') ? https : http;
        const dir = path.dirname(targetPath);

        // Ensure directory exists
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const file = fs.createWriteStream(targetPath);

        protocol.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Download failed with status ${response.statusCode}`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(targetPath, () => { }); // Delete partial file
            reject(err);
        });
    });
}

async function downloadAndSetThumbnailsFromFeatured() {
    console.log('⬇️  Downloading featured images and setting thumbnails...\n');

    try {
        const villas = await prisma.villas.findMany({
            select: { id: true, slug: true, id: true },
            orderBy: { id: 'asc' },
        });

        console.log(`📊 Found ${villas.length} villas\n`);

        let downloaded = 0;
        let updated = 0;
        let errors = [];

        for (const villa of villas) {
            try {
                // Find featured image
                const featuredImage = await prisma.gallery_images.findFirst({
                    where: {
                        villaId: villa.id,
                        isFeatured: true,
                    },
                    orderBy: { order: 'asc' },
                    select: { imageUrl: true },
                    take: 1,
                });

                if (!featuredImage) {
                    console.log(`⏭️  ${villa.slug}: No featured image`);
                    continue;
                }

                const imageUrl = featuredImage.imageUrl;
                const filename = imageUrl.split('/').pop() || 'featured.webp';
                const targetDir = path.join(VILLA_IMAGES_DIR, villa.id.toString());
                const targetPath = path.join(targetDir, filename);

                // Check if already exists
                if (fs.existsSync(targetPath)) {
                    console.log(`✅ ${villa.slug}: [EXISTS] ${filename}`);

                    // Update thumbnail immediately
                    const localPath = `/villa-images/${villa.id}/${filename}`;
                    await prisma.villas.update({
                        where: { id: villa.id },
                        data: {
                            thumbnail: localPath,
                            updatedAt: new Date(),
                        },
                    });
                    updated++;
                    continue;
                }

                // Download file
                console.log(`⬇️  ${villa.slug}: Downloading ${filename}...`);
                await downloadFile(imageUrl, targetPath);
                console.log(`✅ ${villa.slug}: [DOWNLOADED] ${filename}`);
                downloaded++;

                // Update thumbnail
                const localPath = `/villa-images/${villa.id}/${filename}`;
                await prisma.villas.update({
                    where: { id: villa.id },
                    data: {
                        thumbnail: localPath,
                        updatedAt: new Date(),
                    },
                });
                updated++;

            } catch (error) {
                const msg = `${villa.slug}: ${error.message}`;
                console.error(`❌ ${msg}`);
                errors.push(msg);
            }
        }

        console.log(`\n📊 Summary:`);
        console.log(`   Total Updated: ${updated}`);
        console.log(`   Downloaded: ${downloaded}`);
        console.log(`   Already Existed: ${updated - downloaded}`);
        if (errors.length > 0) {
            console.log(`   Errors: ${errors.length}`);
            console.log(`\n❌ Errors:`);
            errors.forEach(e => console.log(`   - ${e}`));
        }

        console.log(`\n✅ Featured images downloaded and thumbnails set!\n`);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

downloadAndSetThumbnailsFromFeatured();
