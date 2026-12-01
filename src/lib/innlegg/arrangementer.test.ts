import { test } from 'node:test';
import assert from 'node:assert/strict';
import { innleggTilArrangementer } from './arrangementer.ts';
import type { Innlegg } from './lager.ts';

const innlegg = (over: Partial<Innlegg>): Innlegg => ({
  id: '00000000-0000-4000-8000-000000000001', type: 'arrangement', slug: 'kveld', tittel: 'Kveld', tekst: '',
  start: '2026-12-05T16:00:00.000Z', slutt: null, sted: null, harBilde: false, kanaler: {},
  publisert: '2026-12-01T10:00:00.000Z', opprettetAv: 'x', opprettet: '2026-12-01T10:00:00.000Z',
  oppdatert: '2026-12-01T10:00:00.000Z', ...over,
});
const naa = new Date('2026-12-02T12:00:00Z');

test('a published event becomes a PublicEvent with its own picture and page', () => {
  const [e] = innleggTilArrangementer([innlegg({ sted: 'Storsalen', slutt: '2026-12-05T19:00:00.000Z' })], naa);
  assert.deepEqual(e, {
    id: '00000000-0000-4000-8000-000000000001',
    title: 'Kveld',
    start: '2026-12-05T16:00:00.000Z',
    end: '2026-12-05T19:00:00.000Z',
    location: 'Storsalen',
    image: `/api/innlegg/00000000-0000-4000-8000-000000000001/bilde.jpg?v=${Date.parse('2026-12-01T10:00:00.000Z')}`,
    href: '/nyheter/kveld',
  });
});

test('events that are over, drafts and notices are left out; the soonest comes first', () => {
  const liste = innleggTilArrangementer([
    innlegg({ id: 'a', tittel: 'Senere', start: '2026-12-20T16:00:00.000Z' }),
    innlegg({ id: 'b', tittel: 'Over', start: '2026-11-20T16:00:00.000Z' }),
    innlegg({ id: 'c', tittel: 'Utkast', publisert: null }),
    innlegg({ id: 'd', tittel: 'Kunngjøring', type: 'kunngjoring', start: null }),
    innlegg({ id: 'e', tittel: 'Snart', start: '2026-12-03T16:00:00.000Z' }),
    innlegg({ id: 'f', tittel: 'Pågår', start: '2026-12-02T10:00:00.000Z', slutt: '2026-12-02T14:00:00.000Z' }),
  ], naa);
  assert.deepEqual(liste.map((e) => e.title), ['Pågår', 'Snart', 'Senere']);
});
