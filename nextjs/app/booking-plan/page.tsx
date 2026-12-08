import { getTranslations, getMessages } from 'next-intl/server';
import { NextIntlClientProvider } from 'next-intl';
import type { Metadata } from 'next';
import { fetchVillas } from '@/app/lib/api';
import { Villa } from '@/app/types/villa';
import BookingPlanPage from '@/app/components/booking/BookingPlanPage';

// Static in production, fresh in dev via fetch-level no-store
export const revalidate = false;

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('bookingPlan');
  return {
    title: t('title'),
    description: t('description'),
    openGraph: {
      title: t('title'),
      description: t('description'),
    },
  };
}

export default async function BookingPlanPageLayout() {
  const messages = await getMessages();

  let villas: Villa[] = [];
  try {
    const response = await fetchVillas({ per_page: 200 });
    villas = response.data ?? [];
  } catch {
    // silently fallback
  }

  return (
    <NextIntlClientProvider locale="id" messages={messages}>
      <BookingPlanPage villas={villas} />
    </NextIntlClientProvider>
  );
}
