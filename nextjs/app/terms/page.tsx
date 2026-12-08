'use client';

import { useTranslations, useLocale } from 'next-intl';

export default function TermsPage() {
  const t = useTranslations('legal.terms');
  const locale = useLocale();

  const sections = [
    'acceptance',
    'use',
    'bookings',
    'cancellation',
    'liability',
    'changes'
  ];

  const dateLocale = locale === 'id' ? 'id-ID' : locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US';

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 max-w-4xl py-16">
      {/* Header */}
      <div className="mb-12 pb-8 border-b border-border">
        <h1 className="text-3xl font-bold tracking-tight mb-2">{t('title')}</h1>
        <p className="text-muted-foreground text-sm">
          {t('lastUpdated')}: {new Date().toLocaleDateString(dateLocale, {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
        </p>
      </div>

      {/* Introduction */}
      <p className="text-muted-foreground leading-relaxed mb-10">
        {t('intro')}
      </p>

      {/* Sections */}
      <div className="space-y-10">
        {sections.map((section, i) => (
          <div key={section} className={i < sections.length - 1 ? 'pb-10 border-b border-border/60' : ''}>
            <h2 className="text-lg font-semibold mb-3">
              {t(`sections.${section}.title`)}
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              {t(`sections.${section}.content`)}
            </p>
          </div>
        ))}
      </div>

      {/* Footer Note */}
      <p className="mt-12 pt-8 border-t border-border text-sm text-muted-foreground">
        {t('footerNote')}
      </p>
    </div>
  );
}
