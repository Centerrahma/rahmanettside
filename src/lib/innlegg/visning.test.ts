import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avsnitt, datoTekst, utdrag } from './visning.ts';

test('the date reads in Norwegian, in Oslo', () => {
  assert.equal(datoTekst('2026-11-30T23:30:00Z'), '1. desember 2026');
});

test('blank lines split the text into paragraphs; single line breaks stay inside one', () => {
  assert.deepEqual(avsnitt('Første linje\nsamme avsnitt\n\n\nAndre avsnitt  '), ['Første linje\nsamme avsnitt', 'Andre avsnitt']);
});

test('the excerpt stops at a word with an ellipsis, and short text is left alone', () => {
  assert.equal(utdrag('Kort tekst.', 50), 'Kort tekst.');
  assert.equal(utdrag('Dette er en lang tekst om dugnaden på lørdag', 20), 'Dette er en lang…');
});
