import { test, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const originalFetch = globalThis.fetch;
const originalKey = process.env.IBONN_API_KEY;
process.env.IBONN_API_KEY = 'test-key';
const { fetchPrayerTimes, clearIbonnCache } = await import('./ibonn.ts');
beforeEach(() => clearIbonnCache());
after(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.IBONN_API_KEY;
  else process.env.IBONN_API_KEY = originalKey;
});

const day = (date: string, fajr = ' 06:51\n') => ({
  date, hijriDate: '1-5-1448',
  salah: { fajr, sunrise: '08:00', dhuhr: '12:12', asr: '14:22', maghrib: '16:45', isha: '18:15' },
  jamat: { fajr: '07:01', dhuhr: '14:00', asr: '14:32', maghrib: null, isha: '18:25' },
});

/** Routes /prayer-times and /mosque, recording every request. */
function serve(days: ReturnType<typeof day>[], mosque: unknown = {}) {
  const calls: { url: string; key: string | null }[] = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    calls.push({ url, key: new Headers(init?.headers).get('X-Api-Key') });
    return Response.json(url.includes('/mosque') ? mosque : { mosque: 'Center Rahma', days });
  };
  return calls;
}

test('upstream failures are rejected instead of returning sample prayer times', async () => {
  globalThis.fetch = async () => new Response('', { status: 503 });
  await assert.rejects(fetchPrayerTimes(), /503/);
});

test('sends the key and asks for today and tomorrow in Oslo', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-24T22:30:00Z') });
  const calls = serve([day('2026-10-25'), day('2026-10-26', '05:53')]);
  const schedule = await fetchPrayerTimes();
  const times = calls.find((c) => c.url.includes('/prayer-times'));
  assert.match(times!.url, /from=2026-10-25&to=2026-10-26/);
  assert.ok(calls.every((c) => c.key === 'test-key'));
  assert.equal(schedule.date, '2026-10-25');
  assert.equal(schedule.prayers.fajr.time, '06:51');
  assert.equal(schedule.prayers.fajr.iqamah, '07:01');
  assert.equal(schedule.prayers.maghrib.iqamah, undefined);
  assert.equal(schedule.tomorrowFajr, '05:53');
});

test('missing today is rejected instead of relabelling another day as today', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-25T12:00:00Z') });
  serve([day('2026-01-01')]);
  await assert.rejects(fetchPrayerTimes(), /2026-10-25/);
});

test('a failing mosque endpoint keeps the daily times', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-25T12:00:00Z') });
  globalThis.fetch = async (input) =>
    String(input).includes('/mosque')
      ? new Response('', { status: 500 })
      : Response.json({ days: [day('2026-10-25')] });
  const schedule = await fetchPrayerTimes();
  assert.equal(schedule.prayers.isha.time, '18:15');
  assert.deepEqual(schedule.jummah, { khutbah: '—', prayer: '—' });
});

test('jummah takes the period covering today; the prayer is 20 min after the khutbah', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-11-29T12:00:00Z') });
  serve([day('2026-11-29')], {
    jummah: [
      { time: '13:30', info: null, from: '22-12', to: '20-11' },
      { time: '13:00', info: null, from: '21-11', to: '21-12' },
    ],
  });
  assert.deepEqual((await fetchPrayerTimes()).jummah, { khutbah: '13:00', prayer: '13:20' });
});

test('a jummah period that wraps the new year matches in January', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2027-01-08T12:00:00Z') });
  serve([day('2027-01-08')], { jummah: [{ time: '12:45', from: '22-12', to: '20-02' }] });
  assert.deepEqual((await fetchPrayerTimes()).jummah, { khutbah: '12:45', prayer: '13:05' });
});

test('no jummah period for today shows a dash', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2027-01-08T12:00:00Z') });
  serve([day('2027-01-08')], { jummah: [{ time: '13:00', from: '21-11', to: '21-12' }] });
  assert.deepEqual((await fetchPrayerTimes()).jummah, { khutbah: '—', prayer: '—' });
});

test('an unrecognised jummah shape shows a dash, not invented times', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-25T12:00:00Z') });
  serve([day('2026-10-25')], { name: 'Center Rahma' });
  assert.deepEqual((await fetchPrayerTimes()).jummah, { khutbah: '—', prayer: '—' });
});

test('repeat requests within the cache window reach iBønn once per endpoint', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-25T12:00:00Z') });
  const calls = serve([day('2026-10-25')]);
  await fetchPrayerTimes();
  await fetchPrayerTimes();
  assert.equal(calls.length, 2);
  t.mock.timers.tick(3 * 60_000);
  await fetchPrayerTimes();
  assert.equal(calls.filter((c) => c.url.includes('/prayer-times')).length, 2);
  assert.equal(calls.filter((c) => c.url.includes('/mosque')).length, 1);
});

test('a failed request is not cached', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-10-25T12:00:00Z') });
  globalThis.fetch = async () => new Response('', { status: 503 });
  await assert.rejects(fetchPrayerTimes(), /503/);
  serve([day('2026-10-25')]);
  assert.equal((await fetchPrayerTimes()).prayers.fajr.time, '06:51');
});

test('missing configuration fails explicitly', async () => {
  delete process.env.IBONN_API_KEY;
  await assert.rejects(fetchPrayerTimes(), /not configured/);
});
