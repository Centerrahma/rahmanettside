-- Posts written on /styret. Run once against the Vercel Postgres (Neon) database.
-- Spec: docs/superpowers/specs/2026-11-30-krysspublisering.md
create table if not exists innlegg (
  id           uuid primary key default gen_random_uuid(),
  type         text not null check (type in ('kunngjoring', 'arrangement')),
  slug         text not null unique,
  tittel       text not null,
  tekst        text not null,
  start        timestamptz,
  slutt        timestamptz,
  sted         text,
  kanaler      jsonb not null default '{}', -- status per channel, see src/lib/publisering/status.ts
  publisert    timestamptz,                -- null = draft; set once on the first publish
  opprettet_av text not null,
  opprettet    timestamptz not null default now(),
  oppdatert    timestamptz not null default now(),
  check (type <> 'arrangement' or start is not null),
  check (slutt is null or start is null or slutt >= start)
);

create index if not exists innlegg_type_start on innlegg (type, start);
create index if not exists innlegg_publisert on innlegg (type, publisert desc) where publisert is not null;

-- An uploaded picture, already shrunk to JPEG within 1080x1440 with its metadata removed
-- (src/lib/innlegg/opplasting.ts). No row means the post uses the made poster.
create table if not exists innlegg_bilde (
  innlegg_id uuid primary key references innlegg (id) on delete cascade,
  jpeg       bytea not null
);
