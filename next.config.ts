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
      {
        // /test is a static front-page proposal for the board to look at; keep it out of search engines
        source: '/test/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/test',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
  // serve public/test/index.html at /test, and the events, giving, contact and membership pages under it
  async rewrites() {
    return [
      { source: '/test', destination: '/test/index.html' },
      { source: '/test/arrangementer', destination: '/test/arrangementer/index.html' },
      { source: '/test/stott-oss', destination: '/test/stott-oss/index.html' },
      { source: '/test/kontakt-oss', destination: '/test/kontakt-oss/index.html' },
      { source: '/test/blimedlem', destination: '/test/blimedlem/index.html' },
      // impeccable proposals: an improved version of each /test page, for the board to compare
      { source: '/test/forslag', destination: '/test/forslag/index.html' },
      { source: '/test/forslag/arrangementer', destination: '/test/forslag/arrangementer/index.html' },
      { source: '/test/forslag/stott-oss', destination: '/test/forslag/stott-oss/index.html' },
      { source: '/test/forslag/kontakt-oss', destination: '/test/forslag/kontakt-oss/index.html' },
      { source: '/test/forslag/blimedlem', destination: '/test/forslag/blimedlem/index.html' },
    ];
  },
};

export default withNextIntl(nextConfig);
