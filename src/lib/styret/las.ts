// TEMPORARY lock for /styret until the real login (T1, docs/krysspublisering.md) is built.
// /styret opens only on a developer's own machine started with STYRET_LOKAL=1, and never on
// Vercel (which always sets VERCEL), so nobody can reach the form on the live site meanwhile.
// T1 replaces every call to this with a check of the signed-in board member.
type Env = Record<string, string | undefined>;

export const styretApent = (env: Env = process.env) => env.STYRET_LOKAL === '1' && !env.VERCEL;

/** Who saved a post, until login says who is signed in. */
export const LOKAL_BRUKER = 'lokal-test';
