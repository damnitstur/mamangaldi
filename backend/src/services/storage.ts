import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { promises as fs } from 'fs';
import path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

export interface StorageDriver {
  put(filePath: string, content: string | Buffer, contentType?: string): Promise<boolean>;
  get(filePath: string): Promise<string | null>;
  delete(filePath: string): Promise<boolean>;
}

class LocalStorageDriver implements StorageDriver {
  private basePath: string;

  constructor(basePath = './storage') {
    this.basePath = path.resolve(basePath);
  }

  async put(filePath: string, content: string | Buffer, _contentType = 'application/json'): Promise<boolean> {
    try {
      const fullPath = path.join(this.basePath, filePath);
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.writeFile(fullPath, content);
      return true;
    } catch (err) {
      console.error(`❌ Local storage put failed for ${filePath}:`, err);
      return false;
    }
  }

  async get(filePath: string): Promise<string | null> {
    try {
      const fullPath = path.join(this.basePath, filePath);
      const data = await fs.readFile(fullPath, 'utf-8');
      return data;
    } catch {
      return null;
    }
  }

  async delete(filePath: string): Promise<boolean> {
    try {
      const fullPath = path.join(this.basePath, filePath);
      await fs.unlink(fullPath).catch(() => {});
      return true;
    } catch {
      return false;
    }
  }
}

class R2StorageDriver implements StorageDriver {
  private client: S3Client;
  private bucket: string;
  private fallbackLocal: LocalStorageDriver;

  constructor(accountId: string, accessKeyId: string, secretAccessKey: string, bucket: string) {
    this.bucket = bucket;
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
    this.fallbackLocal = new LocalStorageDriver();
  }

  async put(filePath: string, content: string | Buffer, contentType = 'application/json'): Promise<boolean> {
    // Simpan juga ke local disk untuk backup & dev mirror
    await this.fallbackLocal.put(filePath, content, contentType);

    try {
      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: filePath,
        Body: content,
        ContentType: contentType,
        CacheControl: 'public, max-age=300',
      });
      await this.client.send(command);
      console.log(`☁️ Uploaded to Cloudflare R2: ${filePath}`);
      return true;
    } catch (err) {
      console.error(`❌ Cloudflare R2 upload error for ${filePath}:`, err);
      return false;
    }
  }

  async get(filePath: string): Promise<string | null> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: filePath,
      });
      const response = await this.client.send(command);
      return (await response.Body?.transformToString()) || null;
    } catch {
      // Fallback ke local
      return this.fallbackLocal.get(filePath);
    }
  }

  async delete(filePath: string): Promise<boolean> {
    await this.fallbackLocal.delete(filePath);
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: filePath,
      });
      await this.client.send(command);
      console.log(`🗑️ Deleted from Cloudflare R2: ${filePath}`);
      return true;
    } catch (err) {
      console.error(`❌ Cloudflare R2 delete error for ${filePath}:`, err);
      return false;
    }
  }
}

function initStorage(): StorageDriver {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME || 'mamangaldi-storage';

  if (accountId && accessKeyId && secretAccessKey) {
    console.log('📦 Menggunakan Cloudflare R2 Storage');
    return new R2StorageDriver(accountId, accessKeyId, secretAccessKey, bucket);
  }

  console.log('📁 Menggunakan Local Storage Driver (./storage)');
  return new LocalStorageDriver(process.env.LOCAL_STORAGE_PATH || './storage');
}

export const storage = initStorage();
