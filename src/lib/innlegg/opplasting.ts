// A picture the board uploads with a post. The browser has already shrunk it (so it fits under
// Vercel's 4.5 MB request limit); here it is checked, turned upright by its EXIF, kept within
// 1080×1440 and saved as JPEG. sharp drops all metadata, so a phone photo's GPS position never
// reaches the website.
import sharp from 'sharp';

export const MAKS_BYTES = 4 * 1024 * 1024;
const MAKS_B = 1080;
const MAKS_H = 1440;

export type Behandlet = { ok: true; jpeg: Buffer } | { ok: false; feil: string };

export async function behandleBilde(fil: Buffer): Promise<Behandlet> {
  if (fil.byteLength > MAKS_BYTES) return { ok: false, feil: 'Bildet er for stort. Velg et mindre bilde.' };
  try {
    const jpeg = await sharp(fil, { limitInputPixels: 60_000_000 })
      .rotate()
      .resize(MAKS_B, MAKS_H, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer();
    return { ok: true, jpeg };
  } catch {
    return { ok: false, feil: 'Filen kunne ikke leses som et bilde. Bruk JPEG, PNG eller WebP.' };
  }
}

const IG_MIN = 4 / 5;
const IG_MAKS = 1.91;

/**
 * Instagram takes pictures from 4:5 (tall) to 1.91:1 (wide) and refuses others. A picture outside
 * that range gets white bands, so nothing of a poster is cut away; one inside it is left alone.
 */
export async function tilInstagram(jpeg: Buffer): Promise<Buffer> {
  const { width: b = 0, height: h = 0 } = await sharp(jpeg).metadata();
  const forhold = b / h;
  if (forhold >= IG_MIN && forhold <= IG_MAKS) return jpeg;
  const [nyB, nyH] = forhold < IG_MIN ? [Math.round(h * IG_MIN), h] : [b, Math.round(b / IG_MAKS)];
  return sharp(jpeg)
    .resize(nyB, nyH, { fit: 'contain', background: '#ffffff' })
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();
}
