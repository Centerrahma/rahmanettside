// Login for /styret (Auth.js). Google and Microsoft, each switched on only when its two settings
// are in Vercel. Who gets in is decided in lib/styret/tilgang.ts; lib/styret/innlogget.ts checks
// it again on every request, so removing someone from STYRET_TILGANG locks them out at the next
// deploy even with a session still open. No database: the session is a signed cookie.
import NextAuth from 'next-auth';
import type { Provider } from 'next-auth/providers';
import Google from 'next-auth/providers/google';
import MicrosoftEntraID from 'next-auth/providers/microsoft-entra-id';
import { bekreftetEpost, harTilgang } from '@/lib/styret/tilgang';

export const LOGG_INN = '/styret/logg-inn';

const env = process.env;

export const leverandorer: { id: string; navn: string }[] = [];
const providers: Provider[] = [];
if (env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET) {
  providers.push(Google);
  leverandorer.push({ id: 'google', navn: 'Google' });
}
if (env.AUTH_MICROSOFT_ENTRA_ID_ID && env.AUTH_MICROSOFT_ENTRA_ID_SECRET) {
  // "common": both work accounts and personal accounts; tilgang.ts decides which count.
  // The provider's own profile() also fetches a photo into the session; the jwt callback drops it.
  providers.push(MicrosoftEntraID({ issuer: 'https://login.microsoftonline.com/common/v2.0' }));
  leverandorer.push({ id: 'microsoft-entra-id', navn: 'Microsoft' });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  session: { strategy: 'jwt', maxAge: 14 * 24 * 60 * 60 },
  pages: { signIn: LOGG_INN, error: LOGG_INN },
  callbacks: {
    signIn({ account, profile }) {
      return harTilgang(bekreftetEpost(account?.provider, profile));
    },
    jwt({ token, account, profile }) {
      if (account) {
        // the address the provider vouched for, not whatever its profile() put in email
        token.email = bekreftetEpost(account.provider, profile);
        delete token.picture;
      }
      return token;
    },
    session({ session, token }) {
      session.user = { ...session.user, email: token.email ?? '', image: null };
      return session;
    },
  },
});
