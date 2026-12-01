// Events written on /styret, in the shape the site already shows events in (PublicEvent), so the
// calendar, /arrangementer and the /test board take them without change. lib/arrangementer.ts
// picks this source or SharePoint with EVENTS_SOURCE.
import type { PublicEvent } from '../arrangementer.ts';
import { bildeAdresse, innleggAdresse } from './adresse.ts';
import type { Innlegg } from './lager.ts';

/** Published events that are not over, soonest first. */
export function innleggTilArrangementer(innlegg: Innlegg[], naa: Date): PublicEvent[] {
  return innlegg
    .filter((i) => i.type === 'arrangement' && i.publisert && i.start)
    .filter((i) => Date.parse(i.slutt ?? i.start!) >= naa.getTime())
    .sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!))
    .map((i) => ({
      id: i.id,
      title: i.tittel,
      start: i.start!,
      end: i.slutt,
      location: i.sted,
      image: bildeAdresse(i),
      href: innleggAdresse(i),
    }));
}
