/** Builds the noticeboard (front page) and the poster row (Arrangementer) from the SharePoint events. */
import type { PublicEvent } from '../arrangementer.ts';
import { esc, replaceOnce, scriptJson } from './html.ts';
import { dayMonth, longDay, osloDay, osloIso, osloTime, shortDay } from './dates.ts';

const HOME = 'Tvetenveien 152A';
const FRONT_LIMIT = 6;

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
    '<image href="/img/rahma-logo-hvit-438.webp" x="195" y="26" width="210" height="288" preserveAspectRatio="xMidYMid meet"/>\n' +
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

/* ---------- Arrangementer: one row with every upcoming event ---------- */

function rowItem(s: Shown, i: number, today: string): string {
  const day = s.day < today ? today : s.day; // an event that started earlier and still runs shows today
  const t = esc(s.ev.title);
  const now = day === today ? '<span class="uc-now"> · i dag</span>' : '';
  const place = s.place !== HOME ? `<span class="uc-pl">${esc(s.place)}</span>` : '';
  return (
    `<li class="uc-day${day === today ? ' is-today' : ''}">` +
    `<h2 class="uc-dh"><span class="uc-dt">${esc(shortDay(day))}${now}</span></h2>` +
    `<button type="button" class="uc-ev" data-show="${i}" aria-label="${t}${s.when ? `, ${esc(s.when)}` : ''}. Se plakaten stor">` +
    `<span class="uc-pst">${picture(s)}<span class="uc-zoom" aria-hidden="true">Se stor</span></span>` +
    `<span class="uc-cap"><span class="uc-t">${t}</span>${s.when ? `<span class="uc-m">${esc(s.when)}</span>` : ''}${place}</span>` +
    '</button></li>'
  );
}

/** Fills the row of posters and the dialog's data (window.RZ_EV) on the Arrangementer page. */
export function withEventRow(html: string, events: PublicEvent[] | null, now: Date): string {
  const today = osloDay(now);
  const list = (events ?? []).map(shown);
  const data = list.map((s) => ({
    n: s.ev.title,
    d: s.day,
    t: s.start || '12:00',
    e: s.end,
    long: longDay(s.day),
    tt: s.when || 'Hele dagen',
    place: s.place,
    desc: '',
  }));
  const none = events === null ? 'Arrangementene kan ikke vises akkurat nå.' : 'Ingen kommende arrangementer akkurat nå.';

  html = replaceOnce(html, /(<ol class="uc-row"[^>]*>)[\s\S]*?(<\/ol>)/, (_m, open: string, close: string) =>
    list.length ? `${open}${list.map((s, i) => rowItem(s, i, today)).join('')}${close}` : `<p class="uc-none">${none}</p>`,
  );
  return replaceOnce(html, /<script>window\.RZ_EV=[\s\S]*?<\/script>/, () => `<script>window.RZ_EV=${scriptJson(data)};</script>`);
}

/** Tells search engines about the same events the page shows (schema.org Event). */
export function withEventsLd(html: string, events: PublicEvent[] | null, site: string): string {
  if (!events?.length) return html;
  const graph = events.map((ev) => {
    const s = shown(ev);
    const atHome = s.place.startsWith('Tvetenveien 152');
    return {
      '@type': 'Event',
      name: ev.title,
      startDate: s.start ? osloIso(ev.start) : s.day,
      ...(s.start && ev.end ? { endDate: osloIso(ev.end) } : {}),
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: atHome
        ? {
            '@type': 'Place',
            name: 'Center Rahma',
            address: { '@type': 'PostalAddress', streetAddress: HOME, addressLocality: 'Oslo', postalCode: '0671', addressCountry: 'NO' },
          }
        : { '@type': 'Place', name: s.place, address: s.place },
      ...(ev.image ? { image: new URL(ev.image, site).href } : {}),
      organizer: { '@type': 'Organization', name: 'Center Rahma', url: site },
      url: `${site}/arrangementer`,
    };
  });
  const tag = `<script type="application/ld+json">${scriptJson({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
  return replaceOnce(html, /<\/head>/, () => `${tag}\n</head>`);
}
