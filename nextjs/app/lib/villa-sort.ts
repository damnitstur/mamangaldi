/**
 * villa-sort.ts
 * Helper pengurutan villa agar villa bernama/slug "elhafz" tampil lebih dulu,
 * diikuti villa lainnya secara alfabetis natural (1, 2, 3, ...).
 */

export interface SortableVilla {
  name?: string | null;
  villa_name?: string | null;
  slug?: string | null;
  villa_slug?: string | null;
}

export function isElhafzVilla(villa: SortableVilla): boolean {
  const name = (villa.name || villa.villa_name || '').toLowerCase();
  const slug = (villa.slug || villa.villa_slug || '').toLowerCase();
  return name.includes('elhafz') || slug.includes('elhafz');
}

export function compareVillasElhafzFirst<T extends SortableVilla>(a: T, b: T): number {
  const aIsElhafz = isElhafzVilla(a);
  const bIsElhafz = isElhafzVilla(b);

  if (aIsElhafz !== bIsElhafz) {
    return aIsElhafz ? -1 : 1;
  }

  const nameA = (a.name || a.villa_name || a.slug || a.villa_slug || '').trim();
  const nameB = (b.name || b.villa_name || b.slug || b.villa_slug || '').trim();

  return nameA.localeCompare(nameB, 'id', { numeric: true, sensitivity: 'base' });
}

export function sortVillasElhafzFirst<T extends SortableVilla>(villas: T[]): T[] {
  return [...villas].sort(compareVillasElhafzFirst);
}
