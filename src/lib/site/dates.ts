/** Norwegian date wording for the site pages, always in Oslo time. */
import { osloDay, addDays, mondayOf, noonUtc, weekday } from '../kalender.ts';

const TZ = 'Europe/Oslo';
const MONTHS = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
const DAYS = ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'];

const fTime = new Intl.DateTimeFormat('nb-NO', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fHijri = new Intl.DateTimeFormat('nb-NO-u-ca-islamic-umalqura', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' });

const parts = (key: string) => {
  const [, m, d] = key.split('-').map(Number);
  return { d, m: m - 1, wd: weekday(key) };
};

/** "Lørdag 5. desember" */
export const longDay = (key: string) => {
  const { d, m, wd } = parts(key);
  return `${DAYS[wd]} ${d}. ${MONTHS[m]}`;
};

/** "Lør 5. des" */
export const shortDay = (key: string) => {
  const { d, m, wd } = parts(key);
  return `${DAYS[wd].slice(0, 3)} ${d}. ${MONTHS[m].slice(0, 3)}`;
};

/** "5. desember" */
export const dayMonth = (key: string) => {
  const { d, m } = parts(key);
  return `${d}. ${MONTHS[m]}`;
};

/** "17:00" in Oslo time. */
export const osloTime = (iso: string) => fTime.format(new Date(iso));

/** "25. jumada II 1448" */
export const hijriDate = (at: Date) => fHijri.format(at).replace(/\s*AH$/, '');

/** ISO 8601 week number of a YYYY-MM-DD key. */
export function isoWeek(key: string): number {
  const thursday = noonUtc(addDays(mondayOf(key), 3));
  const jan1 = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  return Math.floor((thursday.getTime() - jan1) / 864e5 / 7) + 1;
}

/** "30. november – 6. desember", or "7.–13. desember" inside one month. */
export function weekRange(monday: string): string {
  const sunday = addDays(monday, 6);
  const a = parts(monday);
  const b = parts(sunday);
  return a.m === b.m ? `${a.d}.–${b.d}. ${MONTHS[b.m]}` : `${a.d}. ${MONTHS[a.m]} – ${b.d}. ${MONTHS[b.m]}`;
}

export { osloDay, addDays, mondayOf };
