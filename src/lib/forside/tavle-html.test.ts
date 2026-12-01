import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settInnTavle, tavleHtml } from './tavle-html.ts';
import type { Oppslag } from './tavle.ts';

const oppslag = (over: Partial<Oppslag> = {}): Oppslag => ({
  id: '1', fane: 'Fre 4. des', tittel: 'Fredagsbønn', meta: 'kl. 13:00 · Tvetenveien 152A', bilde: '/api/innlegg/1/bilde.jpg?v=1', lenke: '/nyheter/fredagsbonn', ...over,
});

test('a poster is drawn like the hand-made ones on /test, with its picture and page', () => {
  const html = tavleHtml([oppslag()]);
  assert.match(html, /<article class="a9-item" data-href="\/nyheter\/fredagsbonn">/);
  assert.match(html, /<span class="a9-tab-t">Fre 4\. des<\/span>/);
  assert.match(html, /<img src="\/api\/innlegg\/1\/bilde\.jpg\?v=1" alt="Plakat: Fredagsbønn"/);
  assert.match(html, /<h3 class="a9-t">Fredagsbønn<\/h3>/);
  assert.match(html, /<p class="a9-m">kl\. 13:00 · Tvetenveien 152A<\/p>/);
});

test('markup and quotes typed into a post come out as text, never as HTML', () => {
  const html = tavleHtml([oppslag({ tittel: '<script>alert(1)</script> "Eid" & \'fest\'', meta: '<b>x</b>', lenke: '/nyheter/a"onclick="x' })]);
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<b>'));
  assert.ok(!html.includes('"onclick="'));
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt; &quot;Eid&quot; &amp; &#39;fest&#39;/);
});

test('an event without a picture gets a plain green poster with its title', () => {
  const html = tavleHtml([oppslag({ bilde: null, tittel: 'Kveld <i>' })]);
  assert.ok(!html.includes('<img'));
  assert.match(html, /class="a9-plakat"[^>]*>[^<]*<span[^>]*>Kveld &lt;i&gt;<\/span>/);
});

const MAL = 'før<!--TAVLE-START-->hode<!--TAVLE-OPPSLAG-->fot<!--TAVLE-SLUTT-->etter';

test('the posters go in the board, and the rest of the page is left exactly as it was', () => {
  assert.equal(settInnTavle(MAL, [oppslag()]), `førhode${tavleHtml([oppslag()])}fotetter`);
});

test('an empty board takes the whole section out', () => {
  assert.equal(settInnTavle(MAL, []), 'føretter');
});

test('a template without the markers fails loudly instead of showing old posters', () => {
  assert.throws(() => settInnTavle('ingen markører', [oppslag()]), /TAVLE/);
});

test('the real /test template has each board marker once, and only the board changes', async () => {
  const { readFile } = await import('node:fs/promises');
  const mal = await readFile(new URL('../../app/test/forside.html', import.meta.url), 'utf8');
  for (const m of ['<!--TAVLE-START-->', '<!--TAVLE-OPPSLAG-->', '<!--TAVLE-SLUTT-->']) assert.equal(mal.split(m).length, 2, m);
  const ut = settInnTavle(mal, [oppslag()]);
  assert.equal(ut.slice(0, mal.indexOf('<!--TAVLE-START-->')), mal.slice(0, mal.indexOf('<!--TAVLE-START-->')));
  const hale = mal.slice(mal.indexOf('<!--TAVLE-SLUTT-->') + '<!--TAVLE-SLUTT-->'.length);
  assert.ok(ut.endsWith(hale));
});
