// What the public pages read: published posts only, and nothing at all until the database is set up.
import { innleggLager } from './db.ts';
import type { Innlegg } from './lager.ts';

export const NYHETER_REVALIDATE_SECONDS = 60;

export { bildeAdresse, innleggAdresse } from './adresse.ts';

// A database that is missing, down or not yet given its tables (db/skjema.sql) must not break the
// public pages or the build: they then show no posts, as before the database existed.
async function trygt<T>(hva: string, les: () => Promise<T>): Promise<T | null> {
  try {
    return await les();
  } catch (err) {
    console.error(`[innlegg] Kunne ikke lese ${hva}:`, err instanceof Error ? err.message : err);
    return null;
  }
}

/** Null when there is no database to read; the page then shows its empty state and stays out of search. */
export async function publiserteKunngjoringer(maks?: number): Promise<Innlegg[] | null> {
  const lager = innleggLager();
  return lager ? trygt('kunngjøringer', () => lager.publiserte('kunngjoring', maks)) : null;
}

export async function publisertInnlegg(slug: string): Promise<Innlegg | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const lager = innleggLager();
  return lager ? trygt(`innlegget ${slug}`, () => lager.hentPublisert(slug)) : null;
}
