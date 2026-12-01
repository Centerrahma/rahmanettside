// The one gate for everything the board does: pages, server actions and the draft picture routes.
// The layout alone is not enough, since actions and route handlers can be called directly.
import { redirect } from 'next/navigation';
import { auth, LOGG_INN } from '@/auth';
import { LOKAL_BRUKER, styretApent } from './las';
import { harTilgang } from './tilgang';

/**
 * The signed-in board member's address, or null. Checks STYRET_TILGANG again on every request.
 * Without AUTH_SECRET the login is not set up, and nobody gets in.
 * On a developer's own machine started with STYRET_LOKAL=1 (never on Vercel) it lets the pages be
 * tried without a login.
 */
export async function styremedlem(): Promise<string | null> {
  if (styretApent()) return LOKAL_BRUKER;
  if (!process.env.AUTH_SECRET) return null;
  const epost = (await auth())?.user?.email;
  return epost && harTilgang(epost) ? epost : null;
}

/** For pages and actions: the member's address, or off to the login page. */
export async function kreverStyremedlem(): Promise<string> {
  const epost = await styremedlem();
  if (!epost) redirect(LOGG_INN);
  return epost;
}
