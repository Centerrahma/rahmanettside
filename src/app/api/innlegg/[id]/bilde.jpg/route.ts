import { NextResponse } from 'next/server';
import { innleggLager } from '@/lib/innlegg/db';
import { tilInput } from '@/lib/innlegg/lager';
import { lagAutoBilde } from '@/lib/publisering/auto-bilde';
import { tilInstagram } from '@/lib/innlegg/opplasting';
import { styremedlem } from '@/lib/styret/innlogget';

// A post's picture at one public address: Instagram, Facebook, og:image and the WhatsApp
// share all use it. An uploaded picture comes from the database; otherwise the picture is made
// from the post's text (lib/publisering/auto-bilde.ts). A draft's picture is shown only to the
// board, so nothing leaks before it is published.
// Spec: docs/superpowers/specs/2026-11-30-krysspublisering.md

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CACHE = 'public, max-age=300, s-maxage=300';
const ikkeFunnet = () => NextResponse.json({ error: 'Not found' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });

const jpegSvar = (jpeg: Buffer, cache: string) =>
  new Response(new Uint8Array(jpeg), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // ?f=ig: the same picture in a shape Instagram accepts (4:5 to 1.91:1)
  const instagram = new URL(req.url).searchParams.get('f') === 'ig';
  const lager = innleggLager();
  if (!lager) return ikkeFunnet();
  try {
    const innlegg = await lager.hent(id);
    if (!innlegg) return ikkeFunnet();
    // drafts only for the board; published pictures stay public, since Meta fetches them
    const utkast = !innlegg.publisert;
    if (utkast && !(await styremedlem())) return ikkeFunnet();
    const cache = utkast ? 'private, no-store' : CACHE;
    const lastetOpp = innlegg.harBilde ? await lager.hentBilde(id) : null;
    const jpeg = lastetOpp ?? (await lagAutoBilde(tilInput(innlegg)));
    return jpegSvar(instagram ? await tilInstagram(jpeg) : jpeg, cache);
  } catch (err) {
    console.error(`[innlegg] Could not serve the picture for ${id}:`, err);
    return NextResponse.json({ error: 'Unavailable' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
