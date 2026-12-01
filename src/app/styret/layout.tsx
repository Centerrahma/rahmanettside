import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { styretApent } from '@/lib/styret/las';
import s from '@/components/styret/styret.module.css';

// The board's pages. Locked until the real login (T1): open only on a local machine started
// with STYRET_LOKAL=1, never on Vercel. Never in search engines either way.
export const dynamic = 'force-dynamic';
// Publishing waits on Facebook and Instagram; lib/publisering/meta.ts keeps its calls inside this.
export const maxDuration = 60;
export const metadata: Metadata = {
  title: { absolute: 'Styret – Center Rahma' },
  robots: { index: false, follow: false },
};

export default function StyretLayout({ children }: { children: ReactNode }) {
  if (!styretApent()) notFound();
  return (
    <main className={s.side} data-styret-page>
      <p className={s.midlertidig}>Midlertidig testversjon på denne maskinen. Innloggingen kommer senere.</p>
      {children}
    </main>
  );
}
