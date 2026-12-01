import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lagTavle } from './tavle.ts';
import type { PublicEvent } from '../arrangementer.ts';
import type { Innlegg } from '../innlegg/lager.ts';

const naa = new Date('2026-12-02T12:00:00Z');
const arr = (over: Partial<PublicEvent>): PublicEvent => ({
  id: '1', title: 'Fredagsbønn', start: '2026-12-04T12:00:00.000Z', end: null, location: 'Tvetenveien 152A', image: '/bilde.jpg', ...over,
});
const kunn = (over: Partial<Innlegg>): Innlegg => ({
  id: 'k1', type: 'kunngjoring', slug: 'dugnad', tittel: 'Dugnad', tekst: 'Vi rydder parkeringsplassen lørdag.', start: null, slutt: null,
  sted: null, harBilde: false, kanaler: {}, publisert: '2026-11-30T10:00:00.000Z', opprettetAv: 'x',
  opprettet: '2026-11-30T10:00:00.000Z', oppdatert: '2026-11-30T10:00:00.000Z', ...over,
});

test('an event gets its day on the tab and its time and place under the poster, as on /test', () => {
  const [o] = lagTavle({ arrangementer: [arr({})], kunngjoringer: [], naa });
  assert.equal(o.fane, 'Fre 4. des');
  assert.equal(o.tittel, 'Fredagsbønn');
  assert.equal(o.meta, 'kl. 13:00 · Tvetenveien 152A');
  assert.equal(o.bilde, '/bilde.jpg');
  assert.equal(o.lenke, '/arrangementer');
});

test('an event written on /styret links to its own page; one without a place shows the time alone', () => {
  const [o] = lagTavle({ arrangementer: [arr({ location: null, href: '/nyheter/kveld' })], kunngjoringer: [], naa });
  assert.equal(o.meta, 'kl. 13:00');
  assert.equal(o.lenke, '/nyheter/kveld');
});

test('a recent notice hangs first, with its date and the start of its text', () => {
  const tavle = lagTavle({ arrangementer: [arr({})], kunngjoringer: [kunn({})], naa });
  assert.deepEqual(tavle.map((o) => o.tittel), ['Dugnad', 'Fredagsbønn']);
  assert.equal(tavle[0].fane, 'Nytt 30. nov');
  assert.equal(tavle[0].meta, 'Vi rydder parkeringsplassen lørdag.');
  assert.equal(tavle[0].lenke, '/nyheter/dugnad');
  assert.match(tavle[0].bilde!, /^\/api\/innlegg\/k1\/bilde\.jpg\?v=\d+$/);
});

test('notices older than 14 days come down, and at most two hang at once', () => {
  const tavle = lagTavle({
    arrangementer: [],
    kunngjoringer: [
      kunn({ id: 'a', tittel: 'Nyest', publisert: '2026-12-01T10:00:00.000Z' }),
      kunn({ id: 'b', tittel: 'Nest', publisert: '2026-11-29T10:00:00.000Z' }),
      kunn({ id: 'c', tittel: 'Tredje', publisert: '2026-11-25T10:00:00.000Z' }),
      kunn({ id: 'd', tittel: 'Gammel', publisert: '2026-11-10T10:00:00.000Z' }),
    ],
    naa,
  });
  assert.deepEqual(tavle.map((o) => o.tittel), ['Nyest', 'Nest']);
});

test('the board holds five at most: notices first, then the soonest events', () => {
  const arrangementer = Array.from({ length: 6 }, (_, i) => arr({ id: String(i), title: `A${i}`, start: `2026-12-1${i}T12:00:00.000Z` }));
  const tavle = lagTavle({ arrangementer, kunngjoringer: [kunn({})], naa });
  assert.deepEqual(tavle.map((o) => o.tittel), ['Dugnad', 'A0', 'A1', 'A2', 'A3']);
});

test('a notice with no text has an empty line under the poster', () => {
  const [o] = lagTavle({ arrangementer: [], kunngjoringer: [kunn({ tekst: '' })], naa });
  assert.equal(o.meta, '');
});
