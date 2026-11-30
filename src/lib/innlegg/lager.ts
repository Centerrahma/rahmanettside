// Posts in Postgres (Vercel Postgres / Neon in production). Schema: db/skjema.sql.
// The caller passes the connection, so tests run against their own database.
import type { Sql } from 'postgres';
import type { InnleggInput } from './modell.ts';
import { lagSlug, unikSlug } from './slug.ts';

export interface Innlegg {
  id: string;
  type: InnleggInput['type'];
  slug: string;
  tittel: string;
  tekst: string;
  start: string | null;
  slutt: string | null;
  sted: string | null;
  bilde: string | null;
  kanaler: Record<string, unknown>;
  /** When it was first published; null while it is a draft. */
  publisert: string | null;
  opprettetAv: string;
  opprettet: string;
  oppdatert: string;
}

interface Rad {
  id: string;
  type: Innlegg['type'];
  slug: string;
  tittel: string;
  tekst: string;
  start: Date | null;
  slutt: Date | null;
  sted: string | null;
  bilde: string | null;
  kanaler: Record<string, unknown>;
  publisert: Date | null;
  opprettet_av: string;
  opprettet: Date;
  oppdatert: Date;
}

const iso = (d: Date | null) => (d ? d.toISOString() : null);

const fraRad = (r: Rad): Innlegg => ({
  id: r.id,
  type: r.type,
  slug: r.slug,
  tittel: r.tittel,
  tekst: r.tekst,
  start: iso(r.start),
  slutt: iso(r.slutt),
  sted: r.sted,
  bilde: r.bilde,
  kanaler: r.kanaler,
  publisert: iso(r.publisert),
  opprettetAv: r.opprettet_av,
  opprettet: r.opprettet.toISOString(),
  oppdatert: r.oppdatert.toISOString(),
});

/** Event fields as columns; a notice has none of them. */
const arrangementFelt = (i: InnleggInput) =>
  i.type === 'arrangement'
    ? { start: i.start, slutt: i.slutt ?? null, sted: i.sted ?? null }
    : { start: null, slutt: null, sted: null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function lagInnleggLager(sql: Sql) {
  async function ledigSlug(tittel: string) {
    const base = lagSlug(tittel);
    const tatt = await sql<{ slug: string }[]>`
      select slug from innlegg where slug = ${base} or slug like ${base + '-%'}`;
    return unikSlug(base, new Set(tatt.map((r) => r.slug)));
  }

  return {
    async opprett(input: InnleggInput, av: string): Promise<Innlegg> {
      const { start, slutt, sted } = arrangementFelt(input);
      const [rad] = await sql<Rad[]>`
        insert into innlegg (type, slug, tittel, tekst, start, slutt, sted, opprettet_av)
        values (${input.type}, ${await ledigSlug(input.tittel)}, ${input.tittel}, ${input.tekst},
                ${start}, ${slutt}, ${sted}, ${av})
        returning *`;
      return fraRad(rad);
    },

    async hent(id: string): Promise<Innlegg | null> {
      if (!UUID.test(id)) return null;
      const [rad] = await sql<Rad[]>`select * from innlegg where id = ${id}`;
      return rad ? fraRad(rad) : null;
    },

    async hentSlug(slug: string): Promise<Innlegg | null> {
      const [rad] = await sql<Rad[]>`select * from innlegg where slug = ${slug}`;
      return rad ? fraRad(rad) : null;
    },

    /** Newest first. */
    async liste(): Promise<Innlegg[]> {
      const rader = await sql<Rad[]>`select * from innlegg order by opprettet desc`;
      return rader.map(fraRad);
    },

    /** The address stays the same, so links already shared keep working. */
    async oppdater(id: string, input: InnleggInput): Promise<Innlegg | null> {
      if (!UUID.test(id)) return null;
      const { start, slutt, sted } = arrangementFelt(input);
      const [rad] = await sql<Rad[]>`
        update innlegg set type = ${input.type}, tittel = ${input.tittel}, tekst = ${input.tekst},
          start = ${start}, slutt = ${slutt}, sted = ${sted}, oppdatert = now()
        where id = ${id} returning *`;
      return rad ? fraRad(rad) : null;
    },

    /** Marks the post published; a second call keeps the first time. */
    async publiser(id: string): Promise<Innlegg | null> {
      if (!UUID.test(id)) return null;
      const [rad] = await sql<Rad[]>`
        update innlegg set publisert = coalesce(publisert, now()) where id = ${id} returning *`;
      return rad ? fraRad(rad) : null;
    },

    /** Published posts of one type, newest first. Drafts never leave the store through here. */
    async publiserte(type: Innlegg['type'], maks = 100): Promise<Innlegg[]> {
      const rader = await sql<Rad[]>`
        select * from innlegg where type = ${type} and publisert is not null
        order by publisert desc limit ${maks}`;
      return rader.map(fraRad);
    },

    /** A published post by its address, for the public pages. */
    async hentPublisert(slug: string): Promise<Innlegg | null> {
      const [rad] = await sql<Rad[]>`select * from innlegg where slug = ${slug} and publisert is not null`;
      return rad ? fraRad(rad) : null;
    },

    async slett(id: string): Promise<boolean> {
      if (!UUID.test(id)) return false;
      const r = await sql`delete from innlegg where id = ${id}`;
      return r.count > 0;
    },
  };
}

export type InnleggLager = ReturnType<typeof lagInnleggLager>;
