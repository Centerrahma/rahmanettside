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
    await sql.unsafe(await readFile(new URL('../../../db/skjema.sql', import.meta.url), 'utf8'));
  });
  beforeEach(async () => { await sql`truncate innlegg`; });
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

  test('an id that is not a uuid finds nothing instead of throwing', async () => {
    assert.equal(await lager.hent('123'), null);
  });
});
