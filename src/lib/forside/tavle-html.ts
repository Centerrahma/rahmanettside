// The posters on the /test board as HTML, in the same markup as the hand-made ones they replace,
// so the page's own CSS and script (drag-scroll, «Vis stor») work on them unchanged.
// Every value is escaped: titles and text come from the board's form.
import type { Oppslag } from './tavle.ts';

const TEGN: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => TEGN[c]);

// A SharePoint event without a picture: the board's green with the title, no image to fetch.
const PLAKAT_STIL = 'display:flex;align-items:flex-end;width:100%;height:100%;padding:12%;box-sizing:border-box;'
  + 'background:#062a23;color:#fff;font-family:Newsreader,Georgia,serif;font-size:clamp(20px,2.2vw,30px);line-height:1.1;text-align:left';

function plakat(o: Oppslag) {
  return o.bilde
    ? `<img src="${esc(o.bilde)}" alt="Plakat: ${esc(o.tittel)}" decoding="async" draggable="false">`
    : `<span class="a9-plakat" role="img" aria-label="Plakat: ${esc(o.tittel)}" style="${PLAKAT_STIL}"><span>${esc(o.tittel)}</span></span>`;
}

export function tavleHtml(oppslag: Oppslag[]): string {
  return oppslag.map((o) => `
        <article class="a9-item" data-href="${esc(o.lenke)}">
          <p class="a9-tab"><span class="a9-pin" aria-hidden="true"></span><span class="a9-tab-t">${esc(o.fane)}</span></p>
          <button type="button" class="pst a9-pst" aria-label="Vis plakaten stor: ${esc(o.tittel)}, ${esc(o.fane)}" draggable="false">${plakat(o)}<span class="a9-zoom" aria-hidden="true">Vis stor →</span></button>
          <h3 class="a9-t">${esc(o.tittel)}</h3>
          <p class="a9-m">${esc(o.meta)}</p>
        </article>`).join('');
}

const START = '<!--TAVLE-START-->';
const OPPSLAG = '<!--TAVLE-OPPSLAG-->';
const SLUTT = '<!--TAVLE-SLUTT-->';

/**
 * The /test page with real posters on the board. With none, the whole section goes. A template
 * missing its markers throws, so the page never quietly shows the old hand-made posters.
 */
export function settInnTavle(mal: string, oppslag: Oppslag[]): string {
  const a = mal.indexOf(START);
  const p = mal.indexOf(OPPSLAG);
  const b = mal.indexOf(SLUTT);
  if (a < 0 || p < a || b < p) throw new Error('Malen for /test mangler TAVLE-markørene.');
  const før = mal.slice(0, a);
  const etter = mal.slice(b + SLUTT.length);
  if (oppslag.length === 0) return før + etter;
  return før + mal.slice(a + START.length, p) + tavleHtml(oppslag) + mal.slice(p + OPPSLAG.length, b) + etter;
}
