import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validerInnlegg } from './modell.ts';

test('a notice with a title and text is valid', () => {
  const r = validerInnlegg({ type: 'kunngjoring', tittel: 'Fredagsbønn kl. 13.30', tekst: 'Bønnen flyttes denne uken.' });
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.verdi.tittel, 'Fredagsbønn kl. 13.30');
});

test('an empty title is rejected with a message for the title field', () => {
  const r = validerInnlegg({ type: 'kunngjoring', tittel: '   ', tekst: 'Noe' });
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.feil.tittel);
});

const arrangement = { type: 'arrangement', tittel: 'Familiekveld', tekst: 'Mat og samvær.', sted: 'Storsalen' };

test('an event without a start time is rejected', () => {
  const r = validerInnlegg(arrangement);
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.feil.start);
});

test('an event that ends before it starts is rejected on the end field', () => {
  const r = validerInnlegg({ ...arrangement, start: '2026-12-05T17:00:00Z', slutt: '2026-12-05T16:00:00Z' });
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.feil.slutt);
});

test('an event with start, end and place keeps them', () => {
  const r = validerInnlegg({ ...arrangement, start: '2026-12-05T17:00:00Z', slutt: '2026-12-05T20:00:00Z' });
  assert.equal(r.ok && r.verdi.type, 'arrangement');
  if (r.ok && r.verdi.type === 'arrangement') assert.deepEqual([r.verdi.start, r.verdi.slutt, r.verdi.sted], ['2026-12-05T17:00:00Z', '2026-12-05T20:00:00Z', 'Storsalen']);
});

test('a start that is not a time with a zone is rejected', () => {
  const r = validerInnlegg({ ...arrangement, start: '5. desember' });
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.feil.start);
});

test('the text may be left empty; only the title is needed', () => {
  const r = validerInnlegg({ type: 'kunngjoring', tittel: 'Eid Mubarak', tekst: '  ' });
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.verdi.tekst, '');
  const ingen = validerInnlegg({ type: 'kunngjoring', tittel: 'Eid Mubarak' });
  assert.equal(ingen.ok, true);
  if (ingen.ok) assert.equal(ingen.verdi.tekst, '');
});
