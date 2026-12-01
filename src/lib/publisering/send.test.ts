import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendUt, slettUte, oppdaterUte } from './send.ts';
import type { Meta } from './meta.ts';
import type { Innlegg } from '../innlegg/lager.ts';

const innlegg: Innlegg = {
  id: 'ID', type: 'kunngjoring', slug: 'eid', tittel: 'Eid Mubarak', tekst: '', start: null, slutt: null, sted: null,
  harBilde: false, kanaler: {}, publisert: null, opprettetAv: 'x', opprettet: '2026-12-01T10:00:00.000Z', oppdatert: '2026-12-01T10:00:00.000Z',
};
const NETT = 'https://www.centerrahma.no';
const LINJE = String.fromCharCode(10);

function falskMeta(svar: Partial<Record<'fb' | 'ig' | 'fbEndre' | 'fbSlett', { ok: boolean; eksternId?: string; feil?: string }>> = {}) {
  const kall: string[] = [];
  const meta = {
    facebook: {
      publiser: async (bilde: string, tekst: string) => { kall.push(`fb ${bilde} ${JSON.stringify(tekst)}`); return (svar.fb ?? { ok: true, eksternId: 'FB1' }) as never; },
      oppdater: async (id: string, tekst: string) => { kall.push(`fb-endre ${id} ${JSON.stringify(tekst)}`); return (svar.fbEndre ?? { ok: true, eksternId: id }) as never; },
      slett: async (id: string) => { kall.push(`fb-slett ${id}`); return (svar.fbSlett ?? { ok: true }) as never; },
    },
    instagram: {
      publiser: async (bilde: string) => { kall.push(`ig ${bilde}`); return (svar.ig ?? { ok: true, eksternId: 'IG1' }) as never; },
    },
  } as unknown as Meta;
  return { meta, kall };
}

test('the website goes first, then Facebook and Instagram with the public picture', async () => {
  const { meta, kall } = falskMeta();
  let nett = 0;
  const kanaler = await sendUt({ innlegg, kanaler: {}, aktive: ['nettside', 'facebook', 'instagram'], meta, nettsted: NETT, publiserNettside: async () => { nett++; }, tid: 't' });
  assert.equal(nett, 1);
  assert.deepEqual(Object.fromEntries(Object.entries(kanaler).map(([k, v]) => [k, v!.tilstand])), { nettside: 'publisert', facebook: 'publisert', instagram: 'publisert' });
  assert.equal(kanaler.facebook?.tilstand === 'publisert' && kanaler.facebook.eksternId, 'FB1');
  assert.equal(kall[0], `fb ${NETT}/api/innlegg/ID/bilde.jpg?v=${Date.parse(innlegg.oppdatert)} ${JSON.stringify(['Eid Mubarak', `${NETT}/nyheter/eid`].join(LINJE + LINJE))}`);
  assert.equal(kall[1], `ig ${NETT}/api/innlegg/ID/bilde.jpg?v=${Date.parse(innlegg.oppdatert)}&f=ig`);
});

test('one channel failing does not stop the next, and the failure keeps its reason', async () => {
  const { meta } = falskMeta({ fb: { ok: false, feil: 'Token utløpt' } });
  const kanaler = await sendUt({ innlegg, kanaler: {}, aktive: ['nettside', 'facebook', 'instagram'], meta, nettsted: NETT, publiserNettside: async () => {}, tid: 't' });
  assert.deepEqual(kanaler.facebook, { tilstand: 'feilet', feil: 'Token utløpt', tid: 't' });
  assert.equal(kanaler.instagram?.tilstand, 'publisert');
});

test('trying again sends only to the channel that failed', async () => {
  const { meta, kall } = falskMeta();
  const før = { nettside: { tilstand: 'publisert', tid: 'a' }, facebook: { tilstand: 'feilet', feil: 'x', tid: 'a' }, instagram: { tilstand: 'publisert', eksternId: 'IG0', tid: 'a' } } as const;
  let nett = 0;
  const etter = await sendUt({ innlegg, kanaler: før, aktive: ['nettside', 'facebook', 'instagram'], meta, nettsted: NETT, publiserNettside: async () => { nett++; }, tid: 'b' });
  assert.equal(nett, 0);
  assert.equal(kall.length, 1);
  assert.ok(kall[0].startsWith('fb '));
  assert.equal(etter.facebook?.tilstand, 'publisert');
  assert.deepEqual(etter.instagram, før.instagram);
});

test('if the website fails, nothing goes to Facebook or Instagram (the picture is not public yet)', async () => {
  const { meta, kall } = falskMeta();
  const kanaler = await sendUt({ innlegg, kanaler: {}, aktive: ['nettside', 'facebook'], meta, nettsted: NETT, publiserNettside: async () => { throw new Error('db nede'); }, tid: 't' });
  assert.equal(kanaler.nettside?.tilstand, 'feilet');
  assert.equal(kanaler.facebook?.tilstand, 'feilet');
  assert.equal(kall.length, 0);
});

test('editing a published post updates its Facebook text, and says Instagram must be edited in the app', async () => {
  const { meta, kall } = falskMeta();
  const kanaler = { facebook: { tilstand: 'publisert', eksternId: 'FB1', tid: 'a' }, instagram: { tilstand: 'publisert', eksternId: 'IG1', tid: 'a' } } as const;
  const merknader = await oppdaterUte({ innlegg, kanaler, meta, nettsted: NETT });
  assert.equal(kall[0], `fb-endre FB1 ${JSON.stringify(['Eid Mubarak', `${NETT}/nyheter/eid`].join(LINJE + LINJE))}`);
  assert.equal(merknader.length, 1);
  assert.match(merknader[0], /Instagram/);
});

test('deleting removes the Facebook post and says what to delete in the Instagram app', async () => {
  const { meta, kall } = falskMeta();
  const kanaler = { facebook: { tilstand: 'publisert', eksternId: 'FB1', tid: 'a' }, instagram: { tilstand: 'publisert', eksternId: 'IG1', tid: 'a' } } as const;
  const merknader = await slettUte({ kanaler, meta });
  assert.deepEqual(kall, ['fb-slett FB1']);
  assert.match(merknader.join(' '), /Instagram/);
});

test('the status is saved after each channel, so a cut-off run never forgets what went out', async () => {
  const { meta } = falskMeta();
  const lagret: string[][] = [];
  await sendUt({ innlegg, kanaler: {}, aktive: ['nettside', 'facebook', 'instagram'], meta, nettsted: NETT, publiserNettside: async () => {}, tid: 't',
    lagre: async (k) => { lagret.push(Object.keys(k)); } });
  assert.deepEqual(lagret, [['nettside'], ['nettside', 'facebook'], ['nettside', 'facebook', 'instagram']]);
});

test('asking to send to uncertain channels too includes them', async () => {
  const { meta, kall } = falskMeta();
  const før = { nettside: { tilstand: 'publisert', tid: 'a' }, facebook: { tilstand: 'usikker', feil: 'x', tid: 'a' } } as const;
  await sendUt({ innlegg, kanaler: før, aktive: ['nettside', 'facebook'], meta, nettsted: NETT, publiserNettside: async () => {}, tid: 'b' });
  assert.equal(kall.length, 0);
  await sendUt({ innlegg, kanaler: før, aktive: ['nettside', 'facebook'], meta, nettsted: NETT, publiserNettside: async () => {}, tid: 'b', medUsikre: true });
  assert.equal(kall.length, 1);
});
