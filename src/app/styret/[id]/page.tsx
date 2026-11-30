import Link from 'next/link';
import { notFound } from 'next/navigation';
import { innleggLager } from '@/lib/innlegg/db';
import { isoTilOsloLokal } from '@/lib/innlegg/tid';
import { datoTekst } from '@/lib/innlegg/visning';
import { InnleggSkjema } from '@/components/styret/InnleggSkjema';
import { SlettKnapp } from '@/components/styret/SlettKnapp';
import s from '@/components/styret/styret.module.css';

export default async function RedigerInnlegg({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lagret?: string }>;
}) {
  const { id } = await params;
  const lagret = (await searchParams).lagret;
  const innlegg = await innleggLager()?.hent(id);
  if (!innlegg) notFound();

  return (
    <div className={s.innhold}>
      <Link className={s.tilbake} href="/styret"><span aria-hidden="true">←</span> Alle innlegg</Link>
      <header className={s.topp}>
        <h1>{innlegg.tittel}</h1>
        <span className={s.status} data-publisert={innlegg.publisert ? '' : undefined}>
          {innlegg.publisert ? `Publisert ${datoTekst(innlegg.publisert)}` : 'Utkast'}
        </span>
      </header>

      {lagret === 'publisert' && (
        <p className={s.melding} role="status">
          Publisert på nettsiden. <Link href={`/nyheter/${innlegg.slug}`}>Se innlegget</Link>
        </p>
      )}
      {lagret === 'ja' && <p className={s.melding} role="status">Lagret.</p>}
      {innlegg.publisert && lagret !== 'publisert' && (
        <p className={s.hjelp}>Innlegget ligger ute på <Link href={`/nyheter/${innlegg.slug}`}>/nyheter/{innlegg.slug}</Link>. Endringer vises der med en gang.</p>
      )}

      <InnleggSkjema
        key={innlegg.oppdatert}
        id={innlegg.id}
        harBilde={innlegg.harBilde}
        versjon={String(Date.parse(innlegg.oppdatert))}
        publisert={Boolean(innlegg.publisert)}
        start={{
          type: innlegg.type,
          tittel: innlegg.tittel,
          tekst: innlegg.tekst,
          start: innlegg.start ? isoTilOsloLokal(innlegg.start) : '',
          slutt: innlegg.slutt ? isoTilOsloLokal(innlegg.slutt) : '',
          sted: innlegg.sted ?? '',
        }}
      />

      <SlettKnapp id={innlegg.id} publisert={Boolean(innlegg.publisert)} />
    </div>
  );
}
