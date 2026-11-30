# Implementeringsplan: Krysspublisering

Spec: `docs/superpowers/specs/2026-11-30-krysspublisering.md` (godkjent 2026-11-30).
Oppgaver: `tasks/todo.md`.

## Oversikt

Styret skriver et innlegg én gang på `/styret`. Det publiseres på nettsiden, Facebook og Instagram, og WhatsApp-kanalen får en deleknapp. Vi bygger i vertikale skiver: først det styret kan bruke uten Meta (nettsiden og WhatsApp), så Facebook og til slutt Instagram.

## Arkitekturvalg

- **`PublicEvent` og `fetchPublicEvents()` er sømmen.** Arrangementer fra eget lager returnerer samme type, og en miljøvariabel (`EVENTS_SOURCE=innlegg|sharepoint`) velger kilde. Byttet kan dermed reverseres uten deploy av ny kode, og SharePoint-koden blir liggende til styret har brukt det nye en stund.
- **Status per kanal lagres på innlegget** (`nettside`, `facebook`, `instagram`, hver med tilstand, ekstern id, feilmelding og tidspunkt). Prøv igjen sender bare til kanaler som ikke er `publisert`, og det hindrer dobbeltposting.
- **Bildet har én offentlig adresse per innlegg** (`/api/innlegg/<id>/bilde.jpg`, JPEG 1080×1350). Instagram, Facebook, og-image og WhatsApp-deling bruker samme fil. Opplastede bilder konverteres med `sharp`, og tekstinnlegg får bildet laget med `next/og`.
- **Meta-kall går bare fra serveren** med systembruker-tokenen fra Vercel-miljøet. Ingen token når nettleseren.
- **`/styret` er beskyttet i `src/proxy.ts`** og utelatt i `robots.ts`. Hver API-rute under `/api/styret` sjekker innloggingen på nytt.

## Avhengigheter

```
T1 innlogging ─┐
T2 lager ──────┴─ T3 skjema ─┬─ T4 auto-bilde ─┐
                             │                 ├─ T7 publiser + status ─ T8 WhatsApp
                             ├─ T5 /nyheter ───┤
                             └─ T6 arrangementer┘
T9 Meta-oppsett (styret/IT, kan starte nå) ─ T10 Facebook ─ T11 Instagram
```

T9 er arbeid styret og IT gjør i Meta, og kan gå parallelt med alt annet. Det er det lengste ventepunktet, så det bør startes tidlig.

## Risikoer

| Risiko | Konsekvens | Tiltak |
|---|---|---|
| Meta krever App Review for `pages_manage_posts` / `instagram_content_publish` | Høy: kan ta uker | Start T9 nå. Sjekk i konsollen om systembruker i egen Business holder med standardtilgang. |
| Delemenyen på telefon tilbyr ikke WhatsApp-*kanal* som mottaker | Middels | Test på ekte telefon i T8. Reserve: «Kopier tekst» og «Last ned bilde», og så lime inn i kanalen. |
| SharePoint har interne møter og noen fortsetter å legge offentlige arrangementer der | Middels | Kildevalg med miljøvariabel, og beskjed til IT før byttet (åpent spørsmål 1). |
| En person forlater styret, men står fortsatt på listen | Middels | Fjern adressen fra `STYRET_TILGANG` i Vercel og lag en ny deploy. |
| Instagram endrer krav eller grenser | Lav | Verifiser mot dokumentasjonen rett før T11. Les `content_publishing_limit`. |

## Åpne spørsmål (blokkerer de nevnte oppgavene)

1. SharePoint: slutter bare nettsiden å lese, eller slutter moskeen helt? Blokkerer at T6 slås på i produksjon.
2. ~~Microsoft-konto?~~ **Besluttet 2026-11-30:** Google og Microsoft. Tilgang med en fast liste på 3–4 adresser i `STYRET_TILGANG` i Vercel, ikke i koden (repoet er offentlig). post@centerrahma.no er en vanlig Microsoft 365-bruker.
3. ~~Er Vercel Postgres (Neon) og Vercel Blob greit?~~ **Besluttet 2026-11-30: Vercel Postgres (Neon).** Bildene lagres også der (tabellen `innlegg_bilde`), ikke i Vercel Blob (besluttet 2026-12-01).
4. Hvem er admin på Facebook-siden og i Meta Business? Blokkerer T9.
5. Kan alle i styret publisere direkte, eller skal én godkjenne? Påvirker T7.
