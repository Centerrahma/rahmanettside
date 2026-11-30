import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lesSkjema } from './skjema.ts';

const skjema = (felt: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(felt)) f.set(k, v);
  return f;
};

test('a notice is read from the form', () => {
  const r = lesSkjema(skjema({ type: 'kunngjoring', tittel: ' Dugnad ', tekst: 'Lørdag kl. 10.' }));
  assert.deepEqual(r.input, { type: 'kunngjoring', tittel: 'Dugnad', tekst: 'Lørdag kl. 10.' });
  assert.deepEqual(r.feil, {});
});

test('an event\'s times are read as Oslo time', () => {
  const r = lesSkjema(skjema({ type: 'arrangement', tittel: 'Familiekveld', tekst: 'Mat.', start: '2026-12-05T17:00', slutt: '2026-12-05T20:00', sted: 'Storsalen' }));
  assert.equal(r.input?.type, 'arrangement');
  if (r.input?.type === 'arrangement') {
    assert.equal(r.input.start, '2026-12-05T16:00:00.000Z');
    assert.equal(r.input.slutt, '2026-12-05T19:00:00.000Z');
    assert.equal(r.input.sted, 'Storsalen');
  }
});

test('an empty end time and place are simply left out', () => {
  const r = lesSkjema(skjema({ type: 'arrangement', tittel: 'Kveld', tekst: 'a', start: '2026-12-05T17:00', slutt: '', sted: '' }));
  if (r.input?.type !== 'arrangement') return assert.fail('expected an event');
  assert.equal(r.input.slutt, undefined);
  assert.equal(r.input.sted, undefined);
});

test('mistakes come back per field, with what was typed kept for the form', () => {
  const r = lesSkjema(skjema({ type: 'arrangement', tittel: '', tekst: 'a', start: '' }));
  assert.equal(r.input, null);
  assert.ok(r.feil.tittel);
  assert.ok(r.feil.start);
  assert.equal(r.verdier.tekst, 'a');
});

test('a notice ignores event fields left over from switching type', () => {
  const r = lesSkjema(skjema({ type: 'kunngjoring', tittel: 'A', tekst: 'b', start: 'tull' }));
  assert.deepEqual(r.input, { type: 'kunngjoring', tittel: 'A', tekst: 'b' });
});

test('a post with only a title is accepted from the form', () => {
  const r = lesSkjema(skjema({ type: 'kunngjoring', tittel: 'Eid Mubarak', tekst: '' }));
  assert.deepEqual(r.input, { type: 'kunngjoring', tittel: 'Eid Mubarak', tekst: '' });
  assert.deepEqual(r.feil, {});
});
