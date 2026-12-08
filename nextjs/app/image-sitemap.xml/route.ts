// No prisma import needed

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000';

// Helper function to normalize image URL
function normalizeImageUrl(url: string): string | null {
    if (!url) return null;

    // Already a full URL with http/https
    if (url.startsWith('http://') || url.startsWith('https://')) {
        // If points to different domain (like admin.mamangaldi.com), try rewriting to public domain
        if (url.includes('admin.mamangaldi.com') || url.includes('project.itstur.tech')) {
            // Admin URLs should be rewritten to public domain
            return url.replace(/https?:\/\/(admin\.villaelhafz\.com|project\.itstur\.tech)/, baseUrl);
        }
        // Return as-is for other full URLs
        return url;
    }

    // Local path - serve from server
    if (url.startsWith('/villa-images/') || url.startsWith('villa-images/')) {
        const publicUrl = url.startsWith('/') ? url : `/${url}`;
        return `${baseUrl}${publicUrl}`;
    }

    // Other relative paths
    if (url.startsWith('/')) {
        return `${baseUrl}${url}`;
    }

    // Invalid or unknown format
    return null;
}

export async function GET() {
    try {
        // Fetch villa data from R2 CDN since DB tables are removed
        const STORAGE_BASE = (process.env.NEXT_PUBLIC_STORAGE_URL || '').replace(/\/$/, '');
        let villas: any[] = [];
        if (STORAGE_BASE) {
            try {
                const res = await fetch(`${STORAGE_BASE}/json/index.json`, {
                    cache: 'force-cache',
                    next: { tags: ['r2-json'] },
                    headers: { Accept: 'application/json' },
                });
                if (res.ok) villas = await res.json();
            } catch { /* ignore */ }
        }

        // Fallback to local JSON if R2 is offline
        if (villas.length === 0) {
            const { getLocalVillas } = await import('@/lib/local-villas');
            villas = await getLocalVillas();
        }

        // Build XML sitemap
        let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
        xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
        xml += '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n';

        // Add villa pages with their images
        const validGalleryImages: any[] = [];

        for (const villa of villas) {
            const villaUrl = `${baseUrl}/villa/${villa.slug}`;
            const validImages: Array<{ url: string; title: string; caption: string }> = [];

            // Add thumbnail if valid
            if (villa.thumbnail) {
                const thumbnailUrl = normalizeImageUrl(villa.thumbnail);
                if (thumbnailUrl) {
                    validImages.push({
                        url: thumbnailUrl,
                        title: `${villa.name} - Thumbnail`,
                        caption: `Villa ${villa.name} di Puncak - Mamang Aldi`,
                    });
                }
            }

            // In index.json, gallery images might be in villa.gallery or villa.media.gallery
            const villaGallery = villa.gallery || (villa.media?.gallery) || [];
            
            for (let i = 0; i < villaGallery.length; i++) {
                const image = villaGallery[i];
                // image could be string (url) or object with imageUrl
                const urlStr = typeof image === 'string' ? image : (image.imageUrl || image.url);
                if (!urlStr) continue;

                const imageUrl = normalizeImageUrl(urlStr);
                const altText = typeof image === 'string' ? `${villa.name} - Foto ${i + 1}` : (image.title || image.altText || `${villa.name} - Foto ${i + 1}`);
                const category = typeof image === 'string' ? 'Mamang Aldi' : (image.category || 'Mamang Aldi');

                if (imageUrl) {
                    const imgObj = {
                        url: imageUrl,
                        title: altText,
                        caption: `Villa ${villa.name} di Puncak - ${category}`,
                        category
                    };
                    validImages.push(imgObj);
                    
                    // Collect for the main gallery page
                    validGalleryImages.push({
                        url: imageUrl,
                        altText,
                        category
                    });
                }
            }

            // Only add URL entry if there are valid images
            if (validImages.length > 0) {
                xml += `  <url>\n`;
                xml += `    <loc>${villaUrl}</loc>\n`;
                const lastMod = villa.updated_at || villa.createdAt || new Date().toISOString();
                xml += `    <lastmod>${new Date(lastMod).toISOString()}</lastmod>\n`;

                for (const img of validImages) {
                    xml += `    <image:image>\n`;
                    xml += `      <image:loc>${escapeXml(img.url)}</image:loc>\n`;
                    xml += `      <image:title>${escapeXml(img.title)}</image:title>\n`;
                    xml += `      <image:caption>${escapeXml(img.caption)}</image:caption>\n`;
                    xml += `    </image:image>\n`;
                }

                xml += `  </url>\n`;
            }
        }

        // Add main gallery page with top gallery images
        if (validGalleryImages.length > 0) {
            // Limit to 500 images
            const limitedGallery = validGalleryImages.slice(0, 500);
            
            xml += `  <url>\n`;
            xml += `    <loc>${baseUrl}/id/gallery</loc>\n`;
            xml += `    <lastmod>${new Date().toISOString()}</lastmod>\n`;

            for (const image of limitedGallery) {
                xml += `    <image:image>\n`;
                xml += `      <image:loc>${escapeXml(image.url!)}</image:loc>\n`;
                xml += `      <image:title>${escapeXml(image.altText || 'Galeri Mamang Aldi')}</image:title>\n`;
                xml += `      <image:caption>${escapeXml(image.category || 'Villa di Puncak')} - Mamang Aldi</image:caption>\n`;
                xml += `    </image:image>\n`;
            }

            xml += `  </url>\n`;
        }

        xml += '</urlset>';

        return new Response(xml, {
            headers: {
                'Content-Type': 'application/xml',
                'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
            },
        });
    } catch (error) {
        console.error('Error generating image sitemap:', error);
        return new Response('Error generating image sitemap', { status: 500 });
    }
}

// Helper function to escape XML special characters
function escapeXml(unsafe: string): string {
    return unsafe
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}
