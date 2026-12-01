import Link from 'next/link';
import { notFound } from 'next/navigation';
import { bildeAdresse, innleggAdresse } from '@/lib/innlegg/adresse';
import { innleggLager } from '@/lib/innlegg/db';
import { tilInput } from '@/lib/innlegg/lager';
import { isoTilOsloLokal } from '@/lib/innlegg/tid';
import { datoTekst } from '@/lib/innlegg/visning';
import { aktiveKanaler, lesKanaler } from '@/lib/publisering/status';
import { whatsappTekst } from '@/lib/publisering/tekst';
import { DelWhatsApp } from '@/components/styret/DelWhatsApp';
import { InnleggSkjema } from '@/components/styret/InnleggSkjema';
import { Kanaler } from '@/components/styret/Kanaler';
import { SlettKnapp } from '@/components/styret/SlettKnapp';
import { TekstForhandsvisning } from '@/components/styret/TekstForhandsvisning';
import s from '@/components/styret/styret.module.css';

const NETTSTED = process.env.NETTSTED_URL ?? 'https://www.centerrahma.no';

export default async function RedigerInnlegg({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lagret?: string; merknad?: string }>;
}) {
  const { id } = await params;
  const { lagret, merknad } = await searchParams;
  const innlegg = await innleggLager()?.hent(id);
  if (!innlegg) notFound();
  const side = innleggAdresse(innlegg);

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
        <p className={s.melding} role="status">Publisert. <Link href={side}>Se innlegget på nettsiden</Link></p>
      )}
      {lagret === 'sendt' && <p className={s.melding} role="status">Sendt på nytt. Se statusen under.</p>}
      {lagret === 'ja' && <p className={s.melding} role="status">Lagret.</p>}
      {merknad && <p className={s.advarsel} role="status">{merknad}</p>}

      {innlegg.publisert && (
        <>
          <Kanaler id={innlegg.id} kanaler={lesKanaler(innlegg.kanaler)} aktive={aktiveKanaler()} />
          <DelWhatsApp
            tekst={whatsappTekst(tilInput(innlegg), `${NETTSTED}${side}`)}
            bilde={bildeAdresse(innlegg)}
            filnavn={innlegg.slug}
          />
          <h2 className={s.delOverskrift}>Endre innlegget</h2>
          <p className={s.hjelp}>Endringer vises på nettsiden med en gang{lesKanaler(innlegg.kanaler).facebook?.tilstand === 'publisert' ? ', og teksten på Facebook oppdateres' : ''}.</p>
        </>
      )}

      {!innlegg.publisert && <TekstForhandsvisning input={tilInput(innlegg)} lenke={`${NETTSTED}${side}`} />}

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
