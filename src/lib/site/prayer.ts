/** Puts today's prayer times and the Friday prayer into the site pages. */
import type { PrayerName, PrayerSchedule } from '@/types/prayer';
import { esc, replaceOnce } from './html.ts';
import { hijriDate, longDay, osloDay } from './dates.ts';

const ROW_KEYS: Record<string, PrayerName> = { Fajr: 'fajr', Dhuhr: 'dhuhr', Asr: 'asr', Maghrib: 'maghrib', Isha: 'isha' };

/**
 * The Friday times are written as khutbah 13:00 / bønn 13:20 in every template
 * (phone menu, contact list, fixed programme). Only those two phrasings are touched,
 * so Dhuhr's «Iqamah 13:00» never changes.
 */
export function withJummah(html: string, jummah: PrayerSchedule['jummah']): string {
  const k = esc(jummah.khutbah);
  const p = esc(jummah.prayer);
  return html
    .replace(/([Kk]hutbah(?: kl\.)? )13:00/g, `$1${k}`)
    .replace(/(bønn(?: kl\.)? )13:20/g, `$1${p}`)
    .replace(/>13:20<small>/g, `>${p}<small>`);
}

/** The front page's panel: the date line and the five rows (start time, iqamah). */
export function withPrayerPanel(html: string, schedule: PrayerSchedule | null, now: Date): string {
  const today = osloDay(now);
  html = replaceOnce(html, /<p class="p-date">[^<]*<\/p>/, `<p class="p-date">${esc(`${longDay(today)} · ${hijriDate(now)}`)}</p>`);

  if (!schedule) {
    return replaceOnce(
      html,
      /<ol class="p-list"[\s\S]*?<\/ol>/,
      '<p class="p-down" style="margin:18px 0;font-size:17px;line-height:1.5">Bønnetidene kan ikke vises akkurat nå. ' +
        '<a href="/Bonnetider_2026.pdf" style="text-decoration:underline">Se bønnetidene for 2026 (PDF)</a>.</p>',
    );
  }

  return html.replace(/<li data-t="[^"]*" data-n="(\w+)">([\s\S]*?)<\/li>/g, (row, name: string, inner: string) => {
    const key = ROW_KEYS[name];
    if (!key) return row;
    const { time, iqamah } = schedule.prayers[key];
    const t = esc(time);
    const body = inner
      .replace(/<small>Iqamah [^<]*<\/small>/, iqamah ? `<small>Iqamah ${esc(iqamah)}</small>` : '')
      .replace(/<span class="tm">[^<]*<\/span>/, `<span class="tm">${t}</span>`);
    return `<li data-t="${t}" data-n="${name}">${body}</li>`;
  });
}
