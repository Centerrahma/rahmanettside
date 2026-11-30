// The board types times as Oslo wall-clock time ("2026-12-05T17:00" from <input type="datetime-local">).
// The server turns them into instants itself, so a phone set to another time zone still gives the
// right hour, and turns them back for the edit form.

const OSLO = 'Europe/Oslo';
const fDeler = new Intl.DateTimeFormat('en-CA', {
  timeZone: OSLO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function deler(ms: number) {
  const d = Object.fromEntries(fDeler.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  return { y: +d.year, mo: +d.month, d: +d.day, h: +d.hour, mi: +d.minute };
}

/** How far Oslo is ahead of UTC at an instant, in ms (one or two hours). */
function forskyvning(ms: number) {
  const p = deler(ms);
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - Math.floor(ms / 60_000) * 60_000;
}

/** «2026-12-05T17:00» in Oslo → ISO instant; null when it is not a real date and time. */
export function osloLokalTilIso(lokal: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(lokal);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const somUtc = Date.UTC(y, mo - 1, d, h, mi);
  const tilbake = new Date(somUtc);
  if (tilbake.getUTCMonth() !== mo - 1 || tilbake.getUTCDate() !== d || h > 23 || mi > 59) return null;
  // Take the offset at the guess, then again at the result, so a time near a clock change settles.
  let ms = somUtc - forskyvning(somUtc);
  ms = somUtc - forskyvning(ms);
  return new Date(ms).toISOString();
}

/** ISO instant → «2026-12-05T17:00» in Oslo, for <input type="datetime-local">. */
export function isoTilOsloLokal(iso: string): string {
  const p = deler(Date.parse(iso));
  const to = (n: number) => String(n).padStart(2, '0');
  return `${p.y}-${to(p.mo)}-${to(p.d)}T${to(p.h)}:${to(p.mi)}`;
}
