import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lagMeta } from './meta.ts';

type Kall = { metode: string; url: string; felt: Record<string, string>; auth: string | null };

/** A stand-in for Meta: answers each call in turn and records what was sent. */
function falskMeta(svar: Array<{ status?: number; json: unknown }>) {
  const kall: Kall[] = [];
  const hent = async (url: string | URL, init: RequestInit = {}) => {
    const felt = Object.fromEntries(new URLSearchParams(typeof init.body === 'string' ? init.body : '').entries());
    kall.push({ metode: init.method ?? 'GET', url: String(url), felt, auth: new Headers(init.headers).get('authorization') });
    const s = svar.shift();
    if (!s) throw new Error(`unexpected call ${url}`);
    return new Response(JSON.stringify(s.json), { status: s.status ?? 200, headers: { 'content-type': 'application/json' } });
  };
  return { kall, hent: hent as typeof fetch };
}

const oppsett = { token: 'HEMMELIG', pageId: 'PAGE', igUserId: 'IG', vent: async () => {} };

test('Facebook: a photo post with its caption, the token in a header and never in the address', async () => {
  const m = falskMeta([{ json: { id: 'PHOTO', post_id: 'PAGE_POST' } }]);
  const r = await lagMeta({ ...oppsett, hent: m.hent }).facebook.publiser('https://www.centerrahma.no/api/innlegg/1/bilde.jpg?v=1', 'Tekst');
  assert.deepEqual(r, { ok: true, eksternId: 'PAGE_POST' });
  assert.equal(m.kall[0].metode, 'POST');
  assert.equal(m.kall[0].url, 'https://graph.facebook.com/v26.0/PAGE/photos');
  assert.deepEqual(m.kall[0].felt, { url: 'https://www.centerrahma.no/api/innlegg/1/bilde.jpg?v=1', caption: 'Tekst', published: 'true' });
  assert.equal(m.kall[0].auth, 'Bearer HEMMELIG');
  assert.ok(!m.kall[0].url.includes('HEMMELIG'));
});

test('Facebook: an expired token comes back as a failure the board can understand', async () => {
  const m = falskMeta([{ status: 400, json: { error: { message: 'Error validating access token', code: 190 } } }]);
  const r = await lagMeta({ ...oppsett, hent: m.hent }).facebook.publiser('https://x/b.jpg', 'T');
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.feil, /tilgang/i);
});

test('Facebook: editing changes the message, deleting removes the post', async () => {
  const m = falskMeta([{ json: { success: true } }, { json: { success: true } }]);
  const meta = lagMeta({ ...oppsett, hent: m.hent });
  assert.deepEqual(await meta.facebook.oppdater('PAGE_POST', 'Ny tekst'), { ok: true, eksternId: 'PAGE_POST' });
  assert.deepEqual(await meta.facebook.slett('PAGE_POST'), { ok: true });
  assert.deepEqual([m.kall[0].metode, m.kall[0].url, m.kall[0].felt.message], ['POST', 'https://graph.facebook.com/v26.0/PAGE_POST', 'Ny tekst']);
  assert.deepEqual([m.kall[1].metode, m.kall[1].url], ['DELETE', 'https://graph.facebook.com/v26.0/PAGE_POST']);
});

test('Instagram: container, wait until FINISHED, then publish', async () => {
  const m = falskMeta([
    { json: { id: 'CONTAINER' } },
    { json: { status_code: 'IN_PROGRESS' } },
    { json: { status_code: 'FINISHED' } },
    { json: { id: 'MEDIA' } },
  ]);
  const r = await lagMeta({ ...oppsett, hent: m.hent }).instagram.publiser('https://x/b.jpg', 'Bildetekst');
  assert.deepEqual(r, { ok: true, eksternId: 'MEDIA' });
  assert.deepEqual(m.kall.map((k) => `${k.metode} ${k.url.replace('https://graph.facebook.com/v26.0', '')}`), [
    'POST /IG/media', 'GET /CONTAINER?fields=status_code', 'GET /CONTAINER?fields=status_code', 'POST /IG/media_publish',
  ]);
  assert.deepEqual(m.kall[0].felt, { image_url: 'https://x/b.jpg', caption: 'Bildetekst' });
  assert.deepEqual(m.kall[3].felt, { creation_id: 'CONTAINER' });
});

test('Instagram: a container that fails is reported, and nothing is published', async () => {
  const m = falskMeta([{ json: { id: 'CONTAINER' } }, { json: { status_code: 'ERROR' } }]);
  const r = await lagMeta({ ...oppsett, hent: m.hent }).instagram.publiser('https://x/b.jpg', 'T');
  assert.equal(r.ok, false);
  assert.equal(m.kall.length, 2);
});

test('Instagram: a container that never finishes gives up instead of hanging', async () => {
  const m = falskMeta([{ json: { id: 'C' } }, ...Array.from({ length: 10 }, () => ({ json: { status_code: 'IN_PROGRESS' } }))]);
  const r = await lagMeta({ ...oppsett, hent: m.hent }).instagram.publiser('https://x/b.jpg', 'T');
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.feil, /prøv igjen/i);
});

test('a network failure becomes a failed result, not a crash', async () => {
  const hent = (async () => { throw new TypeError('fetch failed'); }) as typeof fetch;
  const r = await lagMeta({ ...oppsett, hent }).facebook.publiser('https://x/b.jpg', 'T');
  assert.equal(r.ok, false);
});

test('a timeout after the publish call was sent is uncertain, not a plain failure', async () => {
  const hent = (async () => { throw new DOMException('The operation timed out.', 'TimeoutError'); }) as typeof fetch;
  const r = await lagMeta({ ...oppsett, hent }).facebook.publiser('https://x/b.jpg', 'T');
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.usikker, true);
});

test('Instagram: a timeout while only making the container is a safe failure (nothing published)', async () => {
  const hent = (async () => { throw new DOMException('The operation timed out.', 'TimeoutError'); }) as typeof fetch;
  const r = await lagMeta({ ...oppsett, hent }).instagram.publiser('https://x/b.jpg', 'T');
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.usikker, undefined);
});
