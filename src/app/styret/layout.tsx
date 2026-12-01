import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { styretApent } from '@/lib/styret/las';
import s from '@/components/styret/styret.module.css';

// The board's pages, the login page included. Never in search engines. Who gets past the login
// is decided in (innlogget)/layout.tsx and, for actions and routes, lib/styret/innlogget.ts.
export const dynamic = 'force-dynamic';
// Publishing waits on Facebook and Instagram; lib/publisering/meta.ts keeps its calls inside this.
export const maxDuration = 60;
export const metadata: Metadata = {
  title: { absolute: 'Styret – Center Rahma' },
  robots: { index: false, follow: false },
};

export default function StyretLayout({ children }: { children: ReactNode }) {
  return (
    <main className={s.side} data-styret-page>
      {styretApent() && <p className={s.midlertidig}>Lokal testversjon uten innlogging (STYRET_LOKAL=1).</p>}
      {children}
    </main>
  );
}
