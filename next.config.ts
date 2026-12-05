import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { SKJERM_LINKS } from './src/lib/skjerm';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://lh3.googleusercontent.com https://images.unsplash.com",
      "frame-src https://www.facebook.com https://web.facebook.com https://www.google.com",
      "connect-src 'self'",
    ].join('; '),
  },
];

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ['framer-motion', 'lucide-react'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [60, 75, 90],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  // the old addresses lead to the new pages
  async redirects() {
    return [
      { source: '/donate', destination: '/stott-oss', permanent: true },
      { source: '/contact', destination: '/kontakt', permanent: true },
      { source: '/new-mosque', destination: '/stott-oss', permanent: true },
      { source: '/become-member', destination: '/blimedlem', permanent: true },
      { source: '/heritage', destination: '/om-oss', permanent: true },
      // the board's review links from when the new design lived at /test
      { source: '/test', destination: '/', permanent: true },
      { source: '/test/kontakt-oss', destination: '/kontakt', permanent: true },
      { source: '/test/:page(arrangementer|stott-oss|blimedlem|om-oss)', destination: '/:page', permanent: true },
      // the touch screen's QR codes; temporary, so phones never keep an old link
      ...SKJERM_LINKS.map((link) => ({
        source: `/skjerm/${link.slug}`,
        destination: link.target,
        permanent: false,
      })),
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
  // the pages in src/site are read from disk by their route handlers (src/lib/site/render.ts)
  outputFileTracingIncludes: {
    '/': ['./src/site/*.html'],
    '/arrangementer': ['./src/site/*.html'],
    '/stott-oss': ['./src/site/*.html'],
    '/kontakt': ['./src/site/*.html'],
    '/blimedlem': ['./src/site/*.html'],
    '/om-oss': ['./src/site/*.html'],
  },
};

export default withNextIntl(nextConfig);
