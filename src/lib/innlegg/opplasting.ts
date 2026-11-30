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
