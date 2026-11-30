import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lagSlug, unikSlug } from './slug.ts';

test('Norwegian letters become plain ASCII in the address', () => {
  assert.equal(lagSlug('Fredagsbønn flyttes – kl. 13.30!'), 'fredagsbonn-flyttes-kl-13-30');
  assert.equal(lagSlug('Åpen dag på Økern'), 'apen-dag-pa-okern');
  assert.equal(lagSlug('Kæresteprat'), 'kaeresteprat');
});

test('a title with no Latin letters still gets an address', () => {
  assert.equal(lagSlug('رمضان كريم'), 'innlegg');
  assert.equal(lagSlug('Eid مبارك'), 'eid');
});

test('long titles are cut at a word boundary', () => {
  const s = lagSlug('Innsamling til den nye moskeen på Tveita gjennom hele vinteren og våren');
  assert.ok(s.length <= 60, s);
  assert.ok(!s.endsWith('-'));
});

test('a taken address gets the next free number', () => {
  assert.equal(unikSlug('eid', new Set()), 'eid');
  assert.equal(unikSlug('eid', new Set(['eid'])), 'eid-2');
  assert.equal(unikSlug('eid', new Set(['eid', 'eid-2'])), 'eid-3');
});
