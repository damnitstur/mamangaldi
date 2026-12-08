import { MetadataRoute } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = [
    '',
    'villas',
    'gallery',
    'calendar',
    'privacy',
    'terms',
    'cookies',
  ];

  const staticUrls: MetadataRoute.Sitemap = staticPages.map((page) => {
    const path = page ? `/${page}` : '';
    return {
      url: `${baseUrl}${path}`,
      lastModified: new Date(),
      changeFrequency: page === '' ? 'daily' : 'weekly',
      priority: page === '' ? 1.0 : page === 'villas' ? 0.9 : 0.7,
    };
  });

  let villaUrls: MetadataRoute.Sitemap = [];

  try {
    const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '');
    let villas: any[] = [];

    if (STORAGE_BASE) {
      const res = await fetch(`${STORAGE_BASE}/json/index.json`, {
        cache: 'force-cache',
        next: { tags: ['r2-json'] },
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        villas = await res.json();
      }
    }

    if (villas.length === 0) {
      const { getLocalVillas } = await import('@/lib/local-villas');
      villas = await getLocalVillas();
    }

    villaUrls = villas.map((villa: any) => ({
      url: `${baseUrl}/villa/${villa.slug}`,
      lastModified: new Date(villa.updated_at || villa.createdAt || new Date()),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));
  } catch (error) {
    console.error('Error fetching villas for sitemap:', error);
  }

  return [...staticUrls, ...villaUrls];
}
