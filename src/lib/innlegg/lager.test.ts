// Runs against a real Postgres. Locally:
//   docker run -d --name kryss-pg -e POSTGRES_PASSWORD=test -e POSTGRES_DB=kryss -p 55432:5432 postgres:17-alpine
//   TEST_DATABASE_URL=postgres://postgres:test@localhost:55432/kryss npm test
import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';
import { lagInnleggLager } from './lager.ts';

const url = process.env.TEST_DATABASE_URL;

describe('innlegg store', { skip: url ? false : 'TEST_DATABASE_URL is not set' }, () => {
  const sql = postgres(url ?? '', { onnotice: () => {} });
  const lager = lagInnleggLager(sql);

  before(async () => {
    await sql`drop table if exists innlegg_bilde`;
    await sql`drop table if exists innlegg`;
    await sql.unsafe(await readFile(new URL('../../../db/skjema.sql', import.meta.url), 'utf8'));
  });
  beforeEach(async () => { await sql`truncate innlegg cascade`; });
  after(async () => { await sql.end(); });

  test('a created event reads back with the same fields', async () => {
    const ny = await lager.opprett(
      { type: 'arrangement', tittel: 'Familiekveld', tekst: 'Mat og samvær.', start: '2026-12-05T17:00:00Z', sted: 'Storsalen' },
      'styre@centerrahma.no',
    );
    const lest = await lager.hent(ny.id);
    assert.equal(lest?.tittel, 'Familiekveld');
    assert.equal(lest?.slug, 'familiekveld');
    assert.equal(lest?.start, '2026-12-05T17:00:00.000Z');
    assert.equal(lest?.slutt, null);
    assert.equal(lest?.sted, 'Storsalen');
    assert.equal(lest?.opprettetAv, 'styre@centerrahma.no');
    assert.deepEqual(lest?.kanaler, {});
  });

  test('two posts with the same title get different addresses', async () => {
    const a = await lager.opprett({ type: 'kunngjoring', tittel: 'Eid', tekst: 'a' }, 'x');
    const b = await lager.opprett({ type: 'kunngjoring', tittel: 'Eid', tekst: 'b' }, 'x');
    assert.deepEqual([a.slug, b.slug], ['eid', 'eid-2']);
    assert.equal((await lager.hentSlug('eid-2'))?.tekst, 'b');
  });

  test('the list shows the newest post first', async () => {
    await lager.opprett({ type: 'kunngjoring', tittel: 'Først', tekst: 'a' }, 'x');
    await lager.opprett({ type: 'kunngjoring', tittel: 'Sist', tekst: 'b' }, 'x');
    assert.deepEqual((await lager.liste()).map((i) => i.tittel), ['Sist', 'Først']);
  });

  test('editing changes the text and keeps the address', async () => {
    const ny = await lager.opprett({ type: 'kunngjoring', tittel: 'Dugnad', tekst: 'lørdag' }, 'x');
    await lager.oppdater(ny.id, { type: 'kunngjoring', tittel: 'Dugnad flyttet', tekst: 'søndag' });
    const lest = await lager.hent(ny.id);
    assert.deepEqual([lest?.tittel, lest?.tekst, lest?.slug], ['Dugnad flyttet', 'søndag', 'dugnad']);
  });

  test('a deleted post is gone', async () => {
    const ny = await lager.opprett({ type: 'kunngjoring', tittel: 'Borte', tekst: 'a' }, 'x');
    assert.equal(await lager.slett(ny.id), true);
    assert.equal(await lager.hent(ny.id), null);
    assert.equal(await lager.slett(ny.id), false);
  });

  test('a new post is a draft and never shows on the public list', async () => {
    const ny = await lager.opprett({ type: 'kunngjoring', tittel: 'Utkast', tekst: 'a' }, 'x');
    assert.equal(ny.publisert, null);
    assert.deepEqual(await lager.publiserte('kunngjoring'), []);
    assert.equal(await lager.hentPublisert('utkast'), null);
  });

  test('a published post shows on the public list for its type, newest first', async () => {
    const a = await lager.opprett({ type: 'kunngjoring', tittel: 'Eldst', tekst: 'a' }, 'x');
    const b = await lager.opprett({ type: 'kunngjoring', tittel: 'Nyest', tekst: 'b' }, 'x');
    const c = await lager.opprett({ type: 'arrangement', tittel: 'Kveld', tekst: 'c', start: '2026-12-05T17:00:00Z' }, 'x');
    for (const i of [a, b, c]) await lager.publiser(i.id);
    assert.deepEqual((await lager.publiserte('kunngjoring')).map((i) => i.tittel), ['Nyest', 'Eldst']);
    assert.deepEqual((await lager.publiserte('arrangement')).map((i) => i.tittel), ['Kveld']);
    assert.equal((await lager.hentPublisert('nyest'))?.tekst, 'b');
  });

  test('publishing twice keeps the first publishing time', async () => {
    const ny = await lager.opprett({ type: 'kunngjoring', tittel: 'To ganger', tekst: 'a' }, 'x');
    const forst = await lager.publiser(ny.id);
    const igjen = await lager.publiser(ny.id);
    assert.ok(forst?.publisert);
    assert.equal(igjen?.publisert, forst?.publisert);
  });

  test('the public list can be limited', async () => {
    for (const t of ['En', 'To', 'Tre']) await lager.publiser((await lager.opprett({ type: 'kunngjoring', tittel: t, tekst: 'a' }, 'x')).id);
    assert.equal((await lager.publiserte('kunngjoring', 2)).length, 2);
  });

  test('a post has no picture until one is stored, and loses it when removed', async () => {
    const ny = await lager.opprett({ type: 'kunngjoring', tittel: 'Med bilde', tekst: 'a' }, 'x');
    assert.equal(ny.harBilde, false);
    assert.equal(await lager.hentBilde(ny.id), null);
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
    await lager.settBilde(ny.id, jpeg);
    assert.equal((await lager.hent(ny.id))?.harBilde, true);
    assert.deepEqual(await lager.hentBilde(ny.id), jpeg);
    await lager.fjernBilde(ny.id);
    assert.equal((await lager.hent(ny.id))?.harBilde, false);
  });

  test('storing a picture counts as an edit, so caches of the old picture are passed by', async () => {
    const ny = await lager.opprett({ type: 'kunngjoring', tittel: 'Nytt bilde', tekst: 'a' }, 'x');
    await new Promise((r) => setTimeout(r, 5));
    await lager.settBilde(ny.id, Buffer.from([1]));
    assert.notEqual((await lager.hent(ny.id))?.oppdatert, ny.oppdatert);
  });

  test('deleting a post deletes its picture', async () => {
    const ny = await lager.opprett({ type: 'kunngjoring', tittel: 'Slettes', tekst: 'a' }, 'x');
    await lager.settBilde(ny.id, Buffer.from([1]));
    await lager.slett(ny.id);
    assert.equal(await lager.hentBilde(ny.id), null);
  });

  test('the channel status is stored and read back', async () => {
    const ny = await lager.opprett({ type: 'kunngjoring', tittel: 'Kanaler', tekst: 'a' }, 'x');
    const kanaler = { nettside: { tilstand: 'publisert', tid: 'a' }, facebook: { tilstand: 'feilet', feil: 'Token', tid: 'b' } };
    await lager.settKanaler(ny.id, kanaler);
    assert.deepEqual((await lager.hent(ny.id))?.kanaler, kanaler);
  });

  test('an id that is not a uuid finds nothing instead of throwing', async () => {
    assert.equal(await lager.hent('123'), null);
  });
});
