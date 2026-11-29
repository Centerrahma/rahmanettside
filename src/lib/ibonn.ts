import type { PrayerSchedule } from '@/types/prayer';
import { addDays, osloDay } from './kalender.ts';

const BASE_URL = 'https://api.xn--ibnn-hra.no/api/public/v1';
/** Shown when iBønn gives no jummah we can read — same as when nothing loads. */
const UNKNOWN_JUMMAH = { khutbah: '—', prayer: '—' };

/**
 * iBønn allows 2 000 calls an hour per key, and every open homepage tab polls
 * /api/prayer-times once a minute. Caching per server instance bounds upstream
 * calls by time instead of by visitors. Failures are not cached.
 */
const TIMES_TTL_MS = 2 * 60_000;
const MOSQUE_TTL_MS = 60 * 60_000;

type Time = string | null | undefined;

interface IbonnDay {
  date: string;
  salah: { fajr: string; sunrise?: string; dhuhr: string; asr: string; maghrib: string; isha: string };
  jamat?: { fajr?: Time; dhuhr?: Time; asr?: Time; maghrib?: Time; isha?: Time } | null;
}

interface IbonnPrayerTimes {
  days?: IbonnDay[];
}

const cache = new Map<string, { at: number; value: Promise<unknown> }>();

/** For tests. */
export function clearIbonnCache() {
  cache.clear();
}

function get(path: string, apiKey: string, ttlMs: number): Promise<unknown> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value;
  const value = (async () => {
    const res = await fetch(`${BASE_URL}${path}`, {
      headers: { 'X-Api-Key': apiKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`[PrayerTimes] iBønn ${path} returned status ${res.status}`);
    return res.json();
  })();
  cache.set(path, { at: Date.now(), value });
  value.catch(() => cache.delete(path));
  return value;
}

const clean = (t: Time) => t?.trim() || undefined;

/**
 * Fetches today's and tomorrow's prayer times from iBønn, plus jummah from the
 * mosque info. Failures must never become published sample times.
 */
export async function fetchPrayerTimes(): Promise<PrayerSchedule> {
  const apiKey = process.env.IBONN_API_KEY || '';
  if (!apiKey) throw new Error('[PrayerTimes] iBønn not configured');

  // The server runs in UTC, which is a day behind Oslo after midnight here.
  const today = osloDay(new Date());
  const tomorrow = addDays(today, 1);

  const [times, mosque] = await Promise.all([
    get(`/prayer-times?from=${today}&to=${tomorrow}`, apiKey, TIMES_TTL_MS) as Promise<IbonnPrayerTimes>,
    // Jummah is a nice-to-have; a failure here must not hide the daily times.
    get('/mosque', apiKey, MOSQUE_TTL_MS).catch((err) => {
      console.error('[PrayerTimes] Could not read iBønn mosque info:', err);
      return null;
    }),
  ]);

  const day = times.days?.find((d) => d.date === today);
  if (!day) throw new Error(`[PrayerTimes] No schedule for ${today}`);
  const next = times.days?.find((d) => d.date === tomorrow);
  const { salah } = day;
  const jamat = day.jamat ?? {};

  return {
    date: today,
    prayers: {
      fajr: { time: salah.fajr.trim(), iqamah: clean(jamat.fajr) },
      dhuhr: { time: salah.dhuhr.trim(), iqamah: clean(jamat.dhuhr) },
      asr: { time: salah.asr.trim(), iqamah: clean(jamat.asr) },
      maghrib: { time: salah.maghrib.trim(), iqamah: clean(jamat.maghrib) },
      isha: { time: salah.isha.trim(), iqamah: clean(jamat.isha) },
    },
    jummah: readJummah(mosque, today),
    tomorrowFajr: clean(next?.salah.fajr),
  };
}

/** iBønn gives one jummah time, the khutbah. The prayer follows this many minutes later. */
const KHUTBAH_TO_PRAYER_MIN = 20;

interface JummahEntry {
  time?: string | null;
  /** Day-month, e.g. "21-11". The period may wrap the new year. */
  from?: string | null;
  to?: string | null;
}

/** "21-11" → 1121, so day-month strings compare in calendar order. */
const dayMonth = (dm: string) => {
  const [d, m] = dm.split('-').map(Number);
  return m * 100 + d;
};

const HHMM = /^(\d{1,2}):(\d{2})$/;

/**
 * Reads the jummah time whose from–to period covers today (Oslo, YYYY-MM-DD).
 * No matching period shows a dash rather than a guessed time.
 */
export function readJummah(mosque: unknown, today: string): PrayerSchedule['jummah'] {
  const list = (mosque as { jummah?: JummahEntry[] } | null)?.jummah;
  if (!Array.isArray(list)) return UNKNOWN_JUMMAH;
  const [, mm, dd] = today.split('-');
  const now = Number(mm) * 100 + Number(dd);
  const entry = list.find((e) => {
    if (!e.from || !e.to) return true;
    const from = dayMonth(e.from);
    const to = dayMonth(e.to);
    return from <= to ? now >= from && now <= to : now >= from || now <= to;
  });
  const match = entry?.time?.trim().match(HHMM);
  if (!match) return UNKNOWN_JUMMAH;
  const start = Number(match[1]) * 60 + Number(match[2]) + KHUTBAH_TO_PRAYER_MIN;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    khutbah: `${pad(Number(match[1]))}:${match[2]}`,
    prayer: `${pad(Math.floor(start / 60) % 24)}:${pad(start % 60)}`,
  };
}
