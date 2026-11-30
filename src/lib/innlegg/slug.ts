// The readable part of a post's address, /nyheter/<slug>.

const MAKS = 60;
const BOKSTAVER: Record<string, string> = { æ: 'ae', ø: 'o', å: 'a' };

/** Lowercase ASCII words joined by hyphens; titles with no Latin letters get "innlegg". */
export function lagSlug(tittel: string): string {
  const ord = tittel
    .toLowerCase()
    .replace(/[æøå]/g, (c) => BOKSTAVER[c])
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

  let slug = '';
  for (const o of ord) {
    const neste = slug ? `${slug}-${o}` : o;
    if (neste.length > MAKS) break;
    slug = neste;
  }
  return slug || ord[0]?.slice(0, MAKS) || 'innlegg';
}

/** The slug itself when free, otherwise slug-2, slug-3 and so on. */
export function unikSlug(slug: string, tatt: Set<string>): string {
  if (!tatt.has(slug)) return slug;
  let n = 2;
  while (tatt.has(`${slug}-${n}`)) n++;
  return `${slug}-${n}`;
}
