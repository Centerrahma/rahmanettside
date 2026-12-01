// Local trial without a login: /styret opens without signing in only on a developer's own
// machine started with STYRET_LOKAL=1, and never on Vercel (which always sets VERCEL).
// Used only inside the gate in innlogget.ts.
type Env = Record<string, string | undefined>;

export const styretApent = (env: Env = process.env) => env.STYRET_LOKAL === '1' && !env.VERCEL;

/** Who saved a post in a local trial. */
export const LOKAL_BRUKER = 'lokal-test';
