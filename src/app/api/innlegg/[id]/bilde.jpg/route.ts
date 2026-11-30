import { NextResponse } from 'next/server';
import { innleggLager } from '@/lib/innlegg/db';
import { lagAutoBilde } from '@/lib/publisering/auto-bilde';
import type { Innlegg } from '@/lib/innlegg/lager';
import type { InnleggInput } from '@/lib/innlegg/modell';

// A post's picture at one public address: Instagram, Facebook, og:image and the WhatsApp
// share all use it. An uploaded picture is a redirect to Vercel Blob; otherwise the picture
// is made from the post's text (lib/publisering/auto-bilde.ts).
// Spec: docs/superpowers/specs/2026-11-30-krysspublisering.md

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CACHE = 'public, max-age=300, s-maxage=300';
const ikkeFunnet = () => NextResponse.json({ error: 'Not found' }, { status: 404, headers: { 'Cache-Control': 'public, max-age=60' } });

const somInput = (i: Innlegg): InnleggInput =>
  i.type === 'arrangement' && i.start
    ? { type: 'arrangement', tittel: i.tittel, tekst: i.tekst, start: i.start, slutt: i.slutt ?? undefined, sted: i.sted ?? undefined }
    : { type: 'kunngjoring', tittel: i.tittel, tekst: i.tekst };

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lager = innleggLager();
  if (!lager) return ikkeFunnet();
  try {
    const innlegg = await lager.hent(id);
    if (!innlegg) return ikkeFunnet();
    if (innlegg.bilde) return NextResponse.redirect(innlegg.bilde, { status: 302, headers: { 'Cache-Control': CACHE } });
    const jpeg = await lagAutoBilde(somInput(innlegg));
    return new Response(new Uint8Array(jpeg), {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': CACHE,
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'",
      },
    });
  } catch (err) {
    console.error(`[innlegg] Could not make the picture for ${id}:`, err);
    return NextResponse.json({ error: 'Unavailable' }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
