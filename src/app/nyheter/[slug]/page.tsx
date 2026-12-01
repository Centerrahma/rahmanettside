import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { bildeAdresse, publisertInnlegg } from '@/lib/innlegg/offentlig';
import { avsnitt, datoTekst, utdrag } from '@/lib/innlegg/visning';
import { datoLinje } from '@/lib/publisering/auto-bilde-tekst';
import s from '@/components/nyheter/nyheter.module.css';

// One post, notice or event. This is the link the WhatsApp share carries, so its
// og:image is the post's own picture.
export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const innlegg = await publisertInnlegg((await params).slug);
  if (!innlegg) return { title: { absolute: 'Fant ikke innlegget – Masjid Rahma' }, robots: { index: false } };
  const url = `https://www.centerrahma.no/nyheter/${innlegg.slug}`;
  const beskrivelse = innlegg.tekst ? utdrag(innlegg.tekst, 160) : innlegg.tittel;
  return {
    title: { absolute: `${innlegg.tittel} – Masjid Rahma` },
    description: beskrivelse,
    alternates: { canonical: url },
    openGraph: {
      title: innlegg.tittel,
      description: beskrivelse,
      url,
      siteName: 'Masjid Rahma',
      locale: 'nb_NO',
      type: 'article',
      publishedTime: innlegg.publisert ?? undefined,
      images: [{ url: bildeAdresse(innlegg), width: 1080, height: 1350, alt: innlegg.tittel }],
    },
  };
}

export default async function InnleggPage({ params }: Props) {
  const innlegg = await publisertInnlegg((await params).slug);
  if (!innlegg) notFound();
  const arrangement = innlegg.type === 'arrangement' && innlegg.start;
  const visBilde = innlegg.harBilde || !innlegg.tekst;
  return (
    <main className={s.screen} data-nyheter-page>
      <div className={s.wrap}>
        <Link className={s.back} href={arrangement ? '/arrangementer' : '/nyheter'}>
          <span aria-hidden="true">←</span> {arrangement ? 'Alle arrangementer' : 'Alle nyheter'}
        </Link>
        {/* An uploaded picture always shows. The made poster repeats the text, so it shows only when
            the post has no text of its own (the user's choice, 2026-12-01). */}
        <article className={visBilde ? s.article : s.articleText}>
          {visBilde && (
            <div className={s.picture}>
              <Image src={bildeAdresse(innlegg)} alt={innlegg.harBilde ? `Bilde til ${innlegg.tittel}` : `Plakat: ${innlegg.tittel}`} fill unoptimized priority sizes="(max-width: 900px) 90vw, 420px" />
            </div>
          )}
          <div className={s.body}>
            <h1>{innlegg.tittel}</h1>
            <div className={s.facts}>
              {arrangement ? (
                <>
                  <span>{datoLinje(innlegg.start!, innlegg.slutt ?? undefined)}</span>
                  {innlegg.sted && <span>{innlegg.sted}</span>}
                </>
              ) : (
                <time dateTime={innlegg.publisert!}>{datoTekst(innlegg.publisert!)}</time>
              )}
            </div>
            <div className={s.text}>
              {avsnitt(innlegg.tekst).map((a, i) => <p key={i}>{a}</p>)}
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
