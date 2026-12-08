/**
 * Script untuk extract translation strings dari code
 * 
 * Usage: tsx scripts/extract-translation-strings.ts
 * 
 * Script ini akan scan semua .tsx files di app/ dan components/
 * lalu extract hardcoded Indonesian/English strings
 * dan generate template untuk messages/id.json dan messages/en.json
 */

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

interface ExtractedString {
  key: string;
  value: string;
  file: string;
  line: number;
}

// Patterns untuk detect translatable strings
const patterns = [
  // String literals dalam JSX
  /["']([^"']{3,})["']/g,
  // Template literals
  /`([^`]{3,})`/g,
  // Text nodes dalam JSX (basic)
  />\s*([A-Za-z][^<]{2,})\s*</g,
];

// Common Indonesian words/patterns
const indonesianPatterns = [
  /\b(lihat|semua|villa|kamar|mandi|dapur|ruang|tamu|kolam|renang|eksterior|lainnya)\b/i,
  /\b(cari|filter|reset|loading|error|pesan|sekarang|detail|deskripsi|fasilitas|lokasi)\b/i,
  /\b(per|malam|kapasitas|tidur|tamu|harga|diskon|tersedia|booking|check|in|out)\b/i,
];

function isLikelyTranslatable(text: string): boolean {
  // Skip jika terlalu pendek
  if (text.length < 3) return false;
  
  // Skip jika hanya angka/spesial karakter
  if (/^[\d\s\.,!?\-:;]+$/.test(text)) return false;
  
  // Skip URLs, paths, class names
  if (text.includes('http://') || text.includes('https://') || text.includes('/')) return false;
  if (text.includes('className') || text.includes('src=') || text.includes('href=')) return false;
  
  // Skip jika hanya single word dan bukan Indonesian/English common word
  if (text.split(/\s+/).length === 1 && !indonesianPatterns.some(p => p.test(text))) {
    // Check if it's a common English word that might need translation
    const commonEnglishWords = ['search', 'filter', 'reset', 'loading', 'error', 'view', 'more'];
    if (!commonEnglishWords.some(w => text.toLowerCase().includes(w))) {
      return false;
    }
  }
  
  return true;
}

function extractFromFile(filePath: string): ExtractedString[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const extracted: ExtractedString[] = [];
  
  lines.forEach((line, index) => {
    // Skip comments
    if (line.trim().startsWith('//') || line.trim().startsWith('/*')) return;
    
    // Extract string literals
    const stringMatches = line.matchAll(/"([^"]{3,})"|'([^']{3,})'/g);
    for (const match of stringMatches) {
      const str = match[1] || match[2];
      if (isLikelyTranslatable(str)) {
        extracted.push({
          key: generateKey(str, filePath),
          value: str,
          file: filePath,
          line: index + 1,
        });
      }
    }
  });
  
  return extracted;
}

function generateKey(text: string, filePath: string): string {
  // Generate key dari text dan file path
  const fileName = path.basename(filePath, '.tsx');
  const folder = path.basename(path.dirname(filePath));
  
  // Clean text untuk key
  const cleanText = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 30);
  
  return `${folder}.${fileName}.${cleanText}`;
}

function groupBySection(extracted: ExtractedString[]): Record<string, Record<string, string>> {
  const grouped: Record<string, Record<string, string>> = {};
  
  extracted.forEach((item) => {
    const [section, ...rest] = item.key.split('.');
    const key = rest.join('.');
    
    if (!grouped[section]) {
      grouped[section] = {};
    }
    
    // Use first occurrence if duplicate
    if (!grouped[section][key]) {
      grouped[section][key] = item.value;
    }
  });
  
  return grouped;
}

async function main() {
  console.log('🔍 Scanning files for translatable strings...\n');
  
  // Find all .tsx files (exclude node_modules, .next, etc)
  const files = await glob('app/**/*.tsx', {
    ignore: ['**/node_modules/**', '**/.next/**', '**/admin/**'], // Exclude admin pages for now
  });
  
  console.log(`Found ${files.length} files to scan\n`);
  
  const allExtracted: ExtractedString[] = [];
  
  files.forEach((file) => {
    const extracted = extractFromFile(file);
    allExtracted.push(...extracted);
  });
  
  console.log(`📝 Extracted ${allExtracted.length} potential strings\n`);
  
  // Group by section
  const grouped = groupBySection(allExtracted);
  
  // Generate JSON template
  const output = JSON.stringify(grouped, null, 2);
  
  // Write to file
  const outputPath = path.join(process.cwd(), 'messages-extracted.json');
  fs.writeFileSync(outputPath, output, 'utf-8');
  
  console.log(`✅ Extracted strings written to: ${outputPath}\n`);
  console.log('📋 Next steps:');
  console.log('1. Review messages-extracted.json');
  console.log('2. Organize keys into logical sections (common, gallery, villa, etc.)');
  console.log('3. Copy to messages/id.json and translate to messages/en.json');
  console.log('4. Clean up and remove duplicates\n');
  
  // Print summary
  console.log('📊 Summary by section:');
  Object.keys(grouped).forEach((section) => {
    console.log(`  ${section}: ${Object.keys(grouped[section]).length} strings`);
  });
}

main().catch(console.error);

