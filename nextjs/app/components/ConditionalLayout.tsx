'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import Header from './Header';
import Footer from './Footer';
import ApiStatus from './ApiStatus';
// import AnnouncementBanner from './AnnouncementBanner';

interface ConditionalLayoutProps {
  children: React.ReactNode;
}

export default function ConditionalLayout({ children }: ConditionalLayoutProps) {
  const pathname = usePathname();
  const isAdminPage = pathname?.startsWith('/admin');
  const isAuthPage = pathname?.startsWith('/auth');
  const isBookingPage = pathname?.endsWith('/booking');
  // Match /locale/calendar/slug but NOT /locale/calendar (without slug)
  const isSingleVillaCalendarPage = /\/calendar\/[^/]+$/.test(pathname || '');
  const t = useTranslations('announcement');

  if (isAdminPage || isAuthPage || isSingleVillaCalendarPage || isBookingPage) {
    // Admin, auth, single villa calendar, and dedicated booking page - no header/footer
    return <>{children}</>;
  }

  const isHomePage = pathname === '/' || pathname === '';

  // Regular pages and /calendar grid page - with header/footer
  return (
    <div className="flex flex-col min-h-screen">
      {/* <AnnouncementBanner 
        message={t('maintenanceMessage')}
        dismissible={true}
      /> */}
      {!isHomePage && <Header />}
      <main className="flex-1">
        {children}
      </main>
      <Footer />
      {/* <ApiStatus /> */}
    </div>
  );
}