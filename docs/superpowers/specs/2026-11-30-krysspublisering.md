# Spec: Krysspublisering, ett innlegg til alle kanaler

Status: utkast til godkjenning, 2026-11-30. Hensikten er bekreftet med brukeren i intervju samme dag.

## Mål

Styret skriver et innlegg én gang på en innlogget side på centerrahma.no, fra mobil eller PC. Ett trykk legger det ut på Facebook-siden, Instagram og nettsiden. For WhatsApp-kanalen står teksten og bildet klare til å deles med ett trykk.

To typer innlegg:

- **Kunngjøring**: tekst, med eller uten bilde. Vises på en ny side, `/nyheter`, og på forsiden.
- **Arrangement**: tekst og bilde, pluss start, slutt og sted. Vises på `/arrangementer` og i kalenderen på forsiden, der SharePoint-listen er kilden i dag.

Har innlegget ikke bilde, lager siden et bilde i moskeens stil (grønn, logo, overskrift). Instagram godtar ikke innlegg uten bilde.

Hvorfor: I dag skrives samme innhold fire ganger, og arrangementer legges i tillegg inn i SharePoint.

### Utenfor omfanget

Interne kalendere og rombooking, publisering på et senere tidspunkt, statistikk og andre kanaler (TikTok, e-post). Flytting av gamle SharePoint-arrangementer tas bare med hvis styret ber om det.

## Antakelser (rett meg nå)

1. **Innlogging med Google eller Microsoft** (Auth.js), etter eget valg. *Besluttet 2026-11-30.* Hvem som slipper inn, styres av en **tilgangsliste med e-postadresser** som lagres i databasen. **Administratorer** velger selv hvem som er på listen, og hvem som også er administrator, på `/styret/tilgang`. Den første administratoren settes med miljøvariabelen `STYRET_FORSTE_ADMIN`, og etter det styres alt fra siden. Ingen e-postadresse uten plass på listen kommer inn, selv med en gyldig Google- eller Microsoft-konto.
2. **Lagring:** Repoet har ingen database i dag. Forslag: Vercel Postgres (Neon) for innleggene og Vercel Blob for bildene. Begge kobles til Vercel-prosjektet uten nye kontoer. Dette er nye avhengigheter og må godkjennes.
3. **Facebook og Instagram** kobles gjennom én Meta-app som eies av moskeens Business-konto, og med en systembruker-token. Da logger ingen personlige kontoer inn, og tokenen lagres som miljøvariabel i Vercel.
4. **WhatsApp:** Kanaler har ikke noe API. Hvordan delingen fungerer, avhenger av enheten (se «Plattformfakta»).
5. **Nettsiden tar bare med seg form.** `PublicEvent` og `fetchPublicEvents()` i `src/lib/arrangementer.ts` beholdes som grensesnitt. Bare kilden bak byttes, så de ni filene som bruker dem og kalenderkomponentene står urørt.

## Plattformfakta (sjekket 2026-11-30, verifiseres mot dokumentasjonen før hver modul bygges)

- **Instagram** ([Content Publishing](https://developers.facebook.com/docs/instagram-platform/content-publishing/)):
  - Krever profesjonell konto (Bedrift) koblet til Facebook-siden.
  - Bildet må være JPEG på høyst 8 MB og ligge på en offentlig URL som Meta henter selv.
  - Grensen er 50 eller 100 innlegg per døgn; Metas egne sider er uenige. Det er langt over behovet uansett. `content_publishing_limit` viser hvor mye som er brukt.
- **Facebook** ([Pages API, Posts](https://developers.facebook.com/docs/pages-api/posts)):
  - Krever `pages_manage_posts`, sammen med `pages_read_engagement` og `pages_show_list`, og `business_management` for systembrukeren.
  - Om appen trenger App Review når den bare poster til moskeens egen side, må sjekkes i Meta-konsollen. Det er ikke avklart.
- **WhatsApp** ([wa.me](https://faq.whatsapp.com/iphone/23559013), [Web Share](https://web.dev/articles/web-share)):
  - **Mobil:** `navigator.share` med bilde og tekst åpner telefonens delemeny, der man velger WhatsApp og kanalen.
  - **PC:** `wa.me/?text=` tar bare tekst, ikke bilde. Teksten får derfor en lenke til innlegget på nettsiden, som viser bildet som forhåndsvisning (og-image).
  - Om delemenyen lar en velge en *kanal* som mottaker, er ikke bekreftet. Det testes på en ekte telefon før WhatsApp-modulen bygges.

## Kapabilitetskart

| Modul-id | Ansvar | Avhenger av |
|---|---|---|
| `styre-innlogging` | Innlogging for styret, rutebeskyttelse for `/styret/*` | — |
| `innlegg-lager` | Datamodell, lagring av innlegg og bilder, skjema for å opprette og redigere | `styre-innlogging` |
| `auto-bilde` | Lager JPEG 1080×1350 i moskeens stil fra tittel og tekst | — |
| `nettside-visning` | `/nyheter`, nyheter på forsiden, og arrangementer fra eget lager bak `fetchPublicEvents()` | `innlegg-lager` |
| `whatsapp-deling` | Deleknapp etter publisering (mobil: bilde og tekst, PC: tekst og lenke) | `nettside-visning` |
| `facebook-publisering` | Poster til siden og lagrer post-id og status | `innlegg-lager`, `auto-bilde` |
| `instagram-publisering` | Container, så publish, og lagrer media-id og status | `innlegg-lager`, `auto-bilde` |

Rekkefølge: `styre-innlogging` → `innlegg-lager` og `auto-bilde` → `nettside-visning` → `whatsapp-deling` → `facebook-publisering` → `instagram-publisering`.

Meta-modulene kommer sist. De venter på ting styret må gjøre (Instagram over til bedriftskonto, appgodkjenning i Meta Business), og nettsidedelen er nyttig uten dem. Når `whatsapp-deling` er ferdig, kan styret allerede legge ut på nettsiden og WhatsApp fra ett sted.

Hver modul får sin egen spec (`docs/superpowers/specs/2026-11-30-krysspublisering-<modul-id>.md`) før den bygges.

## Teknikk

Next.js 16.1 (App Router), React 19, TypeScript 5.9, Tailwind 4, zod 4, `sharp` for bilder. Nye avhengigheter må godkjennes, og forslagene er:

- `@vercel/blob` for bildelagring
- Postgres-klienten `postgres` (3.4.7), samme driver lokalt og mot Neon i produksjon. Før produksjon må det sjekkes i Neons dokumentasjon om den poolede tilkoblingen krever `prepare: false`.
- `next-auth` med Microsoft Entra-leverandøren for innloggingen

`auto-bilde` bruker `next/og` (`ImageResponse`), som følger med Next, og `sharp` for konvertering til JPEG.

## Kommandoer

```
Installer: npm ci
Utvikling: npm run dev          (port 3001 i .claude/launch.json)
Produksjon lokalt: npm run build && npm run start
Test: npm test                 (node --test "src/**/*.test.ts")
Lint: npm run lint
```

## Struktur

```
src/app/styret/              → innlogget styreside (liste, nytt innlegg, rediger)
src/app/nyheter/             → offentlig nyhetsside og /nyheter/[slug]
src/app/api/styret/          → ruter for lagre, publisere og prøve igjen
src/lib/innlegg/             → datamodell, lagring, validering (zod)
src/lib/publisering/         → facebook.ts, instagram.ts, whatsapp.ts, auto-bilde.ts
src/lib/arrangementer.ts     → samme grensesnitt, ny kilde
docs/krysspublisering.md     → oppsett for styret og IT (Meta-app, miljøvariabler)
```

## Kodestil

Som resten av repoet: rene funksjoner som testes med `node:test`, nettverkskall i tynne innpakninger, norske navn på domeneord og engelske kommentarer der koden ellers har det. Eksempel på formen:

```ts
/** Which channels still need publishing; a channel that succeeded is never sent again. */
export function pending(status: KanalStatus): Kanal[] {
  return KANALER.filter((k) => status[k]?.state !== 'publisert');
}
```

## Testing

- **Enhetstester** (`src/lib/**/*.test.ts`, `node --test`) for validering, statusovergangene per kanal, tekstformatering per kanal (lengde, emneknagger, lenke), WhatsApp-lenken og datamodellen bak `PublicEvent`.
- **Meta-kall** testes mot innspilte svar, aldri mot ekte API i testene.
- **Manuelt før merge:** styresiden i en skjult nettleser på 390 px og 1440 px, og ett testinnlegg til en upublisert eller test-side før det kobles til moskeens ekte side.

## Suksesskriterier

1. Et styremedlem logger inn med Google eller Microsoft. Bare adresser på tilgangslisten slipper inn på `/styret`, og `/styret` er utelatt fra søkemotorer. En administrator kan legge til og fjerne personer og gjøre andre til administrator. Den siste administratoren kan ikke fjerne seg selv.
2. Skjemaet har typevalg (Kunngjøring/Arrangement), tittel, tekst, valgfritt bilde, og for arrangementer start, slutt og sted. Det fungerer på 390 px og på PC.
3. Før publisering vises en **forhåndsvisning** av innlegget slik det blir på hver kanal, inkludert det automatisk laget bildet når man ikke har lastet opp eget.
4. Ett trykk publiserer. Etterpå vises **status per kanal** (publisert, feilet med grunn, venter). Feiler én kanal, publiseres de andre likevel.
5. **Prøv igjen** sender bare til kanalene som feilet. En kanal som allerede er publisert, får aldri samme innlegg to ganger.
6. Kunngjøringer vises på `/nyheter` (nyeste øverst) og de 2–3 siste på forsiden. Arrangementer vises på `/arrangementer` og i forsidekalenderen som i dag, uten SharePoint.
7. **Redigering** endrer nettsiden med en gang. Facebook-innlegget oppdateres hvis API-et tillater det. Instagram kan ikke redigeres via API-et, og styresiden sier det tydelig.
8. **Sletting** fjerner innlegget fra nettsiden og tilbyr å slette Facebook- og Instagram-innlegget. WhatsApp-meldinger må slettes i appen, og siden sier det.
9. WhatsApp-knappen åpner delemenyen med bilde og tekst på mobil, og WhatsApp med tekst og lenke på PC.
10. Ingen hemmeligheter i repoet. Alle tokener ligger som miljøvariabler i Vercel, og oppsettet står i `docs/krysspublisering.md`.

## Grenser

- **Alltid:** kjør `npm test` og `npm run build` før commit. Behold `PublicEvent`-grensesnittet. Sjekk på 390 px. Arbeid i egen worktree.
- **Spør først:** nye avhengigheter, database og lagringsvalg, alt som poster til moskeens ekte Facebook- eller Instagram-konto, og å slå av SharePoint-lesingen i produksjon.
- **Aldri:** uoffisielle WhatsApp-verktøy (bryter vilkårene og kan få nummeret utestengt), personlige Meta-tokener i koden, eller publisering fra tester.

## Åpne spørsmål

1. **SharePoint:** Dere sa at listen bare brukes for nettsiden, men koden og `docs/sharepoint-arrangementer.md` sier at den også har interne møter (Category = Internal). Skal nettsiden bare slutte å lese fra SharePoint, mens dere fortsatt kan bruke listen internt? Eller skal moskeen slutte å bruke den helt? Det er IT som har satt den opp, så de bør få vite det.
2. ~~Innlogging~~ **Besluttet 2026-11-30:** Google og Microsoft, med en tilgangsliste som administratorer styrer. Første administrator er den som eier prosjektet. Adressen settes i Vercel, ikke i koden.
3. **Lagring:** Er Vercel Postgres og Vercel Blob greit? Begge har gratisnivå som holder for dette.
4. **Meta-tilgang:** Hvem i styret er admin på Facebook-siden og i Meta Business? Den personen må opprette appen eller godkjenne den.
5. **Hvem kan publisere:** Kan alle i styret publisere direkte, eller skal én person godkjenne først?
