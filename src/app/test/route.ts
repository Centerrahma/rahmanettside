import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fetchPublicEvents, type PublicEvent } from '@/lib/arrangementer';
import { lagTavle } from '@/lib/forside/tavle';
import { settInnTavle } from '@/lib/forside/tavle-html';
import type { Innlegg } from '@/lib/innlegg/lager';
import { publiserteKunngjoringer } from '@/lib/innlegg/offentlig';

// /test: the new front page proposal (forside.html, static), with the poster board filled from the
// site's events and the board's notices (lib/forside/tavle.ts). Everything else on the page is the
// HTML as designed. Publishing on /styret refreshes it at once; this is the fallback.
// next.config.ts traces forside.html into this function and keeps /test out of search engines.

export const revalidate = 60;

const MAL = path.join(process.cwd(), 'src', 'app', 'test', 'forside.html');

/** Each source on its own: a failing database or SharePoint empties its part of the board, not the page. */
async function hent<T>(navn: string, f: () => Promise<T[] | null>): Promise<T[]> {
  try {
    return (await f()) ?? [];
  } catch (err) {
    console.error(`[test] Could not read ${navn} for the board:`, err);
    return [];
  }
}

export async function GET() {
  const [mal, arrangementer, kunngjoringer] = await Promise.all([
    readFile(MAL, 'utf8'),
    hent<PublicEvent>('events', () => fetchPublicEvents()),
    hent<Innlegg>('notices', () => publiserteKunngjoringer(10)),
  ]);
  const html = settInnTavle(mal, lagTavle({ arrangementer, kunngjoringer, naa: new Date() }));
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
