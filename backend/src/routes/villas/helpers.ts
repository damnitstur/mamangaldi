import { db } from '../../db';
import { properties } from '../../db/schema';
import { eq } from 'drizzle-orm';

export function extractR2Key(urlOrKey: string): string {
  if (!urlOrKey) return '';
  return urlOrKey.replace(/^https?:\/\/[^\/]+\//, '').replace(/^\/+/, '');
}

export async function resolveProperty(idOrSlug?: string) {
  if (!idOrSlug) return null;
  const numId = parseInt(idOrSlug);
  if (!isNaN(numId) && String(numId) === idOrSlug) {
    const prop = await db.select().from(properties).where(eq(properties.id, numId)).then((r) => r[0]);
    if (prop) return prop;
  }
  return db.select().from(properties).where(eq(properties.slug, idOrSlug)).then((r) => r[0]);
}
