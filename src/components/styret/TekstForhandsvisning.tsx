import type { InnleggInput } from '@/lib/innlegg/modell';
import { facebookTekst, instagramTekst, whatsappTekst } from '@/lib/publisering/tekst';
import s from './styret.module.css';

/** The words each channel will get, shown on a draft before it is published. */
export function TekstForhandsvisning({ input, lenke }: { input: InnleggInput; lenke: string }) {
  const tekster = [
    ['Facebook', facebookTekst(input, lenke)],
    ['Instagram', instagramTekst(input)],
    ['WhatsApp', whatsappTekst(input, lenke)],
  ] as const;
  return (
    <section className={s.kanaler} aria-labelledby="tekster-h">
      <h2 id="tekster-h">Slik blir teksten</h2>
      <p className={s.hjelp}>Plakaten følger med på alle. Lagre endringer først for å se dem her.</p>
      {tekster.map(([kanal, tekst]) => (
        <details key={kanal} className={s.waTekst}>
          <summary>{kanal}</summary>
          <pre>{tekst}</pre>
        </details>
      ))}
    </section>
  );
}
