// A post written once on /styret and published to the website, Facebook,
// Instagram and the WhatsApp share. Spec: docs/superpowers/specs/2026-11-30-krysspublisering.md
import { z } from 'zod';

const tekst = (melding: string) => z.string().trim().min(1, melding);

/** An instant with a zone (the form converts the board's local time before sending). */
const tidspunkt = (melding: string) => z.iso.datetime({ offset: true, error: melding });
const valgfriTekst = z.string().trim().transform((s) => s || undefined).optional();

const felles = {
  tittel: tekst('Skriv en tittel.'),
  // optional: a short notice can be its title alone
  tekst: z.string().trim().default(''),
};

const InnleggInput = z
  .discriminatedUnion('type', [
    z.object({ type: z.literal('kunngjoring'), ...felles }),
    z.object({
      type: z.literal('arrangement'),
      ...felles,
      start: tidspunkt('Velg når arrangementet starter.'),
      slutt: tidspunkt('Velg et gyldig sluttidspunkt.').optional(),
      sted: valgfriTekst,
    }),
  ])
  .refine((v) => v.type !== 'arrangement' || !v.slutt || Date.parse(v.slutt) >= Date.parse(v.start), {
    path: ['slutt'],
    message: 'Slutt kan ikke være før start.',
  });

export type InnleggInput = z.infer<typeof InnleggInput>;

export type Validering =
  | { ok: true; verdi: InnleggInput }
  | { ok: false; feil: Record<string, string> };

/** Checks what the board typed in the form; messages are keyed by field and shown next to it. */
export function validerInnlegg(input: unknown): Validering {
  const r = InnleggInput.safeParse(input);
  if (r.success) return { ok: true, verdi: r.data };
  const feil: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const felt = String(issue.path[0] ?? 'skjema');
    feil[felt] ??= issue.message;
  }
  return { ok: false, feil };
}
