import { prisma } from '@/lib/prisma';
import fs from 'fs/promises';
import path from 'path';

const VILLA_IMAGES_DIR = path.join(process.cwd(), 'public', 'villa-images');

interface FileMappingResult {
  id: string;
  id: number;
  oldImageUrl: string;
  newImageUrl: string;
  filePath: string;
  found: boolean;
}

/**
 * Migrate gallery_images to use local storage paths instead of remote storage URLs
 * This script:
 * 1. Finds all gallery_images with remote storage URLs
 * 2. Matches them with actual files in /villa-images/{id}/
 * 3. Updates imageUrl to /villa-images/{id}/{filename}
 */
async function migrateGalleryToLocalStorage() {
  console.log('🚀 Starting gallery migration to local storage...');

  try {
    // Get all gallery images that still point to remote storage
    const adminImages = await prisma.gallery_images.findMany({
      where: {
        imageUrl: {
          contains: 'storage.itstur.tech',
        },
      },
    });

    console.log(`📊 Found ${adminImages.length} images pointing to storage.itstur.tech`);

    if (adminImages.length === 0) {
      console.log('✅ All images already use local storage!');
      return;
    }

    const results: FileMappingResult[] = [];
    let updated = 0;
    let failed = 0;

    // Process each image
    for (const image of adminImages) {
      try {
        const id = image.id;
        const villaDirPath = path.join(VILLA_IMAGES_DIR, id.toString());

        // Check if villa directory exists
        let villaDirExists = false;
        try {
          await fs.access(villaDirPath);
          villaDirExists = true;
        } catch {
          villaDirExists = false;
        }

        if (!villaDirExists) {
          console.warn(`⚠️  Directory not found: /villa-images/${id}/`);
          results.push({
            id: image.id,
            id,
            oldImageUrl: image.imageUrl,
            newImageUrl: '',
            filePath: villaDirPath,
            found: false,
          });
          failed++;
          continue;
        }

        // List files in villa directory
        const files = await fs.readdir(villaDirPath);
        const webpFiles = files.filter((f) => f.endsWith('.webp')).sort();

        if (webpFiles.length === 0) {
          console.warn(`⚠️  No WebP files found for villa ${id}`);
          results.push({
            id: image.id,
            id,
            oldImageUrl: image.imageUrl,
            newImageUrl: '',
            filePath: villaDirPath,
            found: false,
          });
          failed++;
          continue;
        }

        // Try to find matching file
        // Extract original filename from admin URL
        const originalFilename = image.imageUrl.split('/').pop() || '';
        const filenameWithoutExt = originalFilename.replace(/\.[^.]+$/, '');

        // Find WebP file that matches category or use order-based matching
        const orderIndex = image.order || 0;
        let matchedFile = webpFiles[orderIndex];

        if (!matchedFile) {
          // Fallback to first available WebP if order is out of range
          matchedFile = webpFiles[0];
        }

        if (!matchedFile) {
          console.warn(`⚠️  No matching file for image ${image.id}`);
          results.push({
            id: image.id,
            id,
            oldImageUrl: image.imageUrl,
            newImageUrl: '',
            filePath: villaDirPath,
            found: false,
          });
          failed++;
          continue;
        }

        const newImageUrl = `/villa-images/${id}/${matchedFile}`;

        // Update database
        await prisma.gallery_images.update({
          where: { id: image.id },
          data: { imageUrl: newImageUrl },
        });

        results.push({
          id: image.id,
          id,
          oldImageUrl: image.imageUrl,
          newImageUrl,
          filePath: path.join(villaDirPath, matchedFile),
          found: true,
        });

        updated++;

        if (updated % 50 === 0) {
          console.log(`✓ Updated ${updated} images...`);
        }
      } catch (error) {
        console.error(`❌ Error processing image ${image.id}:`, error);
        results.push({
          id: image.id,
          id: image.id,
          oldImageUrl: image.imageUrl,
          newImageUrl: '',
          filePath: '',
          found: false,
        });
        failed++;
      }
    }

    console.log('\n📊 Migration Results:');
    console.log(`   ✅ Successfully updated: ${updated}`);
    console.log(`   ❌ Failed: ${failed}`);
    console.log(`   📈 Total processed: ${updated + failed}/${adminImages.length}`);

    // Summary of failed migrations
    if (failed > 0) {
      const failedResults = results.filter((r) => !r.found);
      console.log(`\n⚠️  Failed migrations (first 10):`);
      failedResults.slice(0, 10).forEach((r) => {
        console.log(`   - ID: ${r.id}, PostId: ${r.id}`);
      });
    }

    console.log('\n✅ Gallery migration completed!');
    console.log('\n📝 To verify results, run:');
    console.log("   curl 'http://localhost:3000/api/gallery?per_page=3' | jq '.data[] | {imageUrl}'");
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run migration
migrateGalleryToLocalStorage();
