/**
 * Serves the hand-written pages in src/site (the design the board approved at /test)
 * with live data: prayer times from iBønn, events from SharePoint, and SEO head tags.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fetchPrayerTimes } from '../ibonn.ts';
import { fetchPublicEvents, type PublicEvent } from '../arrangementer.ts';
import type { PrayerSchedule } from '@/types/prayer';
import { esc, replaceOnce, scriptJson, stripComments } from './html.ts';
import { withJummah, withPrayerPanel } from './prayer.ts';
import { withEventRow, withEventsLd, withFrontBoard } from './events.ts';

export type SitePage = 'forside' | 'arrangementer' | 'stott-oss' | 'kontakt' | 'blimedlem' | 'om-oss';

const SITE = 'https://www.centerrahma.no';
const OG_IMAGE = '/og-forside.png';

export const PAGES: Record<SitePage, { path: string; title: string; description: string }> = {
  forside: {
    path: '',
    title: 'Center Rahma – moské og læringssenter i Oslo',
    description:
      'Center Rahma (Masjid Rahma) er moskeen i Tvetenveien 152A i Oslo. Se dagens bønnetider, fredagsbønnen, arrangementer og Rahma skole.',
  },
  arrangementer: {
    path: '/arrangementer',
    title: 'Arrangementer i moskeen på Tveita · Center Rahma, Oslo',
    description: 'Kommende arrangementer i Center Rahma i Tvetenveien 152A i Oslo: dato, klokkeslett og sted.',
  },
  'stott-oss': {
    path: '/stott-oss',
    title: 'Støtt moskeen med Vipps · Center Rahma, Oslo',
    description: 'Støtt Center Rahma: fast månedlig beløp med Vipps 43392, doner med Vipps 77811, eller få kontonummeret på e-post.',
  },
  kontakt: {
    path: '/kontakt',
    title: 'Kontakt oss og finn fram · Center Rahma, moské i Oslo',
    description: 'Kontakt Center Rahma i Tvetenveien 152A, Oslo: skriv et kort til moskeen, finn fram, eller følg oss på Facebook.',
  },
  blimedlem: {
    path: '/blimedlem',
    title: 'Bli medlem i moskeen · Center Rahma, Oslo',
    description: 'Bli medlem i Center Rahma. Som medlem støtter du arbeidet vårt og bidrar til vårt religiøse tilbud, aktiviteter og fellesskap.',
  },
  'om-oss': {
    path: '/om-oss',
    title: 'Om oss · Center Rahma, moské i Oslo siden 1992',
    description: 'Historien om Center Rahma (Masjid Rahma): fra et leid lokale på Grønland i 1992 til egen moské på Tveita i Oslo.',
  },
};

/** The mosque itself. Position from Kartverket, organisation number and founding date from Brønnøysundregistrene. */
const MOSQUE_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['Mosque', 'Organization'],
      '@id': `${SITE}/#moske`,
      name: 'Center Rahma',
      alternateName: ['Masjid Rahma', 'Masjid Rahma Oslo'],
      description: PAGES.forside.description,
      url: SITE,
      email: 'post@centerrahma.no',
      logo: `${SITE}/img/rahma-logo.png`,
      image: `${SITE}/img/hall.jpg`,
      foundingDate: '1992-05-24',
      identifier: { '@type': 'PropertyValue', propertyID: 'Organisasjonsnummer', value: '974444216' },
      address: { '@type': 'PostalAddress', streetAddress: 'Tvetenveien 152A', addressLocality: 'Oslo', postalCode: '0671', addressCountry: 'NO' },
      geo: { '@type': 'GeoCoordinates', latitude: 59.91622, longitude: 10.84652 },
      hasMap: 'https://www.google.com/maps/dir/?api=1&destination=Tvetenveien+152A,+0671+Oslo',
      sameAs: ['https://www.facebook.com/masjidrahma', 'https://www.instagram.com/masjidrahma_/'],
    },
    { '@type': 'WebSite', '@id': `${SITE}/#nettsted`, name: 'Center Rahma', alternateName: 'Masjid Rahma', url: SITE, inLanguage: 'nb', publisher: { '@id': `${SITE}/#moske` } },
  ],
};

const templates = new Map<SitePage, Promise<string>>();

/** The template as committed; cached per server instance. */
export function loadTemplate(page: SitePage): Promise<string> {
  let t = templates.get(page);
  if (!t) {
    t = readFile(path.join(process.cwd(), 'src', 'site', `${page}.html`), 'utf8');
    t.catch(() => templates.delete(page));
    templates.set(page, t);
  }
  return t;
}

/** Title, description, canonical, share tags and the icon; the front page also gets the mosque's JSON-LD. */
export function withHead(html: string, page: SitePage): string {
  const { path: p, title, description } = PAGES[page];
  const url = `${SITE}${p}`;
  const tags = [
    `<link rel="canonical" href="${url}">`,
    '<link rel="icon" href="/favicon.ico" sizes="any">',
    '<link rel="icon" href="/icon.png" type="image/png">',
    '<link rel="apple-touch-icon" href="/apple-icon.png">',
    '<meta name="theme-color" content="#062a23">',
    '<meta property="og:type" content="website">',
    '<meta property="og:locale" content="nb_NO">',
    '<meta property="og:site_name" content="Center Rahma">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${SITE}${OG_IMAGE}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${SITE}${OG_IMAGE}">`,
    ...(page === 'forside' ? [`<script type="application/ld+json">${scriptJson(MOSQUE_JSON_LD)}</script>`] : []),
  ].join('\n');
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  html = replaceOnce(html, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`);
  return replaceOnce(html, /<\/head>/, `${tags}\n</head>`);
}

async function loadSchedule(): Promise<PrayerSchedule | null> {
  try {
    return await fetchPrayerTimes();
  } catch (err) {
    console.error('[site] Prayer times unavailable:', err);
    return null;
  }
}

async function loadEvents(): Promise<PublicEvent[] | null> {
  try {
    return await fetchPublicEvents();
  } catch (err) {
    console.error('[site] Events unavailable:', err);
    return null;
  }
}

/** The finished HTML for one page. */
export async function buildSitePage(page: SitePage, now = new Date()): Promise<string> {
  const needsEvents = page === 'forside' || page === 'arrangementer';
  const [template, schedule, events] = await Promise.all([loadTemplate(page), loadSchedule(), needsEvents ? loadEvents() : null]);
  return renderSitePage(page, template, { schedule, events, now });
}

/** Fills a template with the given data; pure, so tests can run it on the real templates. */
export function renderSitePage(
  page: SitePage,
  template: string,
  { schedule, events, now }: { schedule: PrayerSchedule | null; events: PublicEvent[] | null; now: Date },
): string {
  let html = stripComments(template);
  if (page === 'forside') {
    html = withPrayerPanel(html, schedule, now);
    html = withFrontBoard(html, events);
  }
  if (page === 'arrangementer') html = withEventsLd(withEventRow(html, events, now), events, SITE);
  if (schedule) html = withJummah(html, schedule.jummah);
  return withHead(html, page);
}

/** The route handlers' response. The CDN may keep a page for a minute; the countdown runs in the browser. */
export async function sitePageResponse(page: SitePage): Promise<Response> {
  const html = await buildSitePage(page);
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
    },
  });
}
