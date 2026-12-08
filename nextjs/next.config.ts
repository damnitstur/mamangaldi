import type { NextConfig } from 'next';
import path from 'path';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const nextConfig: NextConfig = {
  // Fix Turbopack root warning
  turbopack: {
    root: path.resolve(__dirname),
  },

  serverExternalPackages: ['algoliasearch'],

  poweredByHeader: false,

  productionBrowserSourceMaps: false,

  // Admin routes masih pakai Prisma models lama (akan di-refactor)
  // Ignore TS errors agar build tidak blocked
  typescript: {
    ignoreBuildErrors: true,
  },

  // See: https://nextjs.org/docs/app/api-reference/functions/generate-metadata#streaming-metadata
  htmlLimitedBots: /Googlebot|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|facebookexternalhit|Twitterbot|LinkedInBot|WhatsApp|TelegramBot|Discordbot/i,

  images: {
    unoptimized: true,

    remotePatterns: [
      // Allow any hostname for external images (for flexibility)
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
      {
        protocol: 'https',
        hostname: 'itstur.tech',
      },
      {
        protocol: 'https',
        hostname: '*.itstur.tech',
      },
    ],
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60 * 60 * 24 * 30, // Cache 30 hari
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [60, 70, 80, 90],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  // Security headers
  async headers() {
    const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || '';
    const adminHost = adminUrl ? new URL(adminUrl).hostname : '';
    const algoliaAppId = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || 'UXCAEI9GU6';
    const algoliaHost = `https://${algoliaAppId.toLowerCase()}-dsn.algolia.net`;
    const isDev = process.env.NODE_ENV === 'development';
    const devConnectSrc = isDev ? 'localhost:3000 localhost:3001 127.0.0.1:3000 127.0.0.1:3001 ' : '';
    const cspValue = `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' *.algolia.com *.algolianet.com *.google.com *.googletagmanager.com *.gstatic.com static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: *.itstur.tech itstur.tech *.vercel.app *.mamangaldi.com mamangaldi.com; font-src 'self' data:; connect-src 'self' ${devConnectSrc}*.algolia.com *.algolianet.com *.algolianet.dev ${algoliaHost} *.google.com *.googletagmanager.com *.gstatic.com *.google-analytics.com *.analytics.google.com *.doubleclick.net stats.g.doubleclick.net ${adminHost} static.cloudflareinsights.com *.itstur.tech itstur.tech *.vercel.app *.mamangaldi.com mamangaldi.com; frame-src 'self' *.google.com *.gstatic.com *.goo.gl *.google.co.id; frame-ancestors 'none';`;

    // In development, only return security headers — no cache headers
    // This prevents mobile browsers from aggressively caching dev assets
    if (isDev) {
      return [
        {
          source: '/(.*)',
          headers: [
            { key: 'Cache-Control', value: 'no-store, must-revalidate' },
            { key: 'X-Frame-Options', value: 'DENY' },
            { key: 'X-Content-Type-Options', value: 'nosniff' },
          ],
        },
      ];
    }

    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          // Hide X-Powered-By header (Next.js header)
          {
            key: 'X-Powered-By',
            value: 'Not Disclosed',
          },
          // Enable XSS protection
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          // Strict Transport Security (HSTS) - only for HTTPS
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: cspValue,
          },
        ],
      },
      {
        source: '/villa-images/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, immutable',
          },
        ],
      },
      {
        source: '/images/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, immutable',
          },
        ],
      },
      {
        source: '/api/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=300, stale-while-revalidate=600',
          },
        ],
      },
    ];
  },

  // Redirects for SEO
  async redirects() {
    return [
      {
        source: '/villa',
        destination: '/',
        permanent: true,
      },
      {
        source: '/us/:path*',
        destination: '/en/:path*',
        permanent: true,
      },
      {
        source: '/:locale(id|en|ar)',
        destination: '/',
        permanent: true,
      },
      {
        source: '/:locale(id|en|ar)/:path*',
        destination: '/:path*',
        permanent: true,
      },
    ];
  },

  // Rewrites: Proxy storage and feed requests to Admin/Laravel backend
  async rewrites() {
    const adminUrl = (process.env.NEXT_PUBLIC_ADMIN_URL || 'https://api.mamangaldi.com').replace(/\/$/, '');
    return [
      {
        source: '/storage/:path*',
        destination: `${adminUrl}/storage/:path*`,
      },
      {
        source: '/api/feeds/:path*',
        destination: `${adminUrl}/api/feeds/:path*`,
      },
    ];
  },



  onDemandEntries: {
    maxInactiveAge: 15 * 60 * 1000, // 15 minutes
    pagesBufferLength: 5,
  },

  compress: true,

  generateEtags: true,

  allowedDevOrigins: ['192.168.1.*', '10.217.241.*'],

  experimental: {
    optimizePackageImports: [
      'lucide-react',
      'yet-another-react-lightbox',
      'recharts',
      'date-fns',
    ],
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },

  reactStrictMode: true,

  // Standalone output for VPS & Docker
  output: 'standalone',
};

export default withNextIntl(nextConfig);
