// Sending a post out to its channels, and following up an edit or a delete there.
// The website goes first: the picture address Facebook and Instagram fetch only answers for a
// published post. Each channel's result is kept, so «Prøv igjen» sends only to what failed.
import { bildeAdresse, innleggAdresse } from '../innlegg/adresse.ts';
import { tilInput, type Innlegg } from '../innlegg/lager.ts';
import type { Meta } from './meta.ts';
import { gjenstar, medResultat, type Kanal, type Kanaler } from './status.ts';
import { facebookTekst, instagramTekst } from './tekst.ts';

interface Felles {
  innlegg: Innlegg;
  meta: Meta | null;
  /** The site's own address, e.g. https://www.centerrahma.no, for the links Meta fetches. */
  nettsted: string;
}

const adresser = (i: Innlegg, nettsted: string) => ({
  bilde: `${nettsted}${bildeAdresse(i)}`,
  side: `${nettsted}${innleggAdresse(i)}`,
});

export async function sendUt({ innlegg, kanaler, aktive, meta, nettsted, publiserNettside, tid, lagre = async () => {}, medUsikre = false }: Felles & {
  kanaler: Kanaler;
  aktive: readonly Kanal[];
  publiserNettside: () => Promise<void>;
  tid: string;
  /** Called after each channel, so a run cut off half-way still remembers what went out. */
  lagre?: (kanaler: Kanaler) => Promise<void>;
  /** Also send to channels left uncertain by a cut-off run (the board has checked they are not out). */
  medUsikre?: boolean;
}): Promise<Kanaler> {
  let ut = kanaler;
  const mangler = gjenstar(kanaler, aktive, { medUsikre });
  const sett = async (k: Kanal, r: Parameters<typeof medResultat>[2]) => {
    ut = medResultat(ut, k, r, tid);
    await lagre(ut);
  };

  if (mangler.includes('nettside')) {
    try {
      await publiserNettside();
      await sett('nettside', { ok: true });
    } catch (err) {
      ut = medResultat(ut, 'nettside', { ok: false, feil: `Kunne ikke publisere på nettsiden: ${err instanceof Error ? err.message : err}` }, tid);
      for (const k of mangler) if (k !== 'nettside') ut = medResultat(ut, k, { ok: false, feil: 'Venter på at nettsiden blir publisert.' }, tid);
      await lagre(ut);
      return ut;
    }
  }

  const input = tilInput(innlegg);
  const a = adresser(innlegg, nettsted);
  if (mangler.includes('facebook') && meta) {
    await sett('facebook', await meta.facebook.publiser(a.bilde, facebookTekst(input, a.side)));
  }
  if (mangler.includes('instagram') && meta) {
    await sett('instagram', await meta.instagram.publiser(`${a.bilde}&f=ig`, instagramTekst(input)));
  }
  return ut;
}

const publisertId = (kanaler: Kanaler, k: Kanal) => {
  const s = kanaler[k];
  return s?.tilstand === 'publisert' ? s.eksternId : undefined;
};

/** After an edit: Facebook gets the new text. Returns notes for the board. */
export async function oppdaterUte({ innlegg, kanaler, meta, nettsted }: Felles & { kanaler: Kanaler }): Promise<string[]> {
  const merknader: string[] = [];
  const fb = publisertId(kanaler, 'facebook');
  if (fb && meta) {
    const r = await meta.facebook.oppdater(fb, facebookTekst(tilInput(innlegg), adresser(innlegg, nettsted).side));
    if (!r.ok) merknader.push(`Facebook-innlegget ble ikke oppdatert: ${r.feil}`);
  }
  if (publisertId(kanaler, 'instagram')) {
    merknader.push('Instagram lar seg ikke endre fra nettsiden. Rett bildeteksten i Instagram-appen hvis det trengs.');
  }
  return merknader;
}

/** Before a delete: the Facebook post goes too. Returns notes for the board. */
export async function slettUte({ kanaler, meta }: { kanaler: Kanaler; meta: Meta | null }): Promise<string[]> {
  const merknader: string[] = [];
  const fb = publisertId(kanaler, 'facebook');
  if (fb && meta) {
    const r = await meta.facebook.slett(fb);
    if (!r.ok) merknader.push(`Facebook-innlegget ble ikke slettet: ${r.feil}. Slett det på Facebook.`);
  }
  if (publisertId(kanaler, 'instagram')) {
    merknader.push('Instagram-innlegget må slettes i Instagram-appen.');
  }
  return merknader;
}
