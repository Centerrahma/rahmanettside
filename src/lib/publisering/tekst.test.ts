import { test } from 'node:test';
import assert from 'node:assert/strict';
import { facebookTekst, instagramTekst, whatsappTekst } from './tekst.ts';

const arr = { type: 'arrangement' as const, tittel: 'Familiekveld', tekst: 'Mat og samvær.\n\nAlle er velkomne.', start: '2026-12-05T16:00:00.000Z', slutt: '2026-12-05T19:00:00.000Z', sted: 'Storsalen' };
const kunn = { type: 'kunngjoring' as const, tittel: 'Eid Mubarak', tekst: '' };
const LENKE = 'https://www.centerrahma.no/nyheter/familiekveld';

test('Facebook gets title, day and place, the text, and the link', () => {
  assert.equal(facebookTekst(arr, LENKE),
    'Familiekveld\n\nLørdag 5. desember, kl. 17:00–20:00\nStorsalen\n\nMat og samvær.\n\nAlle er velkomne.\n\nhttps://www.centerrahma.no/nyheter/familiekveld');
});

test('Instagram gets no link, since links in captions cannot be clicked', () => {
  const t = instagramTekst(arr);
  assert.ok(!t.includes('https://'));
  assert.ok(t.startsWith('Familiekveld\n\nLørdag 5. desember'));
  assert.ok(t.endsWith('Mer på centerrahma.no'));
});

test('a title-only notice gives just the title (and the link where there is one)', () => {
  assert.equal(facebookTekst(kunn, 'https://x.no/a'), 'Eid Mubarak\n\nhttps://x.no/a');
  assert.equal(instagramTekst(kunn), 'Eid Mubarak\n\nMer på centerrahma.no');
});

test('WhatsApp puts the title in bold and keeps it short', () => {
  const t = whatsappTekst({ ...arr, tekst: 'ord '.repeat(200) }, LENKE);
  assert.ok(t.startsWith('*Familiekveld*\nLørdag 5. desember, kl. 17:00–20:00\nStorsalen'));
  assert.ok(t.endsWith(LENKE));
  assert.ok(t.length < 500, String(t.length));
});

test('an Instagram caption never passes its 2,200 characters', () => {
  assert.ok(instagramTekst({ ...kunn, tekst: 'x'.repeat(5000) }).length <= 2200);
});
