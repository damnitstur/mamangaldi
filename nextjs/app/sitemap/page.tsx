'use client';

import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';

export default function SitemapPage() {
  const t = useTranslations('legal.sitemap');
  const locale = useLocale();

  const mainLinks = [
    { key: 'home', path: `/${locale}` },
    { key: 'villas', path: `/${locale}/villas` },
    { key: 'about', path: `/${locale}/about` },
    { key: 'contact', path: `/${locale}/contact` },
    { key: 'gallery', path: `/${locale}/gallery` },
    { key: 'calendar', path: `/${locale}/calendar` }
  ];

  const legalLinks = [
    { key: 'terms', path: `/${locale}/terms` },
    { key: 'privacy', path: `/${locale}/privacy` },
    { key: 'cookies', path: `/${locale}/cookies` }
  ];

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 max-w-4xl py-16">
      {/* Header */}
      <div className="mb-12 pb-8 border-b border-border">
        <h1 className="text-3xl font-bold tracking-tight mb-2">{t('title')}</h1>
        <p className="text-muted-foreground leading-relaxed">
          {t('description')}
        </p>
      </div>

      {/* Main Pages */}
      <div className="mb-10 pb-10 border-b border-border/60">
        <h2 className="text-lg font-semibold mb-4">
          {t('sections.main.title')}
        </h2>
        <ul className="space-y-2.5">
          {mainLinks.map((link) => (
            <li key={link.key}>
              <Link
                href={link.path}
                className="text-muted-foreground hover:text-primary transition-colors text-sm"
              >
                {t(`sections.main.links.${link.key}`)}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Legal Pages */}
      <div>
        <h2 className="text-lg font-semibold mb-4">
          {t('sections.legal.title')}
        </h2>
        <ul className="space-y-2.5">
          {legalLinks.map((link) => (
            <li key={link.key}>
              <Link
                href={link.path}
                className="text-muted-foreground hover:text-primary transition-colors text-sm"
              >
                {t(`sections.legal.links.${link.key}`)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
