import type { Metadata } from 'next';
import { DM_Sans, Inter, Noto_Serif, Lora } from 'next/font/google';
import './globals.css';
import './styles/algolia.css';
import { cn } from '@/lib/utils';
import { ThemeProvider } from '@/components/theme-provider';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import StructuredData from '@/components/StructuredData';
import { TooltipProvider } from '@/components/ui/tooltip';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import LayoutWrapper from '@/app/components/LayoutWrapper';
import { Toaster } from 'sonner';
import { CurrencyProvider } from '@/app/context/CurrencyContext';
import { WishlistProvider } from '@/app/context/WishlistContext';

const loraHeading = Lora({subsets:['latin'],variable:'--font-heading'});
const notoSerif = Noto_Serif({ subsets: ['latin'], variable: '--font-serif' });
const inter = Inter({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'Mamang Aldi | Sewa Villa Nyaman di Puncak Bogor',
    template: '%s | Mamang Aldi',
  },
  description: 'Sewa villa eksklusif di Puncak Bogor dengan fasilitas kolam renang pribadi, billiard, karaoke, pemandangan pegunungan asri, dekat Taman Safari & Curug Cilember. Harga mulai Rp 850rb-an.',
  keywords: 'villa puncak, villa elhafz, sewa villa puncak, villa taman safari, villa kolam renang puncak, sewa villa murah puncak, villa keluarga puncak, villa gathering puncak',
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: process.env.NEXT_PUBLIC_SITE_URL || '/',
    siteName: 'Mamang Aldi',
    title: 'Mamang Aldi - Sewa Villa Nyaman di Puncak Bogor',
    description: 'Koleksi 6 villa eksklusif di Puncak dengan private pool, billiard, dan panorama pegunungan untuk liburan keluarga dan gathering.',
    images: [
      {
        url: '/images/villas/elhafz-1/thumbnail.jpg',
        width: 1200,
        height: 630,
        alt: 'Mamang Aldi Puncak Bogor',
        type: 'image/jpeg',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mamang Aldi - Sewa Villa Nyaman di Puncak Bogor',
    description: 'Koleksi 6 villa eksklusif di Puncak dengan private pool, billiard, karaoke, dan panorama pegunungan.',
    images: ['/images/villas/elhafz-1/thumbnail.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const messages = await getMessages();

  return (
    <html lang="id" data-theme="light" suppressHydrationWarning className={cn(notoSerif.variable, 'font-sans', "font-sans", inter.variable, loraHeading.variable)}>
      <body className={cn(inter.variable)} suppressHydrationWarning>
        <GoogleAnalytics />
        <StructuredData />
        <ThemeProvider>
          <TooltipProvider>
            <NextIntlClientProvider locale="id" messages={messages}>
              <CurrencyProvider>
                <WishlistProvider>
                  <LayoutWrapper>
                    {children}
                  </LayoutWrapper>
                  <Toaster position="top-center" richColors />
                </WishlistProvider>
              </CurrencyProvider>
            </NextIntlClientProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
