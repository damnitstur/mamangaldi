/**
 * clear-thumbs-folder.ts
 * 
 * Script untuk menghapus semua folder 'thumbs' di dalam direktori public/villa-images/
 * Usage: npx tsx scripts/clear-thumbs-folder.ts
 */

import fs from 'fs';
import path from 'path';
import { prisma } from '../lib/prisma';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const CALENDAR_THUMBS_DIR = path.join(PUBLIC_DIR, 'calendar-thumbs');

async function main() {
    console.log('🧹 Membersihkan data dan folder thumbs...\n');

    console.log('🗑️  Menghapus data dari database...');
    const dbResult = await prisma.calendar_thumbnails.deleteMany();
    console.log(`  ✓ ${dbResult.count} data calendar_thumbnails berhasil dihapus dari database.\n`);

    if (!fs.existsSync(CALENDAR_THUMBS_DIR)) {
        console.log('Direktori calendar-thumbs tidak ditemukan.');
        return;
    }

    const villaDirs = fs.readdirSync(CALENDAR_THUMBS_DIR);
    let deletedCount = 0;

    for (const dir of villaDirs) {
        const fullPath = path.join(CALENDAR_THUMBS_DIR, dir);
        // Pastikan itu adalah sebuah folder
        if (fs.statSync(fullPath).isDirectory()) {
            fs.rmSync(fullPath, { recursive: true, force: true });
            console.log(`  ✓ Terhapus: public/calendar-thumbs/${dir}/`);
            deletedCount++;
        }
    }

    console.log(`\n✅ Selesai! ${deletedCount} folder thumbs berhasil dihapus.`);
    await prisma.$disconnect();
}

main().catch(async (err) => {
    console.error('Error:', err);
    await prisma.$disconnect();
    process.exit(1);
});
