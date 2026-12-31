/** Norwegian date wording for the site pages, always in Oslo time. */
import { osloDay, weekday } from '../kalender.ts';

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

/** "2027-01-03T16:00:00+01:00": the same moment written with Oslo's own clock and offset. */
export function osloIso(iso: string): string {
  const at = new Date(iso);
  const [h, m] = fTime.format(at).split(':').map(Number);
  const utcMinutes = at.getUTCHours() * 60 + at.getUTCMinutes();
  const offset = (h * 60 + m - utcMinutes + 1440) % 1440; // Oslo is 60 or 120 minutes ahead
  return `${new Date(at.getTime() + offset * 60000).toISOString().slice(0, 19)}+0${offset / 60}:00`;
}

/** "25. jumada II 1448" */
export const hijriDate = (at: Date) => fHijri.format(at).replace(/\s*AH$/, '');

export { osloDay };
