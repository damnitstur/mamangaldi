const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const prisma = new PrismaClient();
const VILLA_IMAGES_DIR = '/var/www/vilarian.com/vilarian/public/villa-images';

const API_BASE = process.env.NEXT_PUBLIC_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || '';
const API_KEY = process.env.NEXT_PUBLIC_PUBLIC_API_KEY || process.env.PUBLIC_API_KEY || '';

// ============================================================================
// HELPER: Download file
// ============================================================================
async function downloadFile(url, targetPath) {
    return new Promise((resolve, reject) => {
        const protocol = url.startsWith('https') ? https : http;
        const dir = path.dirname(targetPath);

        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const file = fs.createWriteStream(targetPath);

        protocol.get(url, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`HTTP ${response.statusCode}`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(targetPath, () => { });
            reject(err);
        });
    });
}

// ============================================================================
// STEP 1: Resync Gallery from API
// ============================================================================
async function resyncGalleryFromAPI() {
    console.log('\n' + '='.repeat(70));
    console.log('STEP 1: Resyncing Gallery from API');
    console.log('='.repeat(70) + '\n');

    if (!API_BASE || !API_KEY) {
        console.error('❌ API not configured');
        return { success: false, itemsAdded: 0 };
    }

    try {
        const villas = await prisma.villas.findMany({
            select: { id: true, id: true, name: true },
            orderBy: { id: 'asc' },
        });

        console.log(`📊 Found ${villas.length} villas\n`);

        let gallerySuccess = 0;
        let galleryFail = 0;
        let totalGalleryItemsAdded = 0;

        for (const villa of villas) {
            try {
                console.log(`🏠 Processing: ${villa.name} (VillaID: ${villa.id})`);

                const galleryUrl = new URL(`${API_BASE}/villas/${villa.id}/galleries`);
                galleryUrl.searchParams.set('per_page', '100');

                const galleryResponse = await fetch(galleryUrl.toString(), {
                    headers: {
                        'X-Public-Api-Key': API_KEY,
                        Accept: 'application/json',
                    },
                });

                if (!galleryResponse.ok) {
                    console.error(`   ❌ Failed: ${galleryResponse.status}`);
                    galleryFail++;
                    continue;
                }

                const galleryData = await galleryResponse.json();
                const galleryItems = galleryData.data || galleryData || [];

                if (!Array.isArray(galleryItems) || galleryItems.length === 0) {
                    console.log(`   ⏭️  No gallery items`);
                    gallerySuccess++;
                    continue;
                }

                console.log(`   📸 Found ${galleryItems.length} images`);

                // Delete old gallery items
                await prisma.gallery_images.deleteMany({
                    where: { villaId: villa.id },
                });

                // Insert new items
                const itemsToCreate = galleryItems
                    .map((item, index) => ({
                        id: `${villa.id}-${index}-${Date.now()}`,
                        villaId: villa.id,
                        id: villa.id,
                        category: item.category || 'other',
                        imageUrl: item.image_url || item.imageUrl || '',
                        originalUrl: item.original_url || item.originalUrl || item.image_url || item.imageUrl || '',
                        thumbnailUrl: item.thumbnail_url || item.thumbnailUrl || null,
                        altText: item.alt_text || item.altText || null,
                        order: item.order || index,
                        isFeatured: item.is_featured || item.isFeatured || false,
                        createdAt: new Date(),
                        updatedAt: new Date(),
                    }))
                    .filter((item) => item.imageUrl);

                if (itemsToCreate.length > 0) {
                    await prisma.gallery_images.createMany({
                        data: itemsToCreate,
                        skipDuplicates: true,
                    });
                    console.log(`   ✅ Added ${itemsToCreate.length} images`);
                    totalGalleryItemsAdded += itemsToCreate.length;
                    gallerySuccess++;
                } else {
                    console.log(`   ⚠️  No valid images`);
                    galleryFail++;
                }
            } catch (error) {
                console.error(`   ❌ Error:`, error.message);
                galleryFail++;
            }
        }

        console.log(`\n📈 Gallery Sync Result:`);
        console.log(`   Successful: ${gallerySuccess}`);
        console.log(`   Failed: ${galleryFail}`);
        console.log(`   Items Added: ${totalGalleryItemsAdded}`);

        return { success: true, itemsAdded: totalGalleryItemsAdded };
    } catch (error) {
        console.error('❌ Error syncing gallery:', error.message);
        return { success: false, itemsAdded: 0 };
    }
}

// ============================================================================
// STEP 2: Download Featured Images
// ============================================================================
async function downloadFeaturedImages() {
    console.log('\n' + '='.repeat(70));
    console.log('STEP 2: Downloading Featured Images');
    console.log('='.repeat(70) + '\n');

    try {
        const villas = await prisma.villas.findMany({
            select: { id: true, slug: true, id: true },
            orderBy: { id: 'asc' },
        });

        let downloaded = 0;
        let alreadyExists = 0;
        let errors = [];

        for (const villa of villas) {
            try {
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
                const targetPath = path.join(VILLA_IMAGES_DIR, villa.id.toString(), filename);

                if (fs.existsSync(targetPath)) {
                    console.log(`⏭️  ${villa.slug}: Already exists`);
                    alreadyExists++;
                    continue;
                }

                console.log(`⬇️  ${villa.slug}: Downloading...`);
                await downloadFile(imageUrl, targetPath);
                console.log(`✅ ${villa.slug}: Downloaded`);
                downloaded++;
            } catch (error) {
                const msg = `${villa.slug}: ${error.message}`;
                console.error(`❌ ${msg}`);
                errors.push(msg);
            }
        }

        console.log(`\n📈 Download Result:`);
        console.log(`   Downloaded: ${downloaded}`);
        console.log(`   Already Existed: ${alreadyExists}`);
        if (errors.length > 0) {
            console.log(`   Errors: ${errors.length}`);
        }

        return { success: true, downloaded, errors };
    } catch (error) {
        console.error('❌ Error downloading featured images:', error.message);
        return { success: false, downloaded: 0, errors: [error.message] };
    }
}

// ============================================================================
// STEP 3: Set Thumbnails from Featured Images
// ============================================================================
async function setThumbnailsFromFeatured() {
    console.log('\n' + '='.repeat(70));
    console.log('STEP 3: Setting Thumbnails from Featured Images');
    console.log('='.repeat(70) + '\n');

    try {
        const villas = await prisma.villas.findMany({
            select: { id: true, slug: true, id: true },
            orderBy: { id: 'asc' },
        });

        let updated = 0;
        let usedFeatured = 0;
        let fallbackToFirst = 0;
        let skipped = 0;

        for (const villa of villas) {
            try {
                const featuredImages = await prisma.gallery_images.findMany({
                    where: {
                        villaId: villa.id,
                        isFeatured: true,
                    },
                    orderBy: { order: 'asc' },
                    select: { imageUrl: true },
                    take: 1,
                });

                if (featuredImages.length > 0) {
                    const featuredUrl = featuredImages[0].imageUrl;

                    let localPath = featuredUrl;
                    if (featuredUrl.includes('/storage/villa-galleries/')) {
                        const filename = featuredUrl.split('/').pop();
                        if (filename) {
                            localPath = `/villa-images/${villa.id}/${filename}`;
                        }
                    } else if (!localPath.startsWith('/villa-images/')) {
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

                    await prisma.villas.update({
                        where: { id: villa.id },
                        data: {
                            thumbnail: localPath,
                            updatedAt: new Date(),
                        },
                    });

                    console.log(`✅ ${villa.slug}: Set from featured image`);
                    updated++;
                    usedFeatured++;
                } else {
                    // Fallback to first file
                    const villaImagesPath = path.join(VILLA_IMAGES_DIR, villa.id.toString());

                    if (!fs.existsSync(villaImagesPath)) {
                        console.log(`⏭️  ${villa.slug}: No directory`);
                        skipped++;
                        continue;
                    }

                    const files = fs.readdirSync(villaImagesPath)
                        .filter(f => /\.(webp|jpg|jpeg|png|gif)$/i.test(f))
                        .sort();

                    if (files.length === 0) {
                        console.log(`⏭️  ${villa.slug}: No files`);
                        skipped++;
                        continue;
                    }

                    const localPath = `/villa-images/${villa.id}/${files[0]}`;
                    await prisma.villas.update({
                        where: { id: villa.id },
                        data: {
                            thumbnail: localPath,
                            updatedAt: new Date(),
                        },
                    });

                    console.log(`⚠️  ${villa.slug}: Fallback to first file`);
                    updated++;
                    fallbackToFirst++;
                }
            } catch (error) {
                console.error(`❌ ${villa.slug}: ${error.message}`);
                skipped++;
            }
        }

        console.log(`\n📈 Thumbnail Set Result:`);
        console.log(`   Total Updated: ${updated}`);
        console.log(`   From Featured: ${usedFeatured}`);
        console.log(`   Fallback: ${fallbackToFirst}`);
        console.log(`   Skipped: ${skipped}`);

        return { success: true, updated };
    } catch (error) {
        console.error('❌ Error setting thumbnails:', error.message);
        return { success: false, updated: 0 };
    }
}

// ============================================================================
// STEP 4: Verify Thumbnails
// ============================================================================
async function verifyThumbnails() {
    console.log('\n' + '='.repeat(70));
    console.log('STEP 4: Verifying Thumbnails');
    console.log('='.repeat(70) + '\n');

    try {
        const villas = await prisma.villas.findMany({
            select: { id: true, slug: true, id: true, thumbnail: true },
            orderBy: { id: 'asc' },
        });

        let localCount = 0;
        let remoteCount = 0;
        let nullCount = 0;
        const issues = [];

        for (const villa of villas) {
            if (!villa.thumbnail) {
                nullCount++;
                issues.push(`${villa.slug}: NULL`);
            } else if (villa.thumbnail.startsWith('/villa-images/')) {
                localCount++;
                const filePath = path.join('/var/www/vilarian.com/vilarian/public', villa.thumbnail);
                if (!fs.existsSync(filePath)) {
                    issues.push(`${villa.slug}: File not found`);
                }
            } else if (villa.thumbnail.includes('http')) {
                remoteCount++;
                issues.push(`${villa.slug}: Remote URL`);
            }
        }

        console.log(`✅ Local Files: ${localCount}`);
        console.log(`🌐 Remote URLs: ${remoteCount}`);
        console.log(`⚠️  NULL: ${nullCount}`);

        if (issues.length > 0) {
            console.log(`\n⚠️  Issues (${issues.length}):`);
            issues.slice(0, 5).forEach(i => console.log(`   - ${i}`));
            if (issues.length > 5) {
                console.log(`   ... and ${issues.length - 5} more`);
            }
        }

        // File statistics
        const dirs = fs.readdirSync(VILLA_IMAGES_DIR)
            .filter(f => !f.startsWith('.') && fs.statSync(path.join(VILLA_IMAGES_DIR, f)).isDirectory())
            .sort((a, b) => parseInt(a) - parseInt(b));

        let totalFiles = 0;
        let totalSize = 0;

        for (const dir of dirs) {
            const dirPath = path.join(VILLA_IMAGES_DIR, dir);
            const files = fs.readdirSync(dirPath)
                .filter(f => /\.(webp|jpg|jpeg|png|gif)$/i.test(f));

            if (files.length > 0) {
                files.forEach(f => {
                    totalSize += fs.statSync(path.join(dirPath, f)).size;
                });
                totalFiles += files.length;
            }
        }

        console.log(`\n📁 Local Storage:`);
        console.log(`   Total Files: ${totalFiles}`);
        console.log(`   Total Size: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);

        return {
            success: true,
            localCount,
            remoteCount,
            nullCount,
            issues: issues.length,
            totalFiles,
        };
    } catch (error) {
        console.error('❌ Error verifying:', error.message);
        return { success: false };
    }
}

// ============================================================================
// MAIN: Run all steps
// ============================================================================
async function main() {
    console.log('\n╔════════════════════════════════════════════════════════════════════╗');
    console.log('║        🏠 COMPLETE VILLA GALLERY & THUMBNAIL SYNC                  ║');
    console.log('╚════════════════════════════════════════════════════════════════════╝');

    try {
        const step1 = await resyncGalleryFromAPI();
        const step2 = await downloadFeaturedImages();
        const step3 = await setThumbnailsFromFeatured();
        const step4 = await verifyThumbnails();

        // Final Summary
        console.log('\n' + '='.repeat(70));
        console.log('📊 FINAL SUMMARY');
        console.log('='.repeat(70));

        console.log(`\n✅ Gallery Sync:`);
        console.log(`   ${step1.success ? '✓' : '✗'} Items added: ${step1.itemsAdded || 0}`);

        console.log(`\n⬇️  Featured Images Download:`);
        console.log(`   ${step2.success ? '✓' : '✗'} Downloaded: ${step2.downloaded || 0}`);
        console.log(`   Already existed: ${step2.alreadyExists || 0}`);
        if (step2.errors && step2.errors.length > 0) {
            console.log(`   Errors: ${step2.errors.length}`);
        }

        console.log(`\n🖼️  Thumbnails:`);
        console.log(`   ${step3.success ? '✓' : '✗'} Updated: ${step3.updated || 0}`);

        console.log(`\n🔍 Verification:`);
        console.log(`   ${step4.success ? '✓' : '✗'} Local files: ${step4.localCount || 0}`);
        console.log(`   Remote URLs: ${step4.remoteCount || 0}`);
        console.log(`   NULL: ${step4.nullCount || 0}`);
        console.log(`   Total storage: ${step4.totalFiles || 0} files`);

        if (step4.localCount === 28 && step4.remoteCount === 0 && step4.nullCount === 0) {
            console.log('\n' + '='.repeat(70));
            console.log('🎉 ALL SYSTEMS GO! Thumbnails ready for production.');
            console.log('='.repeat(70) + '\n');
        }
    } catch (error) {
        console.error('❌ Fatal Error:', error.message);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

main();
