const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const VILLA_IMAGES_DIR = '/var/www/vilarian.com/vilarian/public/villa-images';

async function verifyThumbnailSetup() {
    console.log('\n' + '='.repeat(70));
    console.log('🔍 THUMBNAIL VERIFICATION REPORT');
    console.log('='.repeat(70) + '\n');

    try {
        // 1. Check database thumbnails
        const villas = await prisma.villas.findMany({
            select: { id: true, slug: true, id: true, thumbnail: true },
            orderBy: { id: 'asc' },
        });

        console.log('📊 Database Thumbnails Status:\n');
        
        let localCount = 0;
        let remoteCount = 0;
        let nullCount = 0;
        const issues = [];

        for (const villa of villas) {
            if (!villa.thumbnail) {
                nullCount++;
                issues.push(`❌ ${villa.slug}: NULL thumbnail`);
            } else if (villa.thumbnail.startsWith('/villa-images/')) {
                localCount++;
                console.log(`✅ ${villa.slug}: Local file`);
                
                // Verify file exists
                const filePath = path.join('/var/www/vilarian.com/vilarian/public', villa.thumbnail);
                if (!fs.existsSync(filePath)) {
                    issues.push(`⚠️  ${villa.slug}: File not found at ${filePath}`);
                }
            } else if (villa.thumbnail.includes('storage.itstur.tech') || villa.thumbnail.startsWith('http')) {
                remoteCount++;
                issues.push(`🌐 ${villa.slug}: Remote URL (should be local)`);
            } else {
                issues.push(`❓ ${villa.slug}: Unknown format`);
            }
        }

        console.log(`\n📈 Summary:`);
        console.log(`   Total Villas: ${villas.length}`);
        console.log(`   ✅ Local Files: ${localCount}`);
        console.log(`   🌐 Remote URLs: ${remoteCount}`);
        console.log(`   ⚠️  NULL: ${nullCount}`);

        // 2. Check actual files
        console.log('\n' + '-'.repeat(70));
        console.log('📁 Local File Verification:\n');

        let totalFiles = 0;
        let totalSize = 0;

        const dirs = fs.readdirSync(VILLA_IMAGES_DIR)
            .filter(f => !f.startsWith('.') && fs.statSync(path.join(VILLA_IMAGES_DIR, f)).isDirectory())
            .sort((a, b) => parseInt(a) - parseInt(b));

        for (const dir of dirs) {
            const dirPath = path.join(VILLA_IMAGES_DIR, dir);
            const files = fs.readdirSync(dirPath)
                .filter(f => /\.(webp|jpg|jpeg|png|gif)$/i.test(f));
            
            if (files.length > 0) {
                let dirSize = 0;
                files.forEach(f => {
                    const fPath = path.join(dirPath, f);
                    dirSize += fs.statSync(fPath).size;
                });
                totalFiles += files.length;
                totalSize += dirSize;
                console.log(`   VillaID ${dir}: ${files.length} files (${(dirSize / 1024 / 1024).toFixed(2)} MB)`);
            }
        }

        console.log(`\n   Total: ${totalFiles} files (${(totalSize / 1024 / 1024).toFixed(2)} MB)`);

        // 3. Issues
        if (issues.length > 0) {
            console.log('\n' + '-'.repeat(70));
            console.log('⚠️  ISSUES FOUND:\n');
            issues.forEach(issue => console.log(`   ${issue}`));
        }

        // 4. Final status
        console.log('\n' + '='.repeat(70));
        if (remoteCount === 0 && nullCount === 0 && localCount === villas.length && issues.length === 0) {
            console.log('✅ ALL THUMBNAILS PROPERLY CONFIGURED!');
            console.log('   - All 28 villas have local thumbnail paths');
            console.log('   - All local files exist');
            console.log('   - Ready for production');
        } else {
            console.log('⚠️  ISSUES NEED ATTENTION:');
            if (remoteCount > 0) console.log(`   - ${remoteCount} villas still using remote URLs`);
            if (nullCount > 0) console.log(`   - ${nullCount} villas have NULL thumbnails`);
            if (issues.length > 0) console.log(`   - ${issues.length} specific issues found`);
        }
        console.log('='.repeat(70) + '\n');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

verifyThumbnailSetup();
