import Link from 'next/link';
import { innleggLager } from '@/lib/innlegg/db';
import { datoTekst } from '@/lib/innlegg/visning';
import { datoLinje } from '@/lib/publisering/auto-bilde-tekst';
import s from '@/components/styret/styret.module.css';

export default async function StyretOversikt({ searchParams }: { searchParams: Promise<{ slettet?: string; merknad?: string }> }) {
  const lager = innleggLager();
  const innlegg = lager ? await lager.liste() : [];
  const { slettet: slettetParam, merknad } = await searchParams;
  const slettet = slettetParam === 'ja';

  return (
    <div className={s.innhold}>
      <header className={s.topp}>
        <h1>Innlegg</h1>
        <Link className={s.primaer} href="/styret/nytt">Nytt innlegg <span aria-hidden="true">+</span></Link>
      </header>
      {slettet && <p className={s.melding} role="status">Innlegget er slettet.</p>}
      {merknad && <p className={s.advarsel} role="status">{merknad}</p>}
      {!lager && <p className={s.feilsamlet}>Databasen er ikke koblet til (DATABASE_URL mangler).</p>}

      {innlegg.length === 0 ? (
        <p className={s.tom}>Ingen innlegg ennå. Trykk «Nytt innlegg» for å skrive det første.</p>
      ) : (
        <ul className={s.liste}>
          {innlegg.map((i) => (
            <li key={i.id}>
              <Link href={`/styret/${i.id}`} className={s.linje}>
                {/* eslint-disable-next-line @next/next/no-img-element -- the post's own picture route */}
                <img src={`/api/innlegg/${i.id}/bilde.jpg?v=${Date.parse(i.oppdatert)}`} alt="" loading="lazy" />
                <span className={s.linjeTekst}>
                  <strong>{i.tittel}</strong>
                  <span>
                    {i.type === 'arrangement' && i.start ? datoLinje(i.start, i.slutt ?? undefined) : 'Kunngjøring'}
                  </span>
                </span>
                <span className={s.status} data-publisert={i.publisert ? '' : undefined}>
                  {i.publisert ? `Publisert ${datoTekst(i.publisert)}` : 'Utkast'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
