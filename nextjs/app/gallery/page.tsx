import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import GalleryClient from './GalleryClient';
import { fetchGalleryFromR2 } from '@/app/lib/r2';

// Static in production, fresh in dev via fetch-level no-store
export const revalidate = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('gallery');
  return {
    title: t('title'),
    description: t('description'),
  };
}

export default async function GalleryPage() {
  const allImages = await fetchGalleryFromR2();

  return <GalleryClient initialImages={allImages} />;
}
