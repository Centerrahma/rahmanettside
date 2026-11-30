// The production connection to Vercel Postgres (Neon). Null until DATABASE_URL is set,
// so pages that read posts can show nothing instead of failing.
import postgres from 'postgres';
import { lagInnleggLager, type InnleggLager } from './lager.ts';

let lager: InnleggLager | null | undefined;

export function innleggLager(): InnleggLager | null {
  if (lager !== undefined) return lager;
  const url = process.env.DATABASE_URL;
  lager = url ? lagInnleggLager(postgres(url, { max: 1 })) : null;
  return lager;
}
