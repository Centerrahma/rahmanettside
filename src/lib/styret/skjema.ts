// Reads the post form on /styret: turns Oslo wall-clock times into instants and checks it all
// with the post model. Mistakes come back per field, with what was typed, so the form keeps it.
import { validerInnlegg, type InnleggInput } from '../innlegg/modell.ts';
import { osloLokalTilIso } from '../innlegg/tid.ts';

export const FELT = ['type', 'tittel', 'tekst', 'start', 'slutt', 'sted'] as const;
export type Verdier = Partial<Record<(typeof FELT)[number], string>>;

export interface LestSkjema {
  input: InnleggInput | null;
  feil: Record<string, string>;
  verdier: Verdier;
}

const tekst = (f: FormData, navn: string) => {
  const v = f.get(navn);
  return typeof v === 'string' ? v : '';
};

export function lesSkjema(f: FormData): LestSkjema {
  const verdier: Verdier = {};
  for (const navn of FELT) verdier[navn] = tekst(f, navn);

  const type = verdier.type === 'arrangement' ? 'arrangement' : 'kunngjoring';
  const felles = { type, tittel: verdier.tittel, tekst: verdier.tekst };
  const feil: Record<string, string> = {};

  let utkast: Record<string, unknown> = felles;
  if (type === 'arrangement') {
    const start = verdier.start ? osloLokalTilIso(verdier.start) : null;
    const slutt = verdier.slutt ? osloLokalTilIso(verdier.slutt) : undefined;
    if (!start) feil.start = 'Velg dato og klokkeslett for når arrangementet starter.';
    if (slutt === null) feil.slutt = 'Sluttidspunktet er ikke gyldig.';
    utkast = { ...felles, start: start ?? '', slutt: slutt ?? undefined, sted: verdier.sted || undefined };
  }

  const r = validerInnlegg(utkast);
  if (!r.ok) for (const [k, v] of Object.entries(r.feil)) feil[k] ??= v;
  return { input: r.ok && Object.keys(feil).length === 0 ? r.verdi : null, feil, verdier };
}
