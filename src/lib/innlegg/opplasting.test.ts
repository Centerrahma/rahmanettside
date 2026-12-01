import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { behandleBilde, MAKS_BYTES } from './opplasting.ts';

const bilde = (w: number, h: number, opts: { exif?: boolean } = {}) => {
  let s = sharp({ create: { width: w, height: h, channels: 3, background: '#157a55' } }).jpeg();
  if (opts.exif) s = s.withMetadata({ orientation: 6, exif: { IFD0: { Copyright: 'hemmelig' } } });
  return s.toBuffer();
};

test('a large photo becomes a JPEG no larger than 1080×1440', async () => {
  const r = await behandleBilde(await bilde(4000, 3000));
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const m = await sharp(r.jpeg).metadata();
  assert.equal(m.format, 'jpeg');
  assert.ok(m.width! <= 1080 && m.height! <= 1440, `${m.width}×${m.height}`);
});

test('a phone photo is turned upright and its metadata is removed', async () => {
  const r = await behandleBilde(await bilde(400, 300, { exif: true }));
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const m = await sharp(r.jpeg).metadata();
  assert.deepEqual([m.width, m.height], [300, 400]); // orientation 6 = rotated a quarter turn
  assert.equal(m.exif, undefined);
  assert.equal(m.orientation, undefined);
});

test('a file that is not a picture is refused with a message', async () => {
  const r = await behandleBilde(Buffer.from('ikke et bilde'));
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.feil, /bilde/i);
});

test('a file over the limit is refused before it is read', async () => {
  const r = await behandleBilde(Buffer.alloc(MAKS_BYTES + 1));
  assert.equal(r.ok, false);
});

test('for Instagram a tall poster gets white sides to reach 4:5, and a wide photo gets bands to reach 1.91:1', async () => {
  const { tilInstagram } = await import('./opplasting.ts');
  const hoy = await tilInstagram(await bilde(707, 1000));
  const h = await sharp(hoy).metadata();
  assert.ok(Math.abs(h.width! / h.height! - 0.8) < 0.01, `${h.width}×${h.height}`);
  const bred = await tilInstagram(await bilde(3000, 1000));
  const b = await sharp(bred).metadata();
  assert.ok(Math.abs(b.width! / b.height! - 1.91) < 0.01, `${b.width}×${b.height}`);
  const passer = await bilde(1080, 1350);
  assert.equal(await tilInstagram(passer), passer); // already fine: left as it is
});
