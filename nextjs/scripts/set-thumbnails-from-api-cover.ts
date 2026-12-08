import { prisma } from '../lib/prisma';

const API_BASE = process.env.NEXT_PUBLIC_PUBLIC_API_BASE_URL || 'https://project.itstur.tech/api';
const API_KEY = process.env.NEXT_PUBLIC_PUBLIC_API_KEY || 'pqoewqhequqhuejkas';

async function setThumbnailsFromApiCover() {
    console.log('🔄 Menyesuaikan thumbnail berdasarkan flag "is_cover" dari API Laravel...\n');
    
    try {
        const villas = await prisma.villas.findMany({
            where: { isActive: true },
            select: { id: true, id: true, slug: true }
        });
        
        let updatedCount = 0;
        let notFoundCount = 0;
        
        for (const villa of villas) {
            try {
                // Fetch from API
                const url = `${API_BASE}/villas/${villa.id}/galleries?per_page=100`;
                const response = await fetch(url, {
                    headers: {
                        'X-Public-Api-Key': API_KEY,
                        'Accept': 'application/json'
                    }
                });
                
                if (!response.ok) {
                    console.log(`❌ ${villa.slug}: Gagal fetch ke API`);
                    continue;
                }
                
                const data = await response.json();
                const items = data.data || data || [];
                
                // Cari item di JSON yang memiliki is_cover = true
                const coverItem = items.find((i: any) => i.is_cover === true || i.isCover === true);
                
                if (!coverItem) {
                    console.log(`⚠️  ${villa.slug}: Tidak ada is_cover=true di API`);
                    continue;
                }
                
                const coverUrl = coverItem.image_url || coverItem.url || coverItem.image || coverItem.thumbnail;
                
                if (!coverUrl) {
                    console.log(`⚠️  ${villa.slug}: Cover item tidak punya URL`);
                    continue;
                }
                
                // Cari gambar terkait di database lokal kita
                const localImage = await prisma.gallery_images.findFirst({
                    where: {
                        villaId: villa.id,
                        originalUrl: coverUrl
                    }
                });
                
                if (!localImage) {
                    // Coba fallback dengan mencari nama file-nya saja
                    const filename = coverUrl.split('/').pop() || '';
                    const fallbackImage = await prisma.gallery_images.findFirst({
                        where: {
                            villaId: villa.id,
                            originalUrl: { contains: filename }
                        }
                    });
                    
                    if (fallbackImage) {
                        await prisma.villas.update({
                            where: { id: villa.id },
                            data: { thumbnail: fallbackImage.imageUrl }
                        });
                        console.log(`✅ ${villa.slug}: Updated -> ${fallbackImage.imageUrl} (via nama file)`);
                        updatedCount++;
                    } else {
                        console.log(`❌ ${villa.slug}: Gambar lokal tidak ditemukan untuk URL ${coverUrl}`);
                        notFoundCount++;
                    }
                } else {
                    await prisma.villas.update({
                        where: { id: villa.id },
                        data: { thumbnail: localImage.imageUrl }
                    });
                    console.log(`✅ ${villa.slug}: Updated -> ${localImage.imageUrl}`);
                    updatedCount++;
                }
            } catch (err) {
                console.error(`❌ ${villa.slug}: Error -`, err);
            }
        }
        
        console.log(`\n🎉 Selesai! Berhasil update: ${updatedCount}, Tidak Ditemukan: ${notFoundCount}`);
    } catch (err) {
        console.error('Fatal error:', err);
    } finally {
        await prisma.$disconnect();
    }
}

setThumbnailsFromApiCover();
