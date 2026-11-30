// What goes on the picture made for a post that has none: label, title, day, time, place, a short text.
import type { InnleggInput } from '../innlegg/modell.ts';
import { osloDay } from '../kalender.ts';
import { utdrag } from '../innlegg/visning.ts';

const OSLO = 'Europe/Oslo';
const fDag = new Intl.DateTimeFormat('nb-NO', { timeZone: OSLO, weekday: 'long', day: 'numeric', month: 'long' });
const fTid = new Intl.DateTimeFormat('nb-NO', { timeZone: OSLO, hour: '2-digit', minute: '2-digit' });
const stor = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const MAKS_TEKST = 180;

export interface BildeTekst {
  merkelapp: 'Kunngjøring' | 'Arrangement';
  tittel: string;
  /** Title size in px on a 1080-wide picture. */
  tittelStorrelse: number;
  /** «Lørdag 5. desember, kl. 18:00–21:00», for the post page. */
  dato: string | null;
  /** «Lørdag 5. desember» and «kl. 18:00–21:00» on their own lines, as on the /test posters. */
  dag: string | null;
  tid: string | null;
  sted: string | null;
  tekst: string;
}

/** «Lørdag 5. desember» */
const dagTekst = (start: string) => stor(fDag.format(new Date(start)));

/** «kl. 18:00–21:00»; the end is left out when it falls on another day. */
function tidTekst(start: string, slutt?: string) {
  const s = new Date(start);
  return slutt && osloDay(slutt) === osloDay(start)
    ? `kl. ${fTid.format(s)}–${fTid.format(new Date(slutt))}`
    : `kl. ${fTid.format(s)}`;
}

/** «Lørdag 5. desember, kl. 18:00–21:00» */
export const datoLinje = (start: string, slutt?: string) => `${dagTekst(start)}, ${tidTekst(start, slutt)}`;

const storrelse = (tittel: string) =>
  tittel.length <= 16 ? 136 : tittel.length <= 28 ? 112 : tittel.length <= 48 ? 92 : 76;

export function bildeTekst(i: InnleggInput): BildeTekst {
  const arr = i.type === 'arrangement';
  return {
    merkelapp: arr ? 'Arrangement' : 'Kunngjøring',
    tittel: i.tittel.replace(/\bkl\. (?=\d)/g, 'kl. '),
    tittelStorrelse: storrelse(i.tittel),
    dato: arr ? datoLinje(i.start, i.slutt) : null,
    dag: arr ? dagTekst(i.start) : null,
    tid: arr ? tidTekst(i.start, i.slutt) : null,
    sted: arr ? i.sted ?? null : null,
    tekst: utdrag(i.tekst, MAKS_TEKST),
  };
}
