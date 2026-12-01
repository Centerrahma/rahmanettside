import { NextResponse } from 'next/server';
import { lagAutoBilde } from '@/lib/publisering/auto-bilde';
import { styremedlem } from '@/lib/styret/innlogget';
import { lesSkjema } from '@/lib/styret/skjema';

// The poster a post will get, drawn from the form as it is now, before anything is saved.
// Only for a signed-in board member.
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!(await styremedlem())) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { input, feil } = lesSkjema(await req.formData());
  if (!input) return NextResponse.json({ feil }, { status: 422 });
  const jpeg = await lagAutoBilde(input);
  return new Response(new Uint8Array(jpeg), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' } });
}
