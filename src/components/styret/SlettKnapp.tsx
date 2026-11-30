'use client';

import { useTransition } from 'react';
import { slettInnlegg } from '@/app/styret/handlinger';
import s from './styret.module.css';

/** Deleting asks first; a published post also leaves the website at once. */
export function SlettKnapp({ id, publisert }: { id: string; publisert: boolean }) {
  const [sletter, start] = useTransition();
  const spor = publisert
    ? 'Slette innlegget? Det forsvinner fra nettsiden med en gang, og kan ikke hentes tilbake.'
    : 'Slette utkastet? Det kan ikke hentes tilbake.';
  return (
    <div className={s.faresone}>
      <button type="button" className={s.slett} disabled={sletter}
        onClick={() => { if (window.confirm(spor)) start(() => slettInnlegg(id)); }}>
        {sletter ? 'Sletter …' : 'Slett innlegget'}
      </button>
    </div>
  );
}
