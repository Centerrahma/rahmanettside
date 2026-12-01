// Where a post has gone out, per channel, kept in innlegg.kanaler. «Prøv igjen» sends only to
// channels that are not yet published, so a post never lands twice on Facebook or Instagram.
// WhatsApp is not here: it is shared by hand from the phone, and the site cannot see it happen.

export const KANALER = ['nettside', 'facebook', 'instagram'] as const;
export type Kanal = (typeof KANALER)[number];

export const KANALNAVN: Record<Kanal, string> = { nettside: 'Nettsiden', facebook: 'Facebook', instagram: 'Instagram' };

export type KanalStatus =
  | { tilstand: 'publisert'; eksternId?: string; tid: string }
  | { tilstand: 'feilet'; feil: string; tid: string }
  /** Cut off after the post was sent to Meta: it may be out. Not sent again unless the board asks. */
  | { tilstand: 'usikker'; feil: string; tid: string };

export type Kanaler = Partial<Record<Kanal, KanalStatus>>;

export type Resultat = { ok: true; eksternId?: string } | { ok: false; feil: string; usikker?: boolean };

type Env = Record<string, string | undefined>;

/** The website always; Facebook and Instagram once their settings are in Vercel (docs/krysspublisering.md). */
export function aktiveKanaler(env: Env = process.env): Kanal[] {
  const meta = Boolean(env.META_SYSTEM_TOKEN);
  return [
    'nettside',
    ...(meta && env.META_PAGE_ID ? (['facebook'] as const) : []),
    ...(meta && env.META_IG_USER_ID ? (['instagram'] as const) : []),
  ];
}

/** The active channels this post still has to go out on. Uncertain ones only when asked for. */
export const gjenstar = (kanaler: Kanaler, aktive: readonly Kanal[], { medUsikre = false } = {}): Kanal[] =>
  aktive.filter((k) => kanaler[k]?.tilstand !== 'publisert' && (medUsikre || kanaler[k]?.tilstand !== 'usikker'));

export function medResultat(kanaler: Kanaler, kanal: Kanal, r: Resultat, tid: string): Kanaler {
  const status: KanalStatus = r.ok
    ? { tilstand: 'publisert', ...(r.eksternId ? { eksternId: r.eksternId } : {}), tid }
    : { tilstand: r.usikker ? 'usikker' : 'feilet', feil: r.feil, tid };
  return { ...kanaler, [kanal]: status };
}

const erKanal = (k: string): k is Kanal => (KANALER as readonly string[]).includes(k);

/** innlegg.kanaler as stored (jsonb), read without trusting its shape. */
export function lesKanaler(raa: unknown): Kanaler {
  const ut: Kanaler = {};
  if (!raa || typeof raa !== 'object') return ut;
  for (const [k, v] of Object.entries(raa as Record<string, unknown>)) {
    if (!erKanal(k) || !v || typeof v !== 'object') continue;
    const s = v as Record<string, unknown>;
    const tid = typeof s.tid === 'string' ? s.tid : '';
    if (s.tilstand === 'publisert') ut[k] = { tilstand: 'publisert', ...(typeof s.eksternId === 'string' ? { eksternId: s.eksternId } : {}), tid };
    else if ((s.tilstand === 'feilet' || s.tilstand === 'usikker') && typeof s.feil === 'string') ut[k] = { tilstand: s.tilstand, feil: s.feil, tid };
  }
  return ut;
}
