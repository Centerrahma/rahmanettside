'use server';

// Saving, publishing and deleting posts from /styret. Every action checks the lock first.
// T1 replaces styretApent()/LOKAL_BRUKER with the signed-in board member.
import { revalidatePath } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import { innleggLager } from '@/lib/innlegg/db';
import type { Innlegg } from '@/lib/innlegg/lager';
import { behandleBilde } from '@/lib/innlegg/opplasting';
import { LOKAL_BRUKER, styretApent } from '@/lib/styret/las';
import { lesSkjema, type Verdier } from '@/lib/styret/skjema';

export interface SkjemaTilstand {
  feil: Record<string, string>;
  verdier: Verdier;
  /** Counts the answers, so the form starts afresh from each one. */
  forsok: number;
}

function lager() {
  if (!styretApent()) notFound();
  const l = innleggLager();
  if (!l) throw new Error('DATABASE_URL er ikke satt.');
  return l;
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

const bildeFil = (f: FormData) => {
  const fil = f.get('bilde');
  return fil instanceof File && fil.size > 0 ? fil : null;
};

/** New post or edit (hidden field id). handling = «lagre» or «publiser». */
export async function lagreInnlegg(forrige: SkjemaTilstand, f: FormData): Promise<SkjemaTilstand> {
  const l = lager();
  const { input, feil, verdier } = lesSkjema(f);

  const fil = bildeFil(f);
  const bilde = fil ? await behandleBilde(Buffer.from(await fil.arrayBuffer())) : null;
  if (bilde && !bilde.ok) feil.bilde = bilde.feil;
  if (!input || Object.keys(feil).length > 0) return { feil, verdier, forsok: forrige.forsok + 1 };

  const id = f.get('id');
  const lagret = typeof id === 'string' && id ? await l.oppdater(id, input) : await l.opprett(input, LOKAL_BRUKER);
  if (!lagret) notFound();

  if (bilde?.ok) await l.settBilde(lagret.id, bilde.jpeg);
  else if (f.get('fjernBilde') === 'ja') await l.fjernBilde(lagret.id);
  if (f.get('handling') === 'publiser') await l.publiser(lagret.id);

  oppfrisk(lagret);
  redirect(`/styret/${lagret.id}?lagret=${f.get('handling') === 'publiser' ? 'publisert' : 'ja'}`);
}

export async function slettInnlegg(id: string) {
  const l = lager();
  const i = await l.hent(id);
  if (i) {
    await l.slett(id);
    oppfrisk(i);
  }
  redirect('/styret?slettet=ja');
}
