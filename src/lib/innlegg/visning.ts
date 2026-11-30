// How posts read on /nyheter: Norwegian dates in Oslo, paragraphs, short excerpts.

const fDato = new Intl.DateTimeFormat('nb-NO', { timeZone: 'Europe/Oslo', day: 'numeric', month: 'long', year: 'numeric' });

/** «1. desember 2026» */
export const datoTekst = (iso: string) => fDato.format(new Date(iso));

/** Blank lines separate paragraphs; a single line break stays inside one. */
export const avsnitt = (tekst: string) =>
  tekst.split(/\n\s*\n/).map((a) => a.trim()).filter(Boolean);

/** At most `maks` characters, cut at a word with an ellipsis. */
export function utdrag(tekst: string, maks: number) {
  const t = tekst.trim().replace(/\s+/g, ' ');
  if (t.length <= maks) return t;
  const kuttet = t.slice(0, maks);
  return `${kuttet.slice(0, kuttet.lastIndexOf(' ')).replace(/[\s,.;:–-]+$/, '')}…`;
}
