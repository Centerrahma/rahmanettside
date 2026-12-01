// Who may use /styret. Kept free of next-auth so node --test can load it.
//
// Signing in proves only that someone owns an account; the address must also be on the list in
// STYRET_TILGANG (comma separated, set in Vercel, kept out of the public repo). An empty or
// missing list lets nobody in.
//
// The address must be one the provider vouches for:
// - Google: only when Google says the address is verified.
// - Microsoft: the login accepts any organisation, and an organisation's admin can type any
//   address into its own users ("nOAuth"). So work accounts count only from the mosque's own
//   tenant, and personal accounts only for Microsoft's own address domains (Hotmail, Outlook,
//   Live, MSN), where the address is the account itself. A Gmail address on the list can only
//   be reached through Google.
type Env = Record<string, string | undefined>;
type Profil = Record<string, unknown> | null | undefined;

/** centerrahma.no in Microsoft 365, from login.microsoftonline.com/centerrahma.no/v2.0/.well-known/openid-configuration */
export const MOSKEENS_TENANT = '4221da62-cb11-4407-bb9f-d4038ee63110';
/** The tenant every personal Microsoft account signs in through. */
export const PERSONLIG_MS_TENANT = '9188040d-6c67-4c5b-b112-36a304b66dad';

const MS_PERSONLIGE_DOMENER = /@((hotmail|outlook|live)\.[a-z.]+|(msn|passport|windowslive)\.com)$/;

const rens = (e: unknown) => (typeof e === 'string' ? e.trim().toLowerCase() : '');

export function tilgangsliste(env: Env = process.env): Set<string> {
  return new Set((env.STYRET_TILGANG ?? '').split(',').map(rens).filter(Boolean));
}

export function harTilgang(epost: string | null | undefined, env: Env = process.env): boolean {
  const e = rens(epost);
  return e !== '' && tilgangsliste(env).has(e);
}

/** The address the provider vouches for, in lower case, or null when it does not. */
export function bekreftetEpost(leverandor: string | undefined, profil: Profil): string | null {
  if (!profil) return null;
  if (leverandor === 'google') {
    const e = rens(profil.email);
    return profil.email_verified === true && e ? e : null;
  }
  if (leverandor === 'microsoft-entra-id') {
    const e = rens(profil.email) || rens(profil.preferred_username);
    if (!e) return null;
    if (profil.tid === MOSKEENS_TENANT) return e;
    if (profil.tid === PERSONLIG_MS_TENANT && MS_PERSONLIGE_DOMENER.test(e)) return e;
    return null;
  }
  return null;
}
