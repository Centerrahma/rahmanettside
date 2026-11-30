import Link from 'next/link';
import { InnleggSkjema } from '@/components/styret/InnleggSkjema';
import s from '@/components/styret/styret.module.css';

export default function NyttInnlegg() {
  return (
    <div className={s.innhold}>
      <Link className={s.tilbake} href="/styret"><span aria-hidden="true">←</span> Alle innlegg</Link>
      <h1>Nytt innlegg</h1>
      <InnleggSkjema start={{ type: 'kunngjoring' }} />
    </div>
  );
}
