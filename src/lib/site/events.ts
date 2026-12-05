/** Builds the noticeboard (front page) and the week board (Arrangementer) from the SharePoint events. */
import type { PublicEvent } from '../arrangementer.ts';
import type { PrayerSchedule } from '@/types/prayer';
import { esc, replaceOnce, scriptJson } from './html.ts';
import { addDays, dayMonth, isoWeek, longDay, mondayOf, osloDay, osloTime, shortDay, weekRange } from './dates.ts';

const HOME = 'Tvetenveien 152A';
const FRONT_LIMIT = 6;
const MIN_WEEKS = 4;
const MAX_WEEKS = 12;

interface Shown {
  ev: PublicEvent;
  day: string;
  /** "kl. 17:00–20:00", or "" for an event with no clock time. */
  when: string;
  start: string;
  end: string;
  place: string;
}

function shown(ev: PublicEvent): Shown {
  const day = osloDay(ev.start);
  const start = osloTime(ev.start);
  const sameDayEnd = ev.end && osloDay(ev.end) === day ? osloTime(ev.end) : '';
  const allDay = start === '00:00' && (!sameDayEnd || sameDayEnd === '23:59');
  const end = allDay ? '' : sameDayEnd && sameDayEnd !== start ? sameDayEnd : '';
  const when = allDay ? '' : `kl. ${start}${end ? `–${end}` : ''}`;
  return { ev, day, when, start: allDay ? '' : start, end, place: ev.location ?? HOME };
}

/** Splits a title into lines of at most `max` characters, breaking at spaces. */
function wrap(title: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of title.split(/\s+/)) {
    if (line && (line + ' ' + word).length > max) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** An A4 poster in the house style, for events that have no picture of their own. */
export function poster(s: Shown): string {
  let size = 80;
  let lines = wrap(s.ev.title, 13);
  if (lines.length > 2 || lines.some((l) => l.length > 13)) {
    size = 60;
    lines = wrap(s.ev.title, 17);
  }
  if (lines.length > 3) lines = [...lines.slice(0, 2), `${lines[2]} …`];
  const step = Math.round(size * 1.08);
  const first = lines.length === 3 ? 420 : 448;
  const last = first + step * (lines.length - 1);
  const rule = Math.max(566, last + 30);
  const label = `Plakat: ${s.ev.title}, ${longDay(s.day).toLowerCase()}${s.when ? ` ${s.when}` : ''}`;
  const text = lines
    .map((l, i) => `<text x="56" y="${first + i * step}" font-family="Newsreader, Georgia, serif" font-weight="500" font-size="${size}" fill="#062a23">${esc(l)}</text>`)
    .join('\n');
  return (
    `<svg class="pst-svg" viewBox="0 0 600 848" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg" focusable="false">` +
    '<rect width="600" height="848" fill="#fbfdfc"/><rect width="600" height="340" fill="#062a23"/>' +
    '<image href="/img/rahma-logo-hvit.png" x="195" y="26" width="210" height="288" preserveAspectRatio="xMidYMid meet"/>\n' +
    `${text}\n` +
    `<rect x="60" y="${rule}" width="96" height="6" fill="#157a55"/>` +
    `<text x="60" y="${rule + 62}" font-family="Inter, system-ui, sans-serif" font-weight="600" font-size="34" fill="#0d1f1b">${esc(longDay(s.day))}</text>` +
    (s.start ? `<text x="56" y="736" font-family="Newsreader, Georgia, serif" font-weight="500" font-size="100" fill="#157a55">kl. ${esc(s.start)}</text>` : '') +
    '<rect x="0" y="776" width="600" height="72" fill="#062a23"/>' +
    `<text x="60" y="820" font-family="Inter, system-ui, sans-serif" font-weight="500" font-size="22" fill="#fbfdfc">${esc(s.place.slice(0, 40))}</text>` +
    '</svg>'
  );
}

const picture = (s: Shown) =>
  s.ev.image
    ? `<img src="${esc(s.ev.image)}" alt="${esc(`Plakat: ${s.ev.title}`)}" loading="lazy" onerror="this.style.visibility='hidden'" style="display:block;width:100%;height:100%;object-fit:contain;background:#062a23">`
    : poster(s);

const meta = (s: Shown) => [s.when, s.place].filter(Boolean).join(' · ');

/* ---------- front page: the noticeboard ---------- */

function frontItem(s: Shown): string {
  const t = esc(s.ev.title);
  return (
    '<li class="a9-item">' +
    `<p class="a9-tab"><span class="a9-tab-t">${esc(shortDay(s.day))}</span></p>` +
    `<button type="button" class="pst a9-pst" aria-label="Vis plakaten stor: ${t}, ${esc(dayMonth(s.day))}" draggable="false">${picture(s)}<span class="a9-zoom" aria-hidden="true">Vis stor →</span></button>` +
    `<h3 class="a9-t">${t}</h3>` +
    `<p class="a9-m">${esc(meta(s))}</p>` +
    '</li>'
  );
}

/** The front page's posters: the next few events, or a plain line when there are none or they cannot be read. */
export function withFrontBoard(html: string, events: PublicEvent[] | null): string {
  const items =
    events === null
      ? '<li class="a9-item a9-none"><p class="a9-m">Arrangementene kan ikke vises akkurat nå. Se alle arrangementer under.</p></li>'
      : events.length === 0
        ? '<li class="a9-item a9-none"><p class="a9-m">Ingen kommende arrangementer akkurat nå.</p></li>'
        : events.slice(0, FRONT_LIMIT).map((e) => frontItem(shown(e))).join('');
  return replaceOnce(html, /(<ol class="a9-track"[^>]*>)[\s\S]*?(<\/ol>)/, (_m, open: string, close: string) => `${open}${items}${close}`);
}

/* ---------- Arrangementer: the week board ---------- */

function fridayLine(monday: string, jummah: PrayerSchedule['jummah'] | null): string {
  const times = jummah ? `, khutbah ${esc(jummah.khutbah)} og bønn ${esc(jummah.prayer)}` : '';
  return `<li><b>${esc(shortDay(addDays(monday, 4)))}</b> Fredagsbønn${times}</li>`;
}

function weekBoard(
  monday: string,
  index: number,
  days: [string, { s: Shown; i: number }[]][],
  today: string,
  jummah: PrayerSchedule['jummah'] | null,
): string {
  const label = `Uke ${isoWeek(monday)}, ${weekRange(monday)}`;
  let used = 0;
  const cols = days
    .map(([day, list]) => {
      const n = Math.min(list.length, 5);
      used += n;
      const now = day === today ? '<span class=uc-now> · i dag</span>' : '';
      const cells = list
        .map(({ s, i }) => {
          const t = esc(s.ev.title);
          const place = s.place !== HOME ? `<span class="uc-pl">${esc(s.place)}</span>` : '';
          return (
            '<div class="uc-cell">' +
            `<button type="button" class="uc-ev" data-show="${i}" aria-label="${t}${s.when ? `, ${esc(s.when)}` : ''}. Se plakaten stor">` +
            `<span class="uc-pst">${picture(s)}<span class="uc-zoom" aria-hidden="true">Se stor</span></span>` +
            `<span class="uc-cap"><span class="uc-t">${t}</span>${s.when ? `<span class="uc-m">${esc(s.when)}</span>` : ''}${place}</span>` +
            '</button></div>'
          );
        })
        .join('');
      return `<li class="uc-day${day === today ? ' is-today' : ''}" style="--n:${n}"><h3 class="uc-dh"><span class="uc-dt">${esc(shortDay(day))}${now}</span></h3><div class="uc-items">${cells}</div></li>`;
    })
    .join('');
  const empty = days.length === 0;
  const also =
    `<li class="uc-also${empty ? ' is-empty' : ''}" style="--n:${5 - (used % 5)}">` +
    '<h3 class="uc-dh"><span class="uc-dt">Fast denne uka</span></h3><div class="uc-also-in">' +
    (empty ? '<p class="uc-none">Ingen spesielle arrangementer denne uka.</p>' : '') +
    `<ul class="uc-also-l">${fridayLine(monday, jummah)}<li>Rahma skole lørdag og søndag står i det faste programmet.</li></ul>` +
    '<a class="uc-up" href="#fast">Se det faste programmet <span aria-hidden="true">↑</span></a></div></li>';
  return `<ol class="uc-week" data-w="${index}" aria-label="${esc(label)}"${index ? ' hidden' : ''}>${cols}${also}</ol>`;
}

/** Fills the week board, its week labels and the dialog's data (window.RZ_EV) on the Arrangementer page. */
export function withWeekBoard(
  html: string,
  events: PublicEvent[] | null,
  now: Date,
  jummah: PrayerSchedule['jummah'] | null,
): string {
  const today = osloDay(now);
  const first = mondayOf(today);
  const list = (events ?? []).map(shown);
  const lastMonday = list.length ? mondayOf(list[list.length - 1].day) : first;
  const span = Math.round((Date.parse(lastMonday) - Date.parse(first)) / (7 * 864e5)) + 1;
  const count = Math.min(MAX_WEEKS, Math.max(MIN_WEEKS, span));
  const mondays = Array.from({ length: count }, (_, k) => addDays(first, 7 * k));

  const boards = mondays.map((monday, k) => {
    const byDay = new Map<string, { s: Shown; i: number }[]>();
    list.forEach((s, i) => {
      const day = s.day < today ? today : s.day; // an event that started earlier and still runs shows today
      if (mondayOf(day) !== monday) return;
      byDay.set(day, [...(byDay.get(day) ?? []), { s, i }]);
    });
    return weekBoard(monday, k, [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)), today, jummah);
  });

  const data = list.map((s) => ({
    n: s.ev.title,
    d: s.day,
    t: s.start || '12:00',
    e: s.end,
    long: longDay(s.day),
    tt: s.when || 'Hele dagen',
    place: s.place,
    desc: '',
    g: '',
    news: false,
  }));
  const L = mondays.map((m) => `Uke ${isoWeek(m)}`);
  const R = mondays.map(weekRange);

  html = replaceOnce(html, /<div class="uc-board">[\s\S]*?<\/div>\s*(?=<nav class="uc-pager")/, `<div class="uc-board">${boards.join('')}</div>\n  `);
  html = replaceOnce(html, /<b data-wl>[^<]*<\/b><span data-wr>[^<]*<\/span>/, `<b data-wl>${esc(L[0])}</b><span data-wr>${esc(R[0])}</span>`);
  html = replaceOnce(html, /<script>window\.RZ_EV=[\s\S]*?<\/script>/, `<script>window.RZ_EV=${scriptJson(data)};</script>`);
  html = replaceOnce(html, /L=\[[^\]]*\], R=\[[^\]]*\]/, `L=${scriptJson(L)}, R=${scriptJson(R)}`);
  if (events === null) {
    html = html.replaceAll('<p class="uc-none">Ingen spesielle arrangementer denne uka.</p>', '<p class="uc-none">Arrangementene kan ikke vises akkurat nå.</p>');
  }
  return html;
}
