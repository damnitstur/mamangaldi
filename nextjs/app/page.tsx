import { fetchVillasFromR2, fetchCalendarFromR2 } from '@/app/lib/r2';
import { sortVillasElhafzFirst } from '@/app/lib/villa-sort';
import { fetchAvailableAdminsFromR2, getFallbackAdmins } from '@/app/lib/booking-admins';
import { Villa } from '@/app/types/villa';
import HomePage from '@/app/components/home/HomePage';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import FAQStructuredDataServer from '@/app/components/seo/FAQStructuredDataServer';
import OrganizationSchema from '@/app/components/seo/OrganizationSchema';

// Pure On-Demand ISR via r2-json (hanya revalidate saat admin menjalankan sync)
export const revalidate = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('homepage');

  const heroTitle = t('hero.tagline') || t('hero.brandName');
  const heroDescription = t('hero.description');
  const cleanDescription = heroDescription?.replace(/\s*-\s*/g, ' ').trim();
  const metaDescription = `${cleanDescription} Temukan villa impian Anda dengan fasilitas lengkap dan harga terjangkau`;

  const lang = 'id-ID';

  return {
    title: heroTitle,
    description: metaDescription,
    keywords:
      'villa rental, FAQ, frequently asked questions, villa booking, villa puncak, villa cipanas, villa puncak bogor, villa 1 jt, villa satu juta, villa keluarga, holiday accommodation',
    openGraph: {
      title: heroTitle,
      description: metaDescription,
      type: 'website',
      locale: lang,
      url: `${process.env.NEXT_PUBLIC_SITE_URL || ''}/`,
      siteName: 'Mamang Aldi',
      images: [
        {
          url: '/images/villas/elhafz-1/thumbnail.jpg',
          width: 1200,
          height: 630,
          alt: heroTitle || 'Mamang Aldi',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: heroTitle,
      description: metaDescription,
      images: ['/images/villas/elhafz-1/thumbnail.jpg'],
    },
    alternates: {
      canonical: '/',
    },
  };
}

export default async function Home() {
  const t = await getTranslations('homepage');

  // Build content entirely from translations (no Prisma/DB call)
  const contentData = {
    hero: t.raw('hero'),
    villaSection: t.raw('villaSection'),
    availabilitySection: t.raw('availabilitySection'),
    discountSection: t.raw('discountSection'),
    features: t.raw('features'),
    faq: t.raw('faq'),
    aboutUs: t.raw('aboutUs'),
  };

  let initialVillas: Villa[] = [];
  let initialAdmins: any[] = [];
  try {
    const [villasData, calendarData, adminsData] = await Promise.all([
      fetchVillasFromR2().catch(() => []),
      fetchCalendarFromR2().catch(() => []),
      fetchAvailableAdminsFromR2().catch(() => getFallbackAdmins()),
    ]);
    const rawVillas = (villasData || []).filter((v: any) => v.isActive !== false);
    initialAdmins = adminsData;

    // Create calendar map for fast bookedDates lookup
    const calMap = new Map<string, string[]>();
    (calendarData || []).forEach((cal: any) => {
      const booked = cal.booked_dates || (cal.dates || []).filter((d: any) => d.is_booked).map((d: any) => d.date) || [];
      if (cal.id) calMap.set(String(cal.id), booked);
      if (cal.slug) calMap.set(String(cal.slug), booked);
      if (cal.villa_slug) calMap.set(String(cal.villa_slug), booked);
    });

    initialVillas = sortVillasElhafzFirst(
      rawVillas.map((villa) => ({
        ...villa,
        bookedDates: calMap.get(String(villa.id)) || calMap.get(String(villa.slug)) || villa.bookedDates || [],
      }))
    );
  } catch {
    // silently fallback
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const currentUrl = `${baseUrl}/#faq-section`;

  const faqItems = (contentData.faq as any)?.items ?? [];
  const socialMedia = (contentData.aboutUs as any)?.contact?.socialMedia ?? [];
  const contactOffice = (contentData.aboutUs as any)?.contact?.office;

  return (
    <>
      <OrganizationSchema contactData={contactOffice} socialMedia={socialMedia} />
      {faqItems.length >= 2 && (
        <FAQStructuredDataServer
          faqItems={faqItems}
          headline={(contentData.faq as any)?.headline}
          url={currentUrl}
        />
      )}
      <HomePage initialVillas={initialVillas} initialAdmins={initialAdmins} contentData={contentData} />
    </>
  );
}
