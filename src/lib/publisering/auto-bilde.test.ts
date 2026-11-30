import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bildeTekst } from './auto-bilde-tekst.ts';

test('an event shows its day and time in Oslo, and its place', () => {
  const t = bildeTekst({
    type: 'arrangement', tittel: 'Familiekveld', tekst: 'Mat og samvær.',
    start: '2026-12-05T17:00:00Z', slutt: '2026-12-05T20:00:00Z', sted: 'Storsalen',
  });
  assert.equal(t.merkelapp, 'Arrangement');
  assert.equal(t.dato, 'Lørdag 5. desember, kl. 18:00–21:00');
  assert.equal(t.sted, 'Storsalen');
});

test('a notice has no date line', () => {
  const t = bildeTekst({ type: 'kunngjoring', tittel: 'Fredagsbønn kl. 13.30', tekst: 'Bønnen flyttes denne uken.' });
  assert.equal(t.merkelapp, 'Kunngjøring');
  assert.equal(t.dato, null);
  assert.equal(t.tekst, 'Bønnen flyttes denne uken.');
});

test('long text is cut at a word with an ellipsis', () => {
  const t = bildeTekst({ type: 'kunngjoring', tittel: 'Dugnad', tekst: 'ord '.repeat(100) });
  assert.ok(t.tekst.length <= 181, String(t.tekst.length));
  assert.ok(t.tekst.endsWith('…'));
  assert.ok(!t.tekst.endsWith(' …'));
});

test('a longer title gets a smaller size', () => {
  const kort = bildeTekst({ type: 'kunngjoring', tittel: 'Eid', tekst: 'a' });
  const lang = bildeTekst({ type: 'kunngjoring', tittel: 'Innsamling til den nye moskeen gjennom hele vinteren og våren', tekst: 'a' });
  assert.ok(lang.tittelStorrelse < kort.tittelStorrelse);
});

test('the picture is a JPEG of 1080×1350 under Instagram\'s 8 MB', async () => {
  const { lagAutoBilde } = await import('./auto-bilde.ts');
  const sharp = (await import('sharp')).default;
  const jpeg = await lagAutoBilde({
    type: 'arrangement', tittel: 'Familiekveld for hele menigheten', tekst: 'Mat, samvær og et kort foredrag. Alle er velkomne.',
    start: '2026-12-05T17:00:00Z', sted: 'Storsalen',
  });
  const meta = await sharp(jpeg).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height], ['jpeg', 1080, 1350]);
  assert.ok(jpeg.length < 8 * 1024 * 1024);
});

test('"kl." stays on the same line as the time in the title', () => {
  const t = bildeTekst({ type: 'kunngjoring', tittel: 'Fredagsbønn kl. 13.30', tekst: 'a' });
  assert.equal(t.tittel, 'Fredagsbønn kl. 13.30');
});

test('the picture uses the site\'s fonts: Newsreader for the title, Inter for the rest', async () => {
  const { lastFonter } = await import('./auto-bilde.ts');
  const fonter = await lastFonter();
  assert.deepEqual(fonter.map((f) => `${f.name} ${f.weight}`).sort(), ['Inter 400', 'Inter 500', 'Inter 600', 'Inter 700', 'Newsreader 500']);
  for (const f of fonter) assert.ok(f.data.byteLength > 10_000, `${f.name} ${f.weight} is empty`);
});

test('the poster splits the day from the time, like the posters on /test', () => {
  const t = bildeTekst({ type: 'arrangement', tittel: 'Familiekveld', tekst: 'a', start: '2026-12-05T16:00:00Z', slutt: '2026-12-05T19:00:00Z' });
  assert.equal(t.dag, 'Lørdag 5. desember');
  assert.equal(t.tid, 'kl. 17:00–20:00');
  const n = bildeTekst({ type: 'kunngjoring', tittel: 'Dugnad', tekst: 'a' });
  assert.deepEqual([n.dag, n.tid], [null, null]);
});

test('a post with a title only still gets a poster', async () => {
  const { lagAutoBilde } = await import('./auto-bilde.ts');
  const sharp = (await import('sharp')).default;
  const jpeg = await lagAutoBilde({ type: 'kunngjoring', tittel: 'Eid Mubarak', tekst: '' });
  assert.equal((await sharp(jpeg).metadata()).width, 1080);
});
