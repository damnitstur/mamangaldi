/**
 * IndexNow Submission Script
 * Submit URLs to IndexNow for instant indexing (Bing, Yandex, etc)
 * 
 * Usage:
 * npx tsx scripts/submit-to-indexnow.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const INDEXNOW_KEY = process.env.INDEXNOW_KEY || 'YOUR_INDEXNOW_KEY_HERE';
const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://projecthjiip.vercel.app';
const LOCALES = ['id', 'uk', 'us'];

interface IndexNowPayload {
  host: string;
  key: string;
  urlList: string[];
}

async function submitToIndexNow(urls: string[]) {
  const payload: IndexNowPayload = {
    host: new URL(BASE_URL).hostname,
    key: INDEXNOW_KEY,
    urlList: urls,
  };

  try {
    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      console.log(`✅ Successfully submitted ${urls.length} URLs to IndexNow`);
      return true;
    } else {
      console.error(`❌ IndexNow submission failed: ${response.status} ${response.statusText}`);
      return false;
    }
  } catch (error) {
    console.error('❌ Error submitting to IndexNow:', error);
    return false;
  }
}

async function getAllUrls(): Promise<string[]> {
  const urls: string[] = [];

  // Static pages
  const staticPages = ['', 'villas', 'gallery', 'calendar'];
  
  for (const locale of LOCALES) {
    for (const page of staticPages) {
      const path = page ? `/${locale}/${page}` : `/${locale}`;
      urls.push(`${BASE_URL}${path}`);
    }
  }

  // Villa pages
  try {
    const villas = await prisma.villas.findMany({
      where: { isActive: true },
      select: { slug: true },
    });

    for (const villa of villas) {
      for (const locale of LOCALES) {
        urls.push(`${BASE_URL}/${locale}/villa/${villa.slug}`);
      }
    }
  } catch (error) {
    console.error('Error fetching villas:', error);
  }

  return urls;
}

async function main() {
  console.log('🚀 Starting IndexNow submission...\n');

  // Check if IndexNow key is set
  if (INDEXNOW_KEY === 'YOUR_INDEXNOW_KEY_HERE') {
    console.error('❌ Please set INDEXNOW_KEY in .env file');
    console.log('\nTo get IndexNow key:');
    console.log('1. Visit: https://www.bing.com/indexnow');
    console.log('2. Generate a key');
    console.log('3. Add to .env: INDEXNOW_KEY=your-key-here');
    console.log('4. Upload key file to: public/{key}.txt\n');
    process.exit(1);
  }

  // Get all URLs
  console.log('📋 Collecting URLs...');
  const allUrls = await getAllUrls();
  console.log(`Found ${allUrls.length} URLs\n`);

  // IndexNow has a limit of 10,000 URLs per request
  // But it's better to batch in smaller chunks
  const batchSize = 100;
  let successCount = 0;

  for (let i = 0; i < allUrls.length; i += batchSize) {
    const batch = allUrls.slice(i, i + batchSize);
    console.log(`📤 Submitting batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(allUrls.length / batchSize)} (${batch.length} URLs)...`);
    
    const success = await submitToIndexNow(batch);
    if (success) {
      successCount += batch.length;
    }

    // Wait a bit between batches to be nice to the API
    if (i + batchSize < allUrls.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log('\n✨ Done!');
  console.log(`Successfully submitted ${successCount}/${allUrls.length} URLs`);
  
  await prisma.$disconnect();
}

main().catch(console.error);
