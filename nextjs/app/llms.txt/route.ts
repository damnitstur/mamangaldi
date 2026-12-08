import { NextResponse } from 'next/server';
import { fetchVillasFromR2 } from '@/app/lib/r2';
import { Villa } from '@/app/types/villa';

export const dynamic = 'force-dynamic';
export const revalidate = false; // Pure on-demand via r2-json

export async function GET() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://projecthjiip.vercel.app').replace(/\/$/, '');

  let villas: Villa[] = [];
  try {
    villas = await fetchVillasFromR2();
  } catch (err) {
    console.error('Error loading villas for llms.txt:', err);
  }

  const activeVillas = (villas || []).filter((v: Villa) => (v as any).isActive !== false);
  const featuredVillas = activeVillas.filter((v: Villa) => (v as any).isFeatured);

  const formatPrice = (price: number | undefined | null) => {
    if (!price || price <= 0) return 'Hubungi Admin';
    return `Rp ${Number(price).toLocaleString('id-ID')} / malam`;
  };

  const lines = [
    `# Mamang Aldi - Katalog Sewa Villa Puncak`,
    ``,
    `> Mamang Aldi (${siteUrl}) adalah platform direktori dan pemesanan sewa villa di kawasan Puncak, Cisarua, Megamendung, Cipanas, dan Bogor, Jawa Barat. Mamang Aldi menyediakan pilihan villa berkapasitas 10 hingga 50+ orang dengan fasilitas private pool, karaoke, meja biliard, WiFi, alat BBQ, dan pemandangan alam pegunungan untuk liburan keluarga, family gathering, reuni, dan corporate outing.`,
    ``,
    `## Informasi Penting & Kebijakan`,
    `- Website Resmi: ${siteUrl}`,
    `- Lokasi Layanan: Kawasan Puncak (Cisarua, Megamendung, Tugu, Cipanas), Bogor, Jawa Barat, Indonesia`,
    `- Jam Standar Check-in: 14:00 WIB | Check-out: 12:00 WIB`,
    `- WhatsApp Reservasi: https://wa.me/6285924104493`,
    `- Lokasi Google Maps: https://maps.app.goo.gl/MTHwEDHoXa95G8J56`,
    ``,
  ];

  if (featuredVillas.length > 0) {
    lines.push(`## Rekomendasi Villa Unggulan (Hero & Popular)`);
    featuredVillas.forEach((v: Villa) => {
      const guests = v.capacity || 0;
      const bedrooms = v.bedrooms || 0;
      const bathrooms = v.bathrooms || 0;
      const priceWeekday = formatPrice(v.pricing?.weekday || v.summaryPrice);
      const pool = v.amenities?.private_pool ? 'Private Pool' : 'No Pool';
      const area = v.location?.area || 'Puncak';

      const specs = [
        `Kapasitas s/d ${guests} Orang`,
        `${bedrooms} Kamar Tidur`,
        `${bathrooms} Kamar Mandi`,
        pool,
        area,
      ].filter(Boolean).join(' • ');

      lines.push(`- [${v.name}](${siteUrl}/villa/${v.slug}): ${specs}. Harga mulai ${priceWeekday}.`);
    });
    lines.push(``);
  }

  lines.push(`## Direktori Katalog Seluruh Villa Puncak`);
  activeVillas.forEach((v: Villa) => {
    const guests = v.capacity || 0;
    const bedrooms = v.bedrooms || 0;
    const bathrooms = v.bathrooms || 0;
    const priceWeekday = formatPrice(v.pricing?.weekday || v.summaryPrice);
    const pool = v.amenities?.private_pool ? 'Private Pool' : 'No Pool';
    const area = v.location?.area || 'Puncak';

    const specs = [
      `Kapasitas s/d ${guests} Orang`,
      `${bedrooms} KT`,
      `${bathrooms} KM`,
      pool,
      area,
    ].filter(Boolean).join(' • ');

    lines.push(`- [${v.name}](${siteUrl}/villa/${v.slug}): ${specs} (${priceWeekday})`);
  });
  lines.push(``);

  lines.push(`## Dokumentasi & API Context untuk AI Agent & Pengembang`);
  lines.push(`- AI Deep Context Feed: ${siteUrl}/api/feeds/ai-context`);
  lines.push(`- Google Merchant / Meta Catalog XML: ${siteUrl}/api/feeds/google-merchant.xml`);
  lines.push(`- Meta Commerce CSV: ${siteUrl}/api/feeds/meta-catalog.csv`);
  lines.push(`- Sitemap XML: ${siteUrl}/sitemap.xml`);

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=3600',
    },
  });
}
