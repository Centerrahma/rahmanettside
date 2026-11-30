// The picture for a post without one: 1080×1350 JPEG (Instagram's 4:5) in the mosque's colours.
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
const SMARAGD = '#157a55';
const KREM = '#f4efe4';
const DEMPET = 'rgba(244, 239, 228, 0.72)';

export const LOGO_FIL = path.join('public', 'rahma_logo_hvit.png');

// The site's fonts as woff (satori reads woff, not woff2), Latin subset with æøå.
const FONT_FILER = [
  { name: 'Newsreader', weight: 500, fil: '@fontsource/newsreader/files/newsreader-latin-500-normal.woff' },
  { name: 'Inter', weight: 400, fil: '@fontsource/inter/files/inter-latin-400-normal.woff' },
  { name: 'Inter', weight: 500, fil: '@fontsource/inter/files/inter-latin-500-normal.woff' },
] as const;

type Font = { name: string; weight: 400 | 500; style: 'normal'; data: Buffer };
let fonter: Promise<Font[]> | undefined;
export const lastFonter = () =>
  (fonter ??= Promise.all(
    FONT_FILER.map(async ({ name, weight, fil }) => ({
      name, weight, style: 'normal' as const,
      data: await readFile(path.join(process.cwd(), 'node_modules', fil)),
    })),
  ));

let logo: Promise<string> | undefined;
const logoData = () =>
  (logo ??= readFile(path.join(process.cwd(), LOGO_FIL)).then((b) => `data:image/png;base64,${b.toString('base64')}`));

const div = (style: CSSProperties, ...barn: ReactNode[]) => h('div', { style: { display: 'flex', ...style } }, ...barn);

export async function lagAutoBilde(i: InnleggInput): Promise<Buffer> {
  const t = bildeTekst(i);
  const side = div(
    { width: '100%', height: '100%', background: GRONN, color: KREM, padding: 48, fontFamily: 'Inter' },
    div(
      { flex: 1, flexDirection: 'column', border: `2px solid ${SMARAGD}`, borderRadius: 28, padding: '72px 80px' },
      div(
        { alignItems: 'center', gap: 24 },
        h('img', { src: await logoData(), width: 66, height: 90 }),
        div({ fontSize: 34, letterSpacing: 1 }, 'Center Rahma'),
      ),
      div(
        { flex: 1, flexDirection: 'column', justifyContent: 'center', gap: 36 },
        div({ fontSize: 28, fontWeight: 500, color: SMARAGD, textTransform: 'uppercase', letterSpacing: 4 }, t.merkelapp),
        div({ fontFamily: 'Newsreader', fontWeight: 500, fontSize: t.tittelStorrelse, lineHeight: 1.08 }, t.tittel),
        t.dato ? div({ fontSize: 40, fontWeight: 500, color: KREM }, t.dato) : null,
        t.sted ? div({ fontSize: 36, color: DEMPET }, t.sted) : null,
        t.tekst ? div({ fontSize: 36, lineHeight: 1.4, color: DEMPET, marginTop: 12 }, t.tekst) : null,
      ),
      div({ fontSize: 30, color: DEMPET }, 'centerrahma.no'),
    ),
  );

  const png = Buffer.from(await new ImageResponse(side, { width: BREDDE, height: HOYDE, fonts: await lastFonter() }).arrayBuffer());
  return sharp(png).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
}
