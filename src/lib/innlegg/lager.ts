// Posts and their uploaded pictures in Postgres (Vercel Postgres / Neon in production). Schema: db/skjema.sql.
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
  /** Whether a picture was uploaded; without one the post uses the made poster. */
  harBilde: boolean;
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
  har_bilde: boolean;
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
  harBilde: r.har_bilde,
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

/** A stored post back as form input: for the made poster and for the edit form. */
export const tilInput = (i: Innlegg): InnleggInput =>
  i.type === 'arrangement' && i.start
    ? { type: 'arrangement', tittel: i.tittel, tekst: i.tekst, start: i.start, slutt: i.slutt ?? undefined, sted: i.sted ?? undefined }
    : { type: 'kunngjoring', tittel: i.tittel, tekst: i.tekst };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function lagInnleggLager(sql: Sql) {
  async function ledigSlug(tittel: string) {
    const base = lagSlug(tittel);
    const tatt = await sql<{ slug: string }[]>`
      select slug from innlegg where slug = ${base} or slug like ${base + '-%'}`;
    return unikSlug(base, new Set(tatt.map((r) => r.slug)));
  }

  // Every read goes through this, so harBilde is always filled in.
  const velg = () => sql`select i.*, exists (select 1 from innlegg_bilde b where b.innlegg_id = i.id) as har_bilde from innlegg i`;
  const en = async (rader: Rad[]) => (rader[0] ? fraRad(rader[0]) : null);

  return {
    async opprett(input: InnleggInput, av: string): Promise<Innlegg> {
      const { start, slutt, sted } = arrangementFelt(input);
      const [rad] = await sql<Rad[]>`
        insert into innlegg (type, slug, tittel, tekst, start, slutt, sted, opprettet_av)
        values (${input.type}, ${await ledigSlug(input.tittel)}, ${input.tittel}, ${input.tekst},
                ${start}, ${slutt}, ${sted}, ${av})
        returning *, false as har_bilde`;
      return fraRad(rad);
    },

    async hent(id: string): Promise<Innlegg | null> {
      if (!UUID.test(id)) return null;
      return en(await sql<Rad[]>`${velg()} where i.id = ${id}`);
    },

    async hentSlug(slug: string): Promise<Innlegg | null> {
      return en(await sql<Rad[]>`${velg()} where i.slug = ${slug}`);
    },

    /** Newest first. */
    async liste(): Promise<Innlegg[]> {
      const rader = await sql<Rad[]>`${velg()} order by i.opprettet desc`;
      return rader.map(fraRad);
    },

    /** The address stays the same, so links already shared keep working. */
    async oppdater(id: string, input: InnleggInput): Promise<Innlegg | null> {
      if (!UUID.test(id)) return null;
      const { start, slutt, sted } = arrangementFelt(input);
      await sql`
        update innlegg set type = ${input.type}, tittel = ${input.tittel}, tekst = ${input.tekst},
          start = ${start}, slutt = ${slutt}, sted = ${sted}, oppdatert = now()
        where id = ${id}`;
      return this.hent(id);
    },

    /** Marks the post published; a second call keeps the first time. */
    async publiser(id: string): Promise<Innlegg | null> {
      if (!UUID.test(id)) return null;
      await sql`update innlegg set publisert = coalesce(publisert, now()) where id = ${id}`;
      return this.hent(id);
    },

    /** Published posts of one type, newest first. Drafts never leave the store through here. */
    async publiserte(type: Innlegg['type'], maks = 100): Promise<Innlegg[]> {
      const rader = await sql<Rad[]>`
        ${velg()} where i.type = ${type} and i.publisert is not null
        order by i.publisert desc limit ${maks}`;
      return rader.map(fraRad);
    },

    /** A published post by its address, for the public pages. */
    async hentPublisert(slug: string): Promise<Innlegg | null> {
      return en(await sql<Rad[]>`${velg()} where i.slug = ${slug} and i.publisert is not null`);
    },

    /** Stores the post's picture (replacing any earlier one) and marks the post edited. */
    async settBilde(id: string, jpeg: Buffer): Promise<void> {
      if (!UUID.test(id)) return;
      await sql.begin(async (tx) => {
        await tx`insert into innlegg_bilde (innlegg_id, jpeg) values (${id}, ${jpeg})
          on conflict (innlegg_id) do update set jpeg = excluded.jpeg`;
        await tx`update innlegg set oppdatert = now() where id = ${id}`;
      });
    },

    async hentBilde(id: string): Promise<Buffer | null> {
      if (!UUID.test(id)) return null;
      const [rad] = await sql<{ jpeg: Buffer }[]>`select jpeg from innlegg_bilde where innlegg_id = ${id}`;
      return rad ? rad.jpeg : null;
    },

    /** Back to the made poster. */
    async fjernBilde(id: string): Promise<void> {
      if (!UUID.test(id)) return;
      await sql.begin(async (tx) => {
        await tx`delete from innlegg_bilde where innlegg_id = ${id}`;
        await tx`update innlegg set oppdatert = now() where id = ${id}`;
      });
    },

    /** Where the post has gone out (src/lib/publisering/status.ts). */
    async settKanaler(id: string, kanaler: Record<string, unknown>): Promise<void> {
      if (!UUID.test(id)) return;
      await sql`update innlegg set kanaler = ${sql.json(kanaler as never)} where id = ${id}`;
    },

    async slett(id: string): Promise<boolean> {
      if (!UUID.test(id)) return false;
      const r = await sql`delete from innlegg where id = ${id}`;
      return r.count > 0;
    },
  };
}

export type InnleggLager = ReturnType<typeof lagInnleggLager>;
