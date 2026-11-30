import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isoTilOsloLokal, osloLokalTilIso } from './tid.ts';

test('a wall-clock time in Oslo becomes the right instant, winter and summer', () => {
  assert.equal(osloLokalTilIso('2026-12-05T17:00'), '2026-12-05T16:00:00.000Z');
  assert.equal(osloLokalTilIso('2026-06-12T17:00'), '2026-06-12T15:00:00.000Z');
});

test('the days the clocks change are handled', () => {
  assert.equal(osloLokalTilIso('2026-03-29T12:00'), '2026-03-29T10:00:00.000Z'); // after spring forward
  assert.equal(osloLokalTilIso('2026-03-29T01:00'), '2026-03-29T00:00:00.000Z'); // before it
  assert.equal(osloLokalTilIso('2026-10-25T12:00'), '2026-10-25T11:00:00.000Z'); // after fall back
});

test('the instant reads back as the same wall-clock time for the form', () => {
  assert.equal(isoTilOsloLokal('2026-12-05T16:00:00.000Z'), '2026-12-05T17:00');
  assert.equal(isoTilOsloLokal('2026-06-12T15:00:00.000Z'), '2026-06-12T17:00');
});

test('anything that is not a date and time gives null', () => {
  assert.equal(osloLokalTilIso(''), null);
  assert.equal(osloLokalTilIso('5. desember'), null);
  assert.equal(osloLokalTilIso('2026-13-40T25:00'), null);
});
