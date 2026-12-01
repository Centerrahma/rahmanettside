// Where a post lives on the site.
import type { Innlegg } from './lager.ts';

/** The post's picture; the version changes on every edit, so no cache keeps an old picture. */
export const bildeAdresse = (i: Pick<Innlegg, 'id' | 'oppdatert'>) =>
  `/api/innlegg/${i.id}/bilde.jpg?v=${Date.parse(i.oppdatert)}`;

/** The post's own page. */
export const innleggAdresse = (i: Pick<Innlegg, 'slug'>) => `/nyheter/${i.slug}`;
