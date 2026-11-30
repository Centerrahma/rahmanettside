// What goes on the picture made for a post that has none: label, title, date, place, a short text.
import type { InnleggInput } from '../innlegg/modell.ts';
import { osloDay } from '../kalender.ts';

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
  dato: string | null;
  sted: string | null;
  tekst: string;
}

/** «Lørdag 5. desember, kl. 18:00–21:00»; the end is left out when it falls on another day. */
function datoLinje(start: string, slutt?: string) {
  const s = new Date(start);
  const tid = slutt && osloDay(slutt) === osloDay(start)
    ? `${fTid.format(s)}–${fTid.format(new Date(slutt))}`
    : fTid.format(s);
  return `${stor(fDag.format(s))}, kl. ${tid}`;
}

function kort(tekst: string) {
  const t = tekst.trim().replace(/\s+/g, ' ');
  if (t.length <= MAKS_TEKST) return t;
  const kuttet = t.slice(0, MAKS_TEKST);
  return `${kuttet.slice(0, kuttet.lastIndexOf(' ')).replace(/[\s,.;:–-]+$/, '')}…`;
}

const storrelse = (tittel: string) => (tittel.length <= 24 ? 104 : tittel.length <= 48 ? 84 : 68);

export function bildeTekst(i: InnleggInput): BildeTekst {
  const arr = i.type === 'arrangement';
  return {
    merkelapp: arr ? 'Arrangement' : 'Kunngjøring',
    tittel: i.tittel.replace(/\bkl\. (?=\d)/g, 'kl. '),
    tittelStorrelse: storrelse(i.tittel),
    dato: arr ? datoLinje(i.start, i.slutt) : null,
    sted: arr ? i.sted ?? null : null,
    tekst: kort(i.tekst),
  };
}
