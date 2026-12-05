import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://www.centerrahma.no';
  const pages = ['', '/kontakt', '/stott-oss', '/blimedlem', '/arrangementer', '/om-oss', '/rahma-skole', '/ung-rahma'];

  return pages.map((page) => ({
    url: `${baseUrl}${page}`,
    lastModified: new Date(),
    changeFrequency: (page === '' ? 'daily' : 'weekly') as
      | 'daily'
      | 'weekly',
    priority: page === '' ? 1 : 0.8,
  }));
}
