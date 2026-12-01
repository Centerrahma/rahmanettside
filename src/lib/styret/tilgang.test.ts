import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bekreftetEpost, harTilgang, MOSKEENS_TENANT, PERSONLIG_MS_TENANT } from './tilgang.ts';

const liste = { STYRET_TILGANG: ' Leder@Example.com , post@centerrahma.no,, ' };

test('the access list ignores case and spaces', () => {
  assert.equal(harTilgang('leder@example.com', liste), true);
  assert.equal(harTilgang('LEDER@EXAMPLE.COM', liste), true);
  assert.equal(harTilgang(' post@centerrahma.no ', liste), true);
  assert.equal(harTilgang('annen@example.com', liste), false);
});

test('an empty or missing list lets nobody in', () => {
  assert.equal(harTilgang('leder@example.com', {}), false);
  assert.equal(harTilgang('leder@example.com', { STYRET_TILGANG: '' }), false);
  assert.equal(harTilgang('', { STYRET_TILGANG: ' , ' }), false);
  assert.equal(harTilgang(null, liste), false);
});

test('Google counts only an address Google has verified', () => {
  assert.equal(bekreftetEpost('google', { email: 'Leder@Example.com', email_verified: true }), 'leder@example.com');
  assert.equal(bekreftetEpost('google', { email: 'leder@example.com', email_verified: false }), null);
  assert.equal(bekreftetEpost('google', { email: 'leder@example.com' }), null);
  assert.equal(bekreftetEpost('google', { email_verified: true }), null);
});

test('Microsoft counts work accounts only from the mosque\'s own tenant', () => {
  assert.equal(bekreftetEpost('microsoft-entra-id', { tid: MOSKEENS_TENANT, email: 'Post@centerrahma.no' }), 'post@centerrahma.no');
  // no email claim: the sign-in name of the mosque's account
  assert.equal(bekreftetEpost('microsoft-entra-id', { tid: MOSKEENS_TENANT, preferred_username: 'post@centerrahma.no' }), 'post@centerrahma.no');
  // another organisation's admin can type any address into its own users: never trusted
  assert.equal(bekreftetEpost('microsoft-entra-id', { tid: '9cd80435-793b-4f48-844b-6b3f37d1c1f3', email: 'post@centerrahma.no' }), null);
  assert.equal(bekreftetEpost('microsoft-entra-id', { email: 'post@centerrahma.no' }), null);
});

test('a personal Microsoft account counts only for Microsoft\'s own address domains', () => {
  assert.equal(bekreftetEpost('microsoft-entra-id', { tid: PERSONLIG_MS_TENANT, email: 'styre@hotmail.com' }), 'styre@hotmail.com');
  assert.equal(bekreftetEpost('microsoft-entra-id', { tid: PERSONLIG_MS_TENANT, email: 'styre@outlook.no' }), 'styre@outlook.no');
  assert.equal(bekreftetEpost('microsoft-entra-id', { tid: PERSONLIG_MS_TENANT, email: 'styre@live.no' }), 'styre@live.no');
  // a Gmail address on the list can only be reached through Google
  assert.equal(bekreftetEpost('microsoft-entra-id', { tid: PERSONLIG_MS_TENANT, email: 'leder@gmail.com' }), null);
  assert.equal(bekreftetEpost('microsoft-entra-id', { tid: PERSONLIG_MS_TENANT, email: 'post@centerrahma.no' }), null);
});

test('an unknown provider counts nobody', () => {
  assert.equal(bekreftetEpost('github', { email: 'leder@example.com', email_verified: true }), null);
  assert.equal(bekreftetEpost(undefined, undefined), null);
});
