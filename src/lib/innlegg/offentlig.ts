// What the public pages read: published posts only, and nothing at all until the database is set up.
import { innleggLager } from './db.ts';
import type { Innlegg } from './lager.ts';

export const NYHETER_REVALIDATE_SECONDS = 60;

export { bildeAdresse, innleggAdresse } from './adresse.ts';

/** Null when DATABASE_URL is missing; the page then shows its empty state and stays out of search. */
export async function publiserteKunngjoringer(maks?: number): Promise<Innlegg[] | null> {
  const lager = innleggLager();
  return lager ? lager.publiserte('kunngjoring', maks) : null;
}

export async function publisertInnlegg(slug: string): Promise<Innlegg | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return innleggLager()?.hentPublisert(slug) ?? null;
}
