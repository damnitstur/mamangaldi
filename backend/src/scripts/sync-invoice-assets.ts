import { S3Client, ListObjectsV2Command, GetObjectCommand } from '@aws-sdk/client-s3';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

const client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

const BACKEND_DIR = path.resolve(__dirname, '../assets/invoice');
const ADMIN_DIR = path.resolve('/opt/mamangaldi/admin/public/invoice-assets');

async function syncAssets() {
  console.log('Menghubungkan ke Cloudflare R2 untuk sinkronisasi invoice assets...');
  const bucket = process.env.R2_BUCKET_NAME || 'store';

  const res = await client.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: 'invoice-assets',
    })
  );

  if (!res.Contents || res.Contents.length === 0) {
    console.log('Tidak ada file ditemukan di R2 path: invoice-assets/');
    return;
  }

  fs.mkdirSync(BACKEND_DIR, { recursive: true });
  fs.mkdirSync(ADMIN_DIR, { recursive: true });

  for (const item of res.Contents) {
    if (!item.Key || item.Key.endsWith('/')) continue;
    const filename = item.Key.replace(/^invoice-assets\/?/, '').trim();
    if (!filename) continue;

    console.log(`Mengunduh: ${item.Key} (${item.Size} bytes)...`);
    const obj = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: item.Key,
      })
    );

    const bytes = await obj.Body!.transformToByteArray();

    // Simpan ke backend
    const targetBackend = path.join(BACKEND_DIR, filename);
    fs.mkdirSync(path.dirname(targetBackend), { recursive: true });
    fs.writeFileSync(targetBackend, bytes);

    // Simpan ke admin public
    const targetAdmin = path.join(ADMIN_DIR, filename);
    fs.mkdirSync(path.dirname(targetAdmin), { recursive: true });
    fs.writeFileSync(targetAdmin, bytes);

    console.log(`Berhasil disimpan ke: ${filename}`);
  }

  console.log('\nSinkronisasi aset invoice selesai!');
  process.exit(0);
}

syncAssets().catch((err) => {
  console.error('Gagal sinkronisasi aset:', err);
  process.exit(1);
});
