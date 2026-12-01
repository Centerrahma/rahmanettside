// Posting to the mosque's Facebook Page and Instagram account through Meta's Graph API, with the
// system user token from Vercel (docs/krysspublisering.md, part 5). The token travels in a header,
// never in an address, so it can't end up in a log. Every call returns a Resultat instead of
// throwing: one channel failing never stops the others.
// Checked against Meta's docs 2026-12-01: Graph API v26.0 is current; a Page photo is posted with a
// public image URL to /{page-id}/photos and returns post_id; Instagram takes a container, its
// status_code reaching FINISHED, then /{ig-user-id}/media_publish.
// NOT confirmed in Meta's docs, to check at the first real test: that POST /{post-id} with
// `message` edits a photo post's text and DELETE /{post-id} removes it, and that an Instagram post
// cannot be deleted through the API (the code tells the board to do it in the app).
// This code has never talked to the real Meta: it is tested against recorded answers only.
import type { Resultat } from './status.ts';

export const GRAPH_VERSJON = 'v26.0';
const GRAPH = `https://graph.facebook.com/${GRAPH_VERSJON}`;
// Kept inside the 60 s the /styret function may run (src/app/styret/layout.tsx): one call waits at
// most 15 s, and Instagram's container is waited on for at most 25 s in all.
const TIDSGRENSE_MS = 15_000;
const IG_FORSOK = 10;
const IG_PAUSE_MS = 2_000;
const IG_FRIST_MS = 25_000;

interface Oppsett {
  token: string;
  pageId?: string;
  igUserId?: string;
  hent?: typeof fetch;
  vent?: (ms: number) => Promise<void>;
  klokke?: () => number;
}

type MetaSvar = Record<string, unknown> & { error?: { message?: string; code?: number; error_subcode?: number } };

class MetaFeil extends Error {}

/** Meta's message in words the board can act on; the original is kept for whoever fixes it. */
function forklar(feil: MetaSvar['error']): string {
  const opprinnelig = feil?.message ?? 'ukjent feil';
  if (feil?.code === 190) return `Tilgangen til Meta har gått ut eller er ugyldig. Lag en ny token (se oppsettet). (${opprinnelig})`;
  if (feil?.code === 10 || feil?.code === 200) return `Appen mangler tillatelse hos Meta. (${opprinnelig})`;
  if (feil?.code === 4 || feil?.code === 32) return `Meta sier det er gjort for mange kall på kort tid. Prøv igjen senere. (${opprinnelig})`;
  return `Meta svarte med en feil: ${opprinnelig}`;
}

export function lagMeta({ token, pageId, igUserId, hent = fetch, vent = (ms) => new Promise((r) => setTimeout(r, ms)), klokke = Date.now }: Oppsett) {
  async function kall(metode: 'GET' | 'POST' | 'DELETE', sti: string, felt?: Record<string, string>): Promise<MetaSvar> {
    const svar = await hent(`${GRAPH}/${sti}`, {
      method: metode,
      headers: { Authorization: `Bearer ${token}`, ...(felt ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
      body: felt ? new URLSearchParams(felt).toString() : undefined,
      signal: AbortSignal.timeout(TIDSGRENSE_MS),
    });
    const json = (await svar.json().catch(() => ({}))) as MetaSvar;
    if (!svar.ok || json.error) throw new MetaFeil(forklar(json.error));
    return json;
  }

  /**
   * Runs one channel's calls. `sendt()` says whether the call that publishes has gone out: if the
   * line then breaks or times out, the post may be live, so the result is uncertain, not failed.
   */
  async function forsok(f: (merkSendt: () => void) => Promise<Resultat>): Promise<Resultat> {
    let sendt = false;
    try {
      return await f(() => { sendt = true; });
    } catch (err) {
      if (err instanceof MetaFeil) return { ok: false, feil: err.message };
      const grunn = err instanceof Error ? err.message : String(err);
      if (sendt) return { ok: false, usikker: true, feil: `Svaret fra Meta kom aldri, så innlegget kan ha blitt publisert. Sjekk før du sender på nytt. (${grunn})` };
      return { ok: false, feil: `Fikk ikke kontakt med Meta. Prøv igjen. (${grunn})` };
    }
  }

  return {
    facebook: {
      publiser: (bildeUrl: string, tekst: string) => forsok(async (merkSendt) => {
        merkSendt();
        const r = await kall('POST', `${pageId}/photos`, { url: bildeUrl, caption: tekst, published: 'true' });
        return { ok: true, eksternId: String(r.post_id ?? r.id) };
      }),
      oppdater: (postId: string, tekst: string) => forsok(async () => {
        await kall('POST', postId, { message: tekst });
        return { ok: true, eksternId: postId };
      }),
      slett: (postId: string) => forsok(async () => {
        await kall('DELETE', postId);
        return { ok: true };
      }),
    },
    instagram: {
      publiser: (bildeUrl: string, tekst: string) => forsok(async (merkSendt) => {
        const start = klokke();
        const beholder = String((await kall('POST', `${igUserId}/media`, { image_url: bildeUrl, caption: tekst })).id);
        for (let i = 0; i < IG_FORSOK && klokke() - start < IG_FRIST_MS; i++) {
          const { status_code: status } = await kall('GET', `${beholder}?fields=status_code`);
          if (status === 'FINISHED') {
            merkSendt();
            const r = await kall('POST', `${igUserId}/media_publish`, { creation_id: beholder });
            return { ok: true, eksternId: String(r.id) };
          }
          if (status === 'ERROR' || status === 'EXPIRED') return { ok: false, feil: `Instagram kunne ikke behandle bildet (${status}).` };
          await vent(IG_PAUSE_MS);
        }
        return { ok: false, feil: 'Instagram brukte for lang tid på bildet. Prøv igjen om litt.' };
      }),
    },
  };
}

export type Meta = ReturnType<typeof lagMeta>;

/** From the settings in Vercel; null until Meta is set up. */
export function metaFraMiljo(env: Record<string, string | undefined> = process.env): Meta | null {
  if (!env.META_SYSTEM_TOKEN) return null;
  return lagMeta({ token: env.META_SYSTEM_TOKEN, pageId: env.META_PAGE_ID, igUserId: env.META_IG_USER_ID });
}
