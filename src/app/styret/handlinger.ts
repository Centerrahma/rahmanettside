'use server';

// Saving, publishing and deleting posts from /styret. Every action checks the signed-in board
// member first: actions can be called directly, without the pages' layout.
// Publishing sends the post to every active channel (lib/publisering/send.ts): the website, and
// Facebook and Instagram once their settings are in Vercel.
import { revalidatePath } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import { innleggLager } from '@/lib/innlegg/db';
import type { Innlegg, InnleggLager } from '@/lib/innlegg/lager';
import { behandleBilde } from '@/lib/innlegg/opplasting';
import { metaFraMiljo } from '@/lib/publisering/meta';
import { oppdaterUte, sendUt, slettUte } from '@/lib/publisering/send';
import { aktiveKanaler, lesKanaler } from '@/lib/publisering/status';
import { kreverStyremedlem } from '@/lib/styret/innlogget';
import { lesSkjema, type Verdier } from '@/lib/styret/skjema';

export interface SkjemaTilstand {
  feil: Record<string, string>;
  verdier: Verdier;
  /** Counts the answers, so the form starts afresh from each one. */
  forsok: number;
}

/** The address Meta fetches pictures and links from. */
const NETTSTED = process.env.NETTSTED_URL ?? 'https://www.centerrahma.no';

async function lager() {
  const bruker = await kreverStyremedlem();
  const l = innleggLager();
  if (!l) throw new Error('DATABASE_URL er ikke satt.');
  return { l, bruker };
}

/** The public pages a post shows on, refreshed at once instead of after their cache time. */
function oppfrisk(i: Pick<Innlegg, 'slug'>) {
  revalidatePath('/nyheter');
  revalidatePath(`/nyheter/${i.slug}`);
  revalidatePath('/arrangementer');
  revalidatePath('/');
  revalidatePath('/test');
  revalidatePath('/styret');
}

/** Notes for the board after a save or delete, carried in the address to the next page. */
const merknad = (m: string[]) => (m.length ? `&merknad=${encodeURIComponent(m.join(' ').slice(0, 600))}` : '');

const bildeFil = (f: FormData) => {
  const fil = f.get('bilde');
  return fil instanceof File && fil.size > 0 ? fil : null;
};

/** Sends the post to every active channel it has not reached yet, keeping each result as it comes. */
async function send(l: InnleggLager, id: string, medUsikre = false) {
  const innlegg = await l.hent(id);
  if (!innlegg) notFound();
  await sendUt({
    innlegg,
    kanaler: lesKanaler(innlegg.kanaler),
    aktive: aktiveKanaler(),
    meta: metaFraMiljo(),
    nettsted: NETTSTED,
    publiserNettside: async () => { await l.publiser(id); },
    tid: new Date().toISOString(),
    lagre: (kanaler) => l.settKanaler(id, kanaler),
    medUsikre,
  });
  return innlegg;
}

/** New post or edit (hidden field id). handling = «lagre» or «publiser». */
export async function lagreInnlegg(forrige: SkjemaTilstand, f: FormData): Promise<SkjemaTilstand> {
  const { l, bruker } = await lager();
  const { input, feil, verdier } = lesSkjema(f);

  const fil = bildeFil(f);
  const bilde = fil ? await behandleBilde(Buffer.from(await fil.arrayBuffer())) : null;
  if (bilde && !bilde.ok) feil.bilde = bilde.feil;
  if (!input || Object.keys(feil).length > 0) return { feil, verdier, forsok: forrige.forsok + 1 };

  const id = f.get('id');
  const lagret = typeof id === 'string' && id ? await l.oppdater(id, input) : await l.opprett(input, bruker);
  if (!lagret) notFound();

  if (bilde?.ok) await l.settBilde(lagret.id, bilde.jpeg);
  else if (f.get('fjernBilde') === 'ja') await l.fjernBilde(lagret.id);

  let merknader: string[] = [];
  const publiser = f.get('handling') === 'publiser';
  if (publiser) {
    await send(l, lagret.id);
  } else if (lagret.publisert) {
    const oppdatert = (await l.hent(lagret.id))!;
    merknader = await oppdaterUte({ innlegg: oppdatert, kanaler: lesKanaler(oppdatert.kanaler), meta: metaFraMiljo(), nettsted: NETTSTED });
  }

  oppfrisk(lagret);
  redirect(`/styret/${lagret.id}?lagret=${publiser ? 'publisert' : 'ja'}${merknad(merknader)}`);
}

/**
 * «Prøv igjen»: only the channels that have not got the post yet. medUsikre also sends where a
 * run was cut off; the board asks for that only after checking the post is not there.
 */
export async function provIgjen(id: string, medUsikre = false) {
  const { l } = await lager();
  const innlegg = await send(l, id, medUsikre);
  oppfrisk(innlegg);
  redirect(`/styret/${id}?lagret=sendt`);
}

export async function slettInnlegg(id: string) {
  const { l } = await lager();
  const i = await l.hent(id);
  let merknader: string[] = [];
  if (i) {
    merknader = await slettUte({ kanaler: lesKanaler(i.kanaler), meta: metaFraMiljo() });
    await l.slett(id);
    oppfrisk(i);
  }
  redirect(`/styret?slettet=ja${merknad(merknader)}`);
}
