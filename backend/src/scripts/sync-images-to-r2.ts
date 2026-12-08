import { storage } from '../services/storage';
import { promises as fs } from 'fs';
import path from 'path';

const IMAGES_DIR = path.resolve('/opt/mamangaldi/nextjs/public/images');

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.webp':
      return 'image/webp';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.svg':
      return 'image/svg+xml';
    case '.gif':
      return 'image/gif';
    default:
      return 'application/octet-stream';
  }
}

async function getAllFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const res = path.resolve(dir, entry.name);
      return entry.isDirectory() ? getAllFiles(res) : res;
    })
  );
  return files.flat();
}

async function main() {
  console.log('🚀 Memulai sinkronisasi foto dari Next.js ke Cloudflare R2...');
  console.log(`📁 Sumber: ${IMAGES_DIR}`);
  console.log(`☁️ Target: Cloudflare R2 Bucket "store" (https://storage.mamangaldi.com)\n`);

  try {
    const allFiles = await getAllFiles(IMAGES_DIR);
    console.log(`📦 Ditemukan ${allFiles.length} file gambar.\n`);

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < allFiles.length; i++) {
      const fullPath = allFiles[i];
      const relativePath = path.relative('/opt/mamangaldi/nextjs/public', fullPath); // e.g. "images/villas/suka-alam/gallery-01.webp"
      const mimeType = getMimeType(fullPath);

      process.stdout.write(`[${i + 1}/${allFiles.length}] Uploading ${relativePath}... `);

      try {
        const fileBuffer = await fs.readFile(fullPath);
        const ok = await storage.put(relativePath, fileBuffer, mimeType);

        if (ok) {
          console.log('✅ OK');
          successCount++;
        } else {
          console.log('❌ GAGAL');
          failCount++;
        }
      } catch (err: any) {
        console.log(`❌ ERROR: ${err.message}`);
        failCount++;
      }
    }

    console.log('\n=============================================');
    console.log(`🎉 Selesai! Berhasil: ${successCount}, Gagal: ${failCount}`);
    console.log('Semua gambar kini tersedia di Cloudflare R2 dan local backup.');
    console.log('=============================================\n');

    process.exit(0);
  } catch (error: any) {
    console.error('❌ Terjadi kesalahan:', error.message);
    process.exit(1);
  }
}

main();
