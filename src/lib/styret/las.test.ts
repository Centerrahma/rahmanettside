import { test } from 'node:test';
import assert from 'node:assert/strict';
import { styretApent } from './las.ts';

test('the temporary lock opens only on a local machine that asks for it', () => {
  assert.equal(styretApent({}), false);
  assert.equal(styretApent({ STYRET_LOKAL: '1' }), true);
  assert.equal(styretApent({ STYRET_LOKAL: 'ja' }), false);
  // on Vercel it stays shut, even if someone sets the variable there
  assert.equal(styretApent({ STYRET_LOKAL: '1', VERCEL: '1' }), false);
});
