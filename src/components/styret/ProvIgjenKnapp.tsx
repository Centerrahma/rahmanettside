'use client';

import { useTransition } from 'react';
import { provIgjen } from '@/app/styret/handlinger';
import s from './styret.module.css';

/** Sends again, but only to the channels named: the ones that failed or were never reached. */
export function ProvIgjenKnapp({ id, kanaler, usikre = false }: { id: string; kanaler: string[]; usikre?: boolean }) {
  const [sender, start] = useTransition();
  const tekst = usikre ? `Jeg har sjekket at det ikke er ute: send til ${kanaler.join(', ')}` : `Prøv igjen: ${kanaler.join(', ')}`;
  return (
    <button type="button" className={s.sekundaer} disabled={sender} onClick={() => start(() => provIgjen(id, usikre))}>
      {sender ? 'Sender …' : tekst}
    </button>
  );
}
