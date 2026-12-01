import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aktiveKanaler, gjenstar, lesKanaler, medResultat } from './status.ts';

test('the website is always a channel; Facebook and Instagram only once their settings exist', () => {
  assert.deepEqual(aktiveKanaler({}), ['nettside']);
  assert.deepEqual(aktiveKanaler({ META_PAGE_ID: '1', META_SYSTEM_TOKEN: 't' }), ['nettside', 'facebook']);
  assert.deepEqual(
    aktiveKanaler({ META_PAGE_ID: '1', META_SYSTEM_TOKEN: 't', META_IG_USER_ID: '2' }),
    ['nettside', 'facebook', 'instagram'],
  );
  assert.deepEqual(aktiveKanaler({ META_IG_USER_ID: '2' }), ['nettside']); // no token, nothing to post with
});

test('only channels not yet published are sent again, so nothing is posted twice', () => {
  const kanaler = {
    nettside: { tilstand: 'publisert', tid: '2026-12-01T10:00:00Z' },
    facebook: { tilstand: 'feilet', feil: 'Token utløpt', tid: '2026-12-01T10:00:01Z' },
  } as const;
  assert.deepEqual(gjenstar(kanaler, ['nettside', 'facebook', 'instagram']), ['facebook', 'instagram']);
});

test('a result is recorded per channel without touching the others', () => {
  const før = { nettside: { tilstand: 'publisert' as const, tid: 'a' } };
  const etter = medResultat(før, 'facebook', { ok: true, eksternId: '123_456' }, 'b');
  assert.deepEqual(etter, {
    nettside: { tilstand: 'publisert', tid: 'a' },
    facebook: { tilstand: 'publisert', eksternId: '123_456', tid: 'b' },
  });
  const feilet = medResultat(etter, 'instagram', { ok: false, feil: 'Bildet har feil form' }, 'c');
  assert.deepEqual(feilet.instagram, { tilstand: 'feilet', feil: 'Bildet har feil form', tid: 'c' });
});

test('whatever is stored is read safely; unknown or broken entries are dropped', () => {
  assert.deepEqual(lesKanaler({ nettside: { tilstand: 'publisert', tid: 'a' }, tull: 1, facebook: { tilstand: 'rar' } }), {
    nettside: { tilstand: 'publisert', tid: 'a' },
  });
  assert.deepEqual(lesKanaler(null), {});
});

test('an uncertain channel (cut off mid-publish) is not sent again unless asked to', () => {
  const kanaler = { facebook: { tilstand: 'usikker', feil: 'Tidsavbrudd', tid: 'a' } } as const;
  assert.deepEqual(gjenstar(kanaler, ['nettside', 'facebook']), ['nettside']);
  assert.deepEqual(gjenstar(kanaler, ['nettside', 'facebook'], { medUsikre: true }), ['nettside', 'facebook']);
  assert.deepEqual(medResultat({}, 'facebook', { ok: false, feil: 'x', usikker: true }, 't'), { facebook: { tilstand: 'usikker', feil: 'x', tid: 't' } });
  assert.deepEqual(lesKanaler({ instagram: { tilstand: 'usikker', feil: 'y', tid: 'b' } }), { instagram: { tilstand: 'usikker', feil: 'y', tid: 'b' } });
});
