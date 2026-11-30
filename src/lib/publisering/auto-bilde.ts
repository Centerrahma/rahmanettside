// The picture for a post without one, drawn like the posters on the /test front page
// (public/test/index.html): white edge, deep green field, the white logo and CENTER RAHMA over a
// white rule with «Moské og læringssenter» under it, then the title and, for an event, the day and
// a large time. No label and no stars: the user
// asked for the logo instead of the star band, and said the reader knows a notice when they see one.
// 1080×1350 JPEG: Instagram's tallest shape (4:5); the /test posters are a little taller, and the
// board fits the picture into them.
// Plain createElement instead of JSX so `node --test` can run it without a build.
// The logo and fonts are read from disk at request time; next.config.ts traces them into the route.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createElement as h, type CSSProperties, type ReactNode } from 'react';
import { ImageResponse } from 'next/og.js';
import sharp from 'sharp';
import type { InnleggInput } from '../innlegg/modell.ts';
import { bildeTekst } from './auto-bilde-tekst.ts';

export const BREDDE = 1080;
export const HOYDE = 1350;

const GRONN = '#062a23';
const HVIT = '#ffffff';
const DEMPET = 'rgba(255, 255, 255, 0.78)';

// The site's fonts as woff (satori reads woff, not woff2), Latin subset with æøå.
const FONT_FILER = [
  { name: 'Newsreader', weight: 500, fil: '@fontsource/newsreader/files/newsreader-latin-500-normal.woff' },
  { name: 'Inter', weight: 400, fil: '@fontsource/inter/files/inter-latin-400-normal.woff' },
  { name: 'Inter', weight: 500, fil: '@fontsource/inter/files/inter-latin-500-normal.woff' },
  { name: 'Inter', weight: 600, fil: '@fontsource/inter/files/inter-latin-600-normal.woff' },
  { name: 'Inter', weight: 700, fil: '@fontsource/inter/files/inter-latin-700-normal.woff' },
] as const;

type Font = { name: string; weight: 400 | 500 | 600 | 700; style: 'normal'; data: Buffer };
let fonter: Promise<Font[]> | undefined;
export const lastFonter = () =>
  (fonter ??= Promise.all(
    FONT_FILER.map(async ({ name, weight, fil }) => ({
      name, weight, style: 'normal' as const,
      data: await readFile(path.join(process.cwd(), 'node_modules', fil)),
    })),
  ));

// The white logo, left of CENTER RAHMA in the top row. It is laid on with sharp after
// satori has drawn the poster: satori's image drawing tinted the logo's whole square a shade off
// the green, a pale box around it. The file also carries a faint haze (alpha under 32) across the
// square, which is cut away here.
export const LOGO_FIL = path.join('public', 'rahma_logo_hvit.png');
// The drawing itself sits at x 12–392, y 70–474 of the 438×600 file; the rest is empty.
const LOGO = { left: 12, top: 70, bredde: 380, hoyde: 404 };
async function logoBilde(hoyde: number) {
  const fil = await readFile(path.join(process.cwd(), LOGO_FIL));
  const bredde = Math.round((hoyde * LOGO.bredde) / LOGO.hoyde);
  const alfa = await sharp(fil).extract({ left: LOGO.left, top: LOGO.top, width: LOGO.bredde, height: LOGO.hoyde })
    .ensureAlpha().extractChannel('alpha').linear(255 / 223, (-32 * 255) / 223).resize(bredde, hoyde).toBuffer();
  return sharp({ create: { width: bredde, height: hoyde, channels: 3, background: '#ffffff' } })
    .joinChannel(alfa).png().toBuffer();
}

const div = (style: CSSProperties, ...barn: ReactNode[]) => h('div', { style: { display: 'flex', ...style } }, ...barn);
const strek = () => div({ height: 3, background: HVIT, width: '100%' });

// Fixed measures, so the logo laid on afterwards lands in the room left for it.
const KANT = 29;
const INNRYKK = { topp: 76, side: 79 };
// The logo stands left of CENTER RAHMA in the top row, at the row's full height.
const TOPP_HOYDE = 104;
const LOGO_BREDDE = Math.round((TOPP_HOYDE * 380) / 404);

export async function lagAutoBilde(i: InnleggInput): Promise<Buffer> {
  const t = bildeTekst(i);
  const arrangement = t.dag !== null;

  const side = div(
    { width: '100%', height: '100%', background: HVIT, padding: KANT, fontFamily: 'Inter', color: HVIT },
    div(
      { flex: 1, flexDirection: 'column', background: GRONN, padding: `${INNRYKK.topp}px ${INNRYKK.side}px 70px` },
      div(
        { alignItems: 'center', height: TOPP_HOYDE, flexShrink: 0 },
        // room for the logo, laid on below
        div({ width: LOGO_BREDDE, height: TOPP_HOYDE, flexShrink: 0 }),
        div({ fontWeight: 700, fontSize: 44, letterSpacing: 8, marginLeft: 32 }, 'CENTER RAHMA'),
      ),
      div({ marginTop: 34 }, strek()),
      div({ fontWeight: 500, fontSize: 34, marginTop: 26 }, 'Moské og læringssenter'),
      div(
        { flex: 1, flexDirection: 'column', justifyContent: 'center', paddingBottom: 28 },
        div({ fontFamily: 'Newsreader', fontWeight: 500, fontSize: t.tittelStorrelse, lineHeight: 1.04 }, t.tittel),
        arrangement
          ? div(
              { flexDirection: 'column', marginTop: 30 },
              div({ fontWeight: 600, fontSize: 56 }, t.dag!),
              div({ fontFamily: 'Newsreader', fontWeight: 500, fontSize: t.tid!.length > 9 ? 120 : 168, lineHeight: 1.05, marginTop: 10 }, t.tid!),
            )
          : t.tekst ? div({ fontSize: 40, lineHeight: 1.45, color: DEMPET, marginTop: 30 }, t.tekst) : null,
      ),
      div({ fontWeight: 500, fontSize: 36 }, t.sted ?? (arrangement ? 'Tvetenveien 152A' : 'centerrahma.no')),
    ),
  );

  const png = Buffer.from(await new ImageResponse(side, { width: BREDDE, height: HOYDE, fonts: await lastFonter() }).arrayBuffer());
  return sharp(png)
    .composite([{ input: await logoBilde(TOPP_HOYDE), left: KANT + INNRYKK.side, top: KANT + INNRYKK.topp }])
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}
