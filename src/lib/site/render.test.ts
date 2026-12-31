import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { PrayerSchedule } from '../../types/prayer.ts';
import type { PublicEvent } from '../arrangementer.ts';
import { osloIso } from './dates.ts';
import { renderSitePage, PAGES, type SitePage } from './render.ts';

const template = (page: SitePage) => readFileSync(path.join(process.cwd(), 'src', 'site', `${page}.html`), 'utf8');

const schedule: PrayerSchedule = {
  date: '2026-12-05',
  prayers: {
    fajr: { time: '06:58', iqamah: '07:08' },
    dhuhr: { time: '12:21', iqamah: '13:00' },
    asr: { time: '13:41', iqamah: '14:00' },
    maghrib: { time: '15:12', iqamah: '15:12' },
    isha: { time: '16:44', iqamah: '16:54' },
  },
  jummah: { khutbah: '12:45', prayer: '13:05' },
};

// Saturday 5 December 2026, 10:00 in Oslo
const now = new Date('2026-12-05T09:00:00Z');

const events: PublicEvent[] = [
  { id: '1', title: 'Familiekveld <med> «middag»', start: '2026-12-05T16:00:00Z', end: '2026-12-05T19:00:00Z', location: null, image: null },
  { id: '2', title: 'Ung Rahma: idrettskveld', start: '2026-12-13T17:00:00Z', end: null, location: 'Høybråten idrettshall', image: '/api/arrangementer/bilde/2' },
  { id: '3', title: 'Årsmøte', start: '2027-01-09T16:00:00Z', end: '2027-01-09T18:00:00Z', location: null, image: null },
];

const pages = Object.keys(PAGES) as SitePage[];

for (const page of pages) {
  test(`${page}: ready for the live site`, () => {
    const html = renderSitePage(page, template(page), { schedule, events, now });
    assert.doesNotMatch(html, /noindex/i, 'no noindex');
    assert.doesNotMatch(html, /<!--/, 'design notes and board questions are stripped');
    assert.doesNotMatch(html, /(href|src)="\/test/, 'no link points at /test');
    assert.doesNotMatch(html, /Forslag/, 'no proposal title');
    assert.match(html, new RegExp(`<link rel="canonical" href="https://www.centerrahma.no${PAGES[page].path}">`));
    assert.match(html, /<meta property="og:image" content="https:\/\/www.centerrahma.no\/og-forside.png">/);
    assert.doesNotMatch(html, /href="\/(rahma-skole|ung-rahma)"/, 'the group pages are left out for now');
    assert.doesNotMatch(html, /khutbah 13:00/i, 'the Friday times come from iBønn');
    assert.match(html, /khutbah 12:45/);
  });
}

test('forside: today’s prayer times, date and the live noticeboard', () => {
  const html = renderSitePage('forside', template('forside'), { schedule, events, now });
  assert.match(html, /<p class="p-date">Lørdag 5\. desember · \d+\. [^<]+ 14\d\d<\/p>/);
  assert.match(html, /<li data-t="06:58" data-n="Fajr">[\s\S]*?<small>Iqamah 07:08<\/small><\/span><span class="tm">06:58<\/span>/);
  assert.match(html, /<li data-t="16:44" data-n="Isha">/);
  assert.match(html, /<small>Iqamah 13:00<\/small>/, 'Dhuhr iqamah 13:00 is not taken for the khutbah');
  assert.match(html, /khutbah 12:45 · bønn 13:05/);
  assert.doesNotMatch(html, /07:17/, 'no frozen times left');
  assert.match(html, /Familiekveld &lt;med&gt; «middag»/, 'titles are escaped');
  assert.doesNotMatch(html, /Koranoppvisning/, 'no invented events left');
  assert.match(html, /<img src="\/api\/arrangementer\/bilde\/2"/);
  assert.match(html, /kl\. 17:00–20:00 · Tvetenveien 152A/);
  assert.match(html, /"@type":\["Mosque","Organization"\]/);
  assert.match(html, /id="t-ung" aria-selected="true"[^>]*>Ung Rahma<\/button><button[^>]*id="t-skole"[^>]*>Rahma skole<\/button><button[^>]*id="t-medlem"/, 'tabs: Ung Rahma, Rahma skole, Bli medlem');
});

test('forside: without prayer times or events it says so instead of showing old data', () => {
  const html = renderSitePage('forside', template('forside'), { schedule: null, events: null, now });
  assert.match(html, /Bønnetidene kan ikke vises akkurat nå/);
  assert.match(html, /Arrangementene kan ikke vises akkurat nå/);
  assert.doesNotMatch(html, /data-t="07:17"/);
});

test('forside: an empty list shows a plain line', () => {
  const html = renderSitePage('forside', template('forside'), { schedule, events: [], now });
  assert.match(html, /<li class="a9-item a9-none"><p class="a9-m">Ingen kommende arrangementer akkurat nå/, 'marked so the board rule is hidden');
});

test('arrangementer: every event in one row, with the dialog data', () => {
  const html = renderSitePage('arrangementer', template('arrangementer'), { schedule, events, now });
  assert.equal((html.match(/<li class="uc-day/g) ?? []).length, 3);
  assert.match(html, /<span class="uc-dt">Lør 5\. des<span class="uc-now"> · i dag<\/span>/);
  assert.match(html, /<span class="uc-dt">Lør 9\. jan<\/span>/);
  assert.match(html, /<span class="uc-pl">Høybråten idrettshall<\/span>/);
  const data = JSON.parse(/window\.RZ_EV=(\[.*?\]);<\/script>/.exec(html)![1]);
  assert.equal(data.length, 3);
  assert.deepEqual(data[0], {
    n: 'Familiekveld <med> «middag»', d: '2026-12-05', t: '17:00', e: '20:00', long: 'Lørdag 5. desember',
    tt: 'kl. 17:00–20:00', place: 'Tvetenveien 152A', desc: '',
  });
  assert.doesNotMatch(html, /window\.RZ_EV=.*<med>/, 'the script data cannot close the script tag');
  assert.doesNotMatch(html, /Fast hver uke|Fast denne uka|Denne uken|Neste uke|\bUke \d/, 'no weekly programme and no week paging');
});

test('arrangementer: without events it says so', () => {
  const render = (list: PublicEvent[] | null) =>
    renderSitePage('arrangementer', template('arrangementer'), { schedule: null, events: list, now });
  assert.match(render(null), /<p class="uc-none">Arrangementene kan ikke vises akkurat nå/);
  assert.match(render([]), /<p class="uc-none">Ingen kommende arrangementer akkurat nå/);
  assert.match(render(null), /window\.RZ_EV=\[\];/);
  assert.doesNotMatch(render([]), /<ol class="uc-row"/);
});

test('arrangementer: the events are described for search engines', () => {
  const html = renderSitePage('arrangementer', template('arrangementer'), { schedule, events, now });
  const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1]);
  assert.equal(ld['@graph'].length, 3);
  assert.equal(ld['@graph'][0].startDate, '2026-12-05T17:00:00+01:00');
  assert.equal(ld['@graph'][0].location.name, 'Center Rahma');
  assert.equal(ld['@graph'][1].location.name, 'Høybråten idrettshall');
  assert.equal(ld['@graph'][1].image, 'https://www.centerrahma.no/api/arrangementer/bilde/2');
  assert.doesNotMatch(html, /ld\+json">[^\n]*<med>/, 'a title cannot close the script tag');
  assert.doesNotMatch(renderSitePage('arrangementer', template('arrangementer'), { schedule, events: [], now }), /ld\+json/);
});

test('osloIso follows summer and winter time, also past midnight', () => {
  assert.equal(osloIso('2027-07-01T16:00:00Z'), '2027-07-01T18:00:00+02:00');
  assert.equal(osloIso('2026-12-31T23:30:00Z'), '2027-01-01T00:30:00+01:00');
});

for (const page of pages) {
  test(`${page}: every picture it names exists`, () => {
    for (const [, file] of template(page).matchAll(/[" ](\/img\/[\w/.-]+)/g)) {
      assert.ok(existsSync(path.join(process.cwd(), 'public', file)), file);
    }
  });
}
