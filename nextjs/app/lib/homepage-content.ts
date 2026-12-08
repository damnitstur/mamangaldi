import { getTranslations } from 'next-intl/server';
import type { HomepageContent } from '@/app/types/homepage';

// Server-side helpers that return translation-based content for the given locale.
// These intentionally do not import any static JSON; callers should prefer DB-backed
// content and use translations as fallback.

export async function getHomepageContent(locale: string = 'id'): Promise<HomepageContent> {
  const t = await getTranslations({ locale, namespace: 'homepage' });
  return {
    hero: t.raw('hero') as unknown as HomepageContent['hero'],
    villaSection: t.raw('villaSection') as unknown as HomepageContent['villaSection'],
    availabilitySection: t.raw(
      'availabilitySection'
    ) as unknown as HomepageContent['availabilitySection'],
    discountSection: t.raw('discountSection') as unknown as HomepageContent['discountSection'],
    features: t.raw('features') as unknown as HomepageContent['features'],
    faq: t.raw('faq') as unknown as HomepageContent['faq'],
    aboutUs: t.raw('aboutUs') as unknown as HomepageContent['aboutUs'],
  };
}

export async function getHeroContent(locale: string = 'id') {
  const t = await getTranslations({ locale, namespace: 'homepage' });
  return t.raw('hero');
}

export async function getVillaSectionContent(locale: string = 'id') {
  const t = await getTranslations({ locale, namespace: 'homepage' });
  return t.raw('villaSection');
}

export async function getAvailabilitySectionContent(locale: string = 'id') {
  const t = await getTranslations({ locale, namespace: 'homepage' });
  return t.raw('availabilitySection');
}

export async function getDiscountSectionContent(locale: string = 'id') {
  const t = await getTranslations({ locale, namespace: 'homepage' });
  return t.raw('discountSection');
}

export async function getFeaturesContent(locale: string = 'id') {
  const t = await getTranslations({ locale, namespace: 'homepage' });
  return t.raw('features');
}

export async function getFAQContent(locale: string = 'id') {
  const t = await getTranslations({ locale, namespace: 'homepage' });
  return t.raw('faq');
}

export async function getAboutUsContent(locale: string = 'id') {
  const t = await getTranslations({ locale, namespace: 'homepage' });
  return t.raw('aboutUs');
}
