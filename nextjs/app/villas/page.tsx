import { Villa } from '@/app/types/villa';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import VillasClient from './VillasClient';
import { fetchVillasFromR2 } from '@/app/lib/r2';
import { sortVillasElhafzFirst } from '@/app/lib/villa-sort';

// Static in production, fresh in dev via fetch-level no-store
export const revalidate = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('villasPage');
  return {
    title: t('title'),
    description: t('subtitle'),
    openGraph: {
      title: t('title'),
      description: t('subtitle'),
    },
  };
}

export default async function VillasPage() {

  let allVillas: Villa[] = [];
  try {
    allVillas = await fetchVillasFromR2();
    // Hanya tampilkan villa yang aktif, urutkan Elhafz terlebih dulu
    allVillas = sortVillasElhafzFirst(allVillas.filter((v) => v.isActive !== false));
  } catch {
    // fallback to empty — client will show empty state
  }

  return <VillasClient initialVillas={allVillas} />;
}
