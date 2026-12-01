import { redirect } from 'next/navigation';
import { leverandorer, signIn } from '@/auth';
import { styremedlem } from '@/lib/styret/innlogget';
import s from '@/components/styret/styret.module.css';

const FEIL: Record<string, string> = {
  AccessDenied: 'Denne kontoen har ikke tilgang til styresidene. Logg inn med adressen som står på styrets liste, eller be den som styrer nettsiden om å legge deg til.',
};

export default async function LoggInn({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await styremedlem()) redirect('/styret');
  const { error } = await searchParams;
  const klar = Boolean(process.env.AUTH_SECRET) && leverandorer.length > 0;

  return (
    <div className={`${s.innhold} ${s.loggInn}`}>
      <h1>Logg inn</h1>
      <p className={s.hjelp}>For styret i Center Rahma. Logg inn med kontoen som står på styrets liste.</p>
      {error && <p className={s.advarsel} role="alert">{FEIL[error] ?? 'Innloggingen mislyktes. Prøv igjen.'}</p>}
      {klar ? (
        <div className={s.loggInnKnapper}>
          {leverandorer.map((l) => (
            <form
              key={l.id}
              action={async () => {
                'use server';
                await signIn(l.id, { redirectTo: '/styret' });
              }}
            >
              <button type="submit" className={s.primaer}>Logg inn med {l.navn}</button>
            </form>
          ))}
        </div>
      ) : (
        <p className={s.feilsamlet}>Innloggingen er ikke satt opp ennå.</p>
      )}
    </div>
  );
}
