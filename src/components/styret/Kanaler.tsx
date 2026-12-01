import { KANALER, KANALNAVN, gjenstar, type Kanal, type Kanaler as KanalStatuser } from '@/lib/publisering/status';
import { ProvIgjenKnapp } from './ProvIgjenKnapp';
import s from './styret.module.css';

/** One line per channel: published, failed with its reason, waiting, or not connected yet. */
export function Kanaler({ id, kanaler, aktive }: { id: string; kanaler: KanalStatuser; aktive: readonly Kanal[] }) {
  const mangler = gjenstar(kanaler, aktive);
  const usikre = aktive.filter((k) => kanaler[k]?.tilstand === 'usikker');
  return (
    <section className={s.kanaler} aria-labelledby="kanaler-h">
      <h2 id="kanaler-h">Hvor innlegget er publisert</h2>
      <ul>
        {KANALER.map((k) => {
          const st = kanaler[k];
          const aktiv = aktive.includes(k);
          const lenke = k === 'facebook' && st?.tilstand === 'publisert' && st.eksternId ? `https://www.facebook.com/${st.eksternId}` : null;
          return (
            <li key={k} data-tilstand={st?.tilstand ?? (aktiv ? 'venter' : 'av')}>
              <span className={s.kanalNavn}>{KANALNAVN[k]}</span>
              <span className={s.kanalStatus}>
                {st?.tilstand === 'publisert' ? (
                  <>✓ Publisert{lenke && <> · <a href={lenke} target="_blank" rel="noopener noreferrer">Se innlegget</a></>}</>
                ) : st?.tilstand === 'feilet' ? (
                  <>Feilet: {st.feil}</>
                ) : st?.tilstand === 'usikker' ? (
                  <>Usikker: {st.feil}</>
                ) : aktiv ? (
                  'Ikke sendt ennå'
                ) : (
                  'Ikke koblet til ennå'
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <div className={s.knapperRad}>
        {mangler.length > 0 && <ProvIgjenKnapp id={id} kanaler={mangler.map((k) => KANALNAVN[k])} />}
        {usikre.length > 0 && <ProvIgjenKnapp id={id} usikre kanaler={usikre.map((k) => KANALNAVN[k])} />}
      </div>
    </section>
  );
}
