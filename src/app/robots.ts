import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = 'https://www.centerrahma.no';

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/styret', '/api/styret'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
