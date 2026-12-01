// What hangs on the poster board on the /test front page, and in what order. One rule set, so the
// board reads the same wherever it is drawn:
// - notices from the last 14 days, newest first, two at most, hang first;
// - then the coming events, soonest first;
// - five posters at most (the desktop board is five columns).
// Spec: docs/superpowers/specs/2026-11-30-krysspublisering.md (T5b).
import type { PublicEvent } from '../arrangementer.ts';
import { bildeAdresse, innleggAdresse } from '../innlegg/adresse.ts';
import type { Innlegg } from '../innlegg/lager.ts';
import { utdrag } from '../innlegg/visning.ts';

const OSLO = 'Europe/Oslo';
const fUkedag = new Intl.DateTimeFormat('nb-NO', { timeZone: OSLO, weekday: 'short' });
const fDag = new Intl.DateTimeFormat('nb-NO', { timeZone: OSLO, day: 'numeric' });
const fMnd = new Intl.DateTimeFormat('nb-NO', { timeZone: OSLO, month: 'short' });
const fTid = new Intl.DateTimeFormat('nb-NO', { timeZone: OSLO, hour: '2-digit', minute: '2-digit' });

const MAKS = 5;
const MAKS_KUNNGJORINGER = 2;
const KUNNGJORING_DAGER = 14;

export interface Oppslag {
  id: string;
  /** The tab over the poster: «Fre 4. des», or «Nytt 30. nov» for a notice. */
  fane: string;
  tittel: string;
  /** The line under the title: «kl. 13:00 · Tvetenveien 152A», or the start of a notice's text. */
  meta: string;
  /** The poster picture; null for a SharePoint event without one. */
  bilde: string | null;
  lenke: string;
}

const utenPunktum = (t: string) => t.replace(/\.$/, '');
const stor = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const dagMnd = (d: Date) => `${utenPunktum(fDag.format(d))}. ${utenPunktum(fMnd.format(d))}`;

function fraArrangement(e: PublicEvent): Oppslag {
  const start = new Date(e.start);
  const tid = `kl. ${fTid.format(start)}`;
  return {
    id: e.id,
    fane: `${stor(utenPunktum(fUkedag.format(start)))} ${dagMnd(start)}`,
    tittel: e.title,
    meta: e.location ? `${tid} · ${e.location}` : tid,
    bilde: e.image,
    lenke: e.href ?? '/arrangementer',
  };
}

function fraKunngjoring(k: Innlegg): Oppslag {
  return {
    id: k.id,
    fane: `Nytt ${dagMnd(new Date(k.publisert!))}`,
    tittel: k.tittel,
    meta: k.tekst ? utdrag(k.tekst, 70) : '',
    bilde: bildeAdresse(k),
    lenke: innleggAdresse(k),
  };
}

export function lagTavle({ arrangementer, kunngjoringer, naa }: {
  arrangementer: PublicEvent[];
  kunngjoringer: Innlegg[];
  naa: Date;
}): Oppslag[] {
  const grense = naa.getTime() - KUNNGJORING_DAGER * 86_400_000;
  const nye = kunngjoringer
    .filter((k) => k.publisert && Date.parse(k.publisert) >= grense)
    .sort((a, b) => Date.parse(b.publisert!) - Date.parse(a.publisert!))
    .slice(0, MAKS_KUNNGJORINGER)
    .map(fraKunngjoring);
  return [...nye, ...arrangementer.map(fraArrangement)].slice(0, MAKS);
}
