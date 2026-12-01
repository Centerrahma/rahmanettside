// The words that go with a post on each channel. Title first, then for an event its day, time and
// place, then the text. Facebook and WhatsApp end with the link to the post's page; Instagram can't
// open links in a caption, so it names the website instead.
import type { InnleggInput } from '../innlegg/modell.ts';
import { utdrag } from '../innlegg/visning.ts';
import { datoLinje } from './auto-bilde-tekst.ts';

const IG_MAKS = 2200;
const IG_SLUTT = 'Mer på centerrahma.no';
const WA_TEKST = 240;

function tid(i: InnleggInput) {
  return i.type === 'arrangement' ? [datoLinje(i.start, i.slutt), i.sted].filter(Boolean).join('\n') : '';
}

const deler = (...d: string[]) => d.map((x) => x.trim()).filter(Boolean).join('\n\n');

export const facebookTekst = (i: InnleggInput, lenke: string) => deler(i.tittel, tid(i), i.tekst, lenke);

export function instagramTekst(i: InnleggInput) {
  const rom = IG_MAKS - deler(i.tittel, tid(i), IG_SLUTT).length - 2;
  const tekst = i.tekst.length > rom ? utdrag(i.tekst, rom) : i.tekst;
  return deler(i.tittel, tid(i), tekst, IG_SLUTT);
}

/** WhatsApp shows *stars* as bold. Short, since people read it in the channel. */
export function whatsappTekst(i: InnleggInput, lenke: string) {
  const topp = [`*${i.tittel}*`, tid(i)].filter(Boolean).join('\n');
  return deler(topp, i.tekst ? utdrag(i.tekst, WA_TEKST) : '', lenke);
}
