/**
 * Check Indexing Status Script
 * Check which URLs are indexed by Google
 * 
 * Usage:
 * npx tsx scripts/check-indexing-status.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://projecthjiip.vercel.app';
const LOCALES = ['id', 'uk', 'us'];

interface CheckResult {
  url: string;
  indexed: boolean;
  error?: string;
}

async function checkIfIndexed(url: string): Promise<CheckResult> {
  try {
    // Simple check: search Google for exact URL
    // Note: This is a basic check. For accurate results, use Google Search Console API
    const searchUrl = `https://www.google.com/search?q=site:${encodeURIComponent(url)}`;
    
    console.log(`Checking: ${url}`);
    
    // For now, just return the URL to check manually
    return {
      url,
      indexed: false, // Unknown, need manual check
    };
  } catch (error) {
    return {
      url,
      indexed: false,
      error: String(error),
    };
  }
}

async function getPriorityUrls(): Promise<string[]> {
  const urls: string[] = [];

  // Homepage (priority 1)
  for (const locale of LOCALES) {
    urls.push(`${BASE_URL}/${locale}`);
  }

  // Villas page (priority 2)
  for (const locale of LOCALES) {
    urls.push(`${BASE_URL}/${locale}/villas`);
  }

  // Top 10 villas (priority 3)
  try {
    const villas = await prisma.villas.findMany({
      where: { isActive: true },
      select: { slug: true },
      orderBy: { updatedAt: 'desc' },
      take: 10,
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
  console.log('🔍 Checking Indexing Status...\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const urls = await getPriorityUrls();
  
  console.log('📋 URLs to Check:\n');
  
  console.log('🏠 HOMEPAGE:');
  urls.slice(0, LOCALES.length).forEach(url => {
    console.log(`   ${url}`);
  });
  
  console.log('\n📚 VILLAS PAGE:');
  urls.slice(LOCALES.length, LOCALES.length * 2).forEach(url => {
    console.log(`   ${url}`);
  });
  
  console.log('\n🏡 TOP 10 VILLAS:');
  urls.slice(LOCALES.length * 2).forEach(url => {
    console.log(`   ${url}`);
  });

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('📊 MANUAL CHECK INSTRUCTIONS:\n');
  console.log('For each URL above, check in Google Search Console:');
  console.log('1. Go to: https://search.google.com/search-console');
  console.log('2. Paste URL in the search bar at top');
  console.log('3. Check status: "URL is on Google" = ✅ Indexed');
  console.log('4. If not indexed, click "Request Indexing"\n');

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('🔎 QUICK GOOGLE CHECK:\n');
  console.log('Search in Google:');
  console.log(`   site:${new URL(BASE_URL).hostname}\n`);
  console.log('This will show all indexed pages from your site.\n');

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('🧪 RICH RESULTS CHECK:\n');
  urls.slice(LOCALES.length * 2, LOCALES.length * 2 + 3).forEach(url => {
    console.log(`\n🔗 ${url}`);
    console.log(`   Test: https://search.google.com/test/rich-results?url=${encodeURIComponent(url)}`);
  });

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  
  await prisma.$disconnect();
}

main().catch(console.error);
