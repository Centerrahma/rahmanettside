import type { ReactNode } from 'react';
import { signOut, LOGG_INN } from '@/auth';
import { kreverStyremedlem } from '@/lib/styret/innlogget';
import { LOKAL_BRUKER } from '@/lib/styret/las';
import s from '@/components/styret/styret.module.css';

// Everything here needs a signed-in board member. Actions and routes check again on their own.
export default async function InnloggetLayout({ children }: { children: ReactNode }) {
  const epost = await kreverStyremedlem();
  return (
    <>
      {epost !== LOKAL_BRUKER && (
        <form
          className={s.bruker}
          action={async () => {
            'use server';
            await signOut({ redirectTo: LOGG_INN });
          }}
        >
          <span>Logget inn som {epost}</span>
          <button type="submit" className={s.lenkeknapp}>Logg ut</button>
        </form>
      )}
      {children}
    </>
  );
}
