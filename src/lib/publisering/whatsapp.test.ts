import { test } from 'node:test';
import assert from 'node:assert/strict';
import { waLenke } from './whatsapp.ts';

test('the WhatsApp link carries the whole text, encoded', () => {
  assert.equal(waLenke('*Eid* & fest\nhttps://x.no/a?b=1'), 'https://wa.me/?text=*Eid*%20%26%20fest%0Ahttps%3A%2F%2Fx.no%2Fa%3Fb%3D1');
});
