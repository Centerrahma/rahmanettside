import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { bildeAdresse, publiserteKunngjoringer } from '@/lib/innlegg/offentlig';
import { datoTekst, utdrag } from '@/lib/innlegg/visning';
import s from '@/components/nyheter/nyheter.module.css';

// Notices written on /styret. Publishing revalidates this page at once; this is the fallback.
export const revalidate = 60;

const URL = 'https://www.centerrahma.no/nyheter';
const TITLE = 'Nyheter – Masjid Rahma';
const DESCRIPTION = 'Kunngjøringer fra Masjid Rahma, Tvetenveien 152A i Oslo.';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: URL },
    // Stays out of search until the database is connected.
    robots: process.env.DATABASE_URL ? undefined : { index: false, follow: true },
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      url: URL,
      siteName: 'Masjid Rahma',
      locale: 'nb_NO',
      type: 'website',
      images: [{ url: '/og-forside.png', width: 1200, height: 630, alt: 'Tegning av moskeens fasade med fem buer' }],
    },
  };
}

export default async function NyheterPage() {
  const nyheter = (await publiserteKunngjoringer()) ?? [];
  return (
    <main className={s.screen} data-nyheter-page>
      <div className={s.wrap}>
        <h1>Nyheter</h1>
        {nyheter.length === 0 ? (
          <div className={s.empty}>
            <h2>Ingen nyheter akkurat nå.</h2>
            <p>Kunngjøringer fra moskeen kommer her, og på Facebook og Instagram.</p>
          </div>
        ) : (
          <ol className={s.list}>
            {nyheter.map((n, i) => (
              <li className={s.item} key={n.id}>
                <Link className={s.link} href={`/nyheter/${n.slug}`}>
                  <span className={s.thumb}>
                    <Image src={bildeAdresse(n)} alt="" fill unoptimized sizes="150px" loading={i < 3 ? 'eager' : 'lazy'} />
                  </span>
                  <span className={s.copy}>
                    <time className={s.date} dateTime={n.publisert!}>{datoTekst(n.publisert!)}</time>
                    <h2>{n.tittel}</h2>
                    {n.tekst && <p>{utdrag(n.tekst, 220)}</p>}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </main>
  );
}
