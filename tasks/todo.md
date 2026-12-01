# Oppgaver: Krysspublisering

Plan: `tasks/plan.md`. For hver oppgave gjelder `npm test`, `npm run build` og `npm run lint` uten feil, i tillegg til kriteriene under.

## Fase 1: Fundament

- [x] **T1: Styret logger inn med Google eller Microsoft** (M) *Bygget 2026-12-01 med next-auth 5.0.0-beta.32: `src/auth.ts`, regelen i `lib/styret/tilgang.ts` (testet), porten i `lib/styret/innlogget.ts` (sjekker listen på nytt ved hver forespørsel, brukt av sidene, handlingene og bilde-/forhåndsvisningsrutene), `/styret/logg-inn`, logg ut. Microsoft: jobbkontoer bare fra moskeens tenant, personlige bare Hotmail/Outlook/Live/MSN (nOAuth). Sjekket lokalt med falske nøkler og egenlagde øktcookies; ekte innlogging hos Google og Microsoft er ikke prøvd.*
  - Akseptanse: Auth.js med Google- og Microsoft Entra-leverandør. Innloggingen avvises med mindre e-postadressen (verifisert av leverandøren) står i `STYRET_TILGANG` (kommaliste i Vercel, sammenlignet uten store/små bokstaver). `/styret` sender andre til innlogging. `/styret` har `noindex` og er utelatt i `robots.ts`.
  - Tilgangslisten ligger i en innstilling og ikke i koden, fordi repoet er offentlig. Brukeren valgte en fast liste for 3–4 personer i stedet for en administrasjonsside (2026-11-30).
  - post@centerrahma.no er en vanlig Microsoft 365-bruker og logger inn med Microsoft. Skal Microsoft-innloggingen også ta personlige kontoer (Hotmail/Outlook), må Entra-appen bruke `common`. Sjekk da i Auth.js-dokumentasjonen hvordan utstederen settes.
  - Verifisering: Enhetstest av tilgangssjekken (store/små bokstaver, mellomrom, tom liste slipper ingen inn). Manuelt: logg inn med en adresse på listen og en utenfor.
  - Filer: `src/auth.ts`, `src/proxy.ts`, `src/app/styret/page.tsx`, `src/app/robots.ts`, `src/lib/styret-tilgang.test.ts`

- [x] **T2: Datamodell og lager for innlegg** (M) *Ferdig 2026-11-30 (Vercel Postgres valgt). Bildefeltet fylles i T3, kanalstatus i T7.*
  - Akseptanse: Innlegg har type, tittel, tekst, bilde-nøkkel, slug, start, slutt, sted, status per kanal, `opprettetAv` og tidsstempler. zod validerer: arrangement krever start, og slutt kan ikke være før start. Det finnes funksjoner for å opprette, hente, liste, oppdatere og slette.
  - Verifisering: Enhetstester for validering og slug. Én integrasjonstest mot en lokal eller test-database.
  - Filer: `src/lib/innlegg/modell.ts`, `src/lib/innlegg/lager.ts`, `src/lib/innlegg/modell.test.ts`, `db/skjema.sql`

- [x] **T3: Skjema for nytt innlegg, lagret som utkast** (M) *Bygget 2026-12-01 bak en midlertidig lås (`src/lib/styret/las.ts`: åpner bare lokalt med STYRET_LOKAL=1, aldri på Vercel). /styret (liste), /styret/nytt, /styret/[id] (rediger, publiser på nettsiden, slett), forhåndsvisning av plakaten, Oslo-tid regnes om på serveren, bildet krympes i nettleseren og renses for metadata på serveren. Bildene lagres i Postgres (`innlegg_bilde`), ikke i Vercel Blob (besluttet 2026-12-01). Bare tittelen er påkrevd; tekst og bilde er valgfrie. T1 bytter låsen mot innloggingen.*
  - Akseptanse: `/styret/nytt` har typevalg, felt for tittel og tekst, og bildeopplasting (JPEG/PNG/WebP, maks 15 MB, konvertert til JPEG 1080 bred). Arrangementer får i tillegg start, slutt og sted. Lagring gir et utkast som vises i listen på `/styret`. Skjemaet fungerer på 390 px.
  - Avgjør først: Tidssone. Modellen krever et tidspunkt med sone. Hvis skjemaet sender Oslo-tid og serveren konverterer (med hjelperne i `kalender.ts`), blir klokkeslettet riktig også når enheten ikke står på norsk tid.
  - Dobbeltklikk: To innlegg med samme tittel samtidig kolliderer på slug. Deaktiver knappen og prøv på nytt ved unique-konflikt.
  - Verifisering: Manuelt på 390 og 1440 px i skjult nettleser. Enhetstest av bildekonverteringen.
  - Filer: `src/app/styret/nytt/page.tsx`, `src/app/api/styret/innlegg/route.ts`, `src/lib/innlegg/bilde.ts`, `src/lib/innlegg/bilde.test.ts`

### Sjekkpunkt A
- [ ] Et styremedlem kan logge inn og lagre et utkast med og uten bilde.
- [ ] Gjennomgang med brukeren før fase 2.

## Fase 2: Nettsiden

- [x] **T4: Automatisk bilde for tekstinnlegg** (S) *Laget 2026-11-30 med Newsreader 500 (tittel) og Inter 400/500 fra @fontsource. Gjenstår: arabisk, fordi satori ikke former arabisk skrift. Skjemaet bør anbefale eget bilde for innlegg på arabisk. Forhåndsvisning i skjemaet kommer med T3. Ruten viser også bildet til utkast for den som kjenner id-en, og det strammes inn i T7.*
  - Akseptanse: `/api/innlegg/<id>/bilde.jpg` gir JPEG 1080×1350 under 8 MB. Har innlegget ikke eget bilde, lages et i moskeens stil (#062a23, Newsreader og Inter, logo, tittel og eventuelt dato). Æ, ø, å og arabisk vises riktig. Skjemaet viser forhåndsvisning.
  - Verifisering: Enhetstest av mål og format. Bilder av en kort tittel, en lang tittel og et arrangement vises for brukeren.
  - Filer: `src/lib/publisering/auto-bilde.tsx`, `src/app/api/innlegg/[id]/bilde.jpg/route.ts`, `src/lib/publisering/auto-bilde.test.ts`

- [ ] **T5: /nyheter og nyheter på forsiden** (M) *2026-11-30: /nyheter, /nyheter/[slug] (og-image = innleggets bilde, bilde vises bare når det er lastet opp), sitemap og publisert-felt i lageret er ferdig. Gjenstår: forsiden og lenke i menyen (designvalg, venter på brukeren).*
  - Akseptanse: `/nyheter` viser publiserte kunngjøringer, nyeste øverst. `/nyheter/[slug]` har og-image (innleggets bilde). Forsiden viser de 2–3 siste på desktop og mobil. Uten innlegg skjules seksjonen. Siden er i `sitemap.ts`.
  - Verifisering: Manuelt på 390 og 1440 px. Den bygde HTML-en har riktig `og:image`.
  - Filer: `src/app/nyheter/page.tsx`, `src/app/nyheter/[slug]/page.tsx`, `src/components/forside/...`, `src/app/sitemap.ts`

- [x] **T6: Arrangementer fra eget lager bak `fetchPublicEvents()`** (S) *Bygget 2026-12-01: `EVENTS_SOURCE=innlegg` velger lageret, alt annet SharePoint. PublicEvent fikk valgfritt `href`. Ikke slått på i produksjon.*
  - Akseptanse: Med `EVENTS_SOURCE=innlegg` returneres publiserte arrangementer som `PublicEvent`, med samme filtrering (ikke passert, soonest først). Med `sharepoint` (standard) er alt som i dag. Ingen av de ni filene som importerer funksjonen endres.
  - Verifisering: Enhetstester av mappingen til `PublicEvent`. Manuelt: /arrangementer og forsidekalenderen med begge kildene.
  - Filer: `src/lib/arrangementer.ts`, `src/lib/innlegg/arrangementer.ts`, `src/lib/innlegg/arrangementer.test.ts`
  - Spør først før `EVENTS_SOURCE=innlegg` settes i produksjon.

- [x] **T7: Forhåndsvisning, Publiser-knapp og status per kanal** (M) *Bygget 2026-12-01: `lib/publisering/status.ts` + `send.ts`; nettsiden først, så Facebook og Instagram; «Prøv igjen» sender bare til det som mangler; redigering oppdaterer Facebook-teksten; sletting sletter Facebook-innlegget og ber om sletting i Instagram-appen.*
  - Akseptanse: Forhåndsvisningen viser innlegget slik det blir på nettsiden, Facebook og Instagram. Publiser setter nettsiden til `publisert` og revaliderer de berørte sidene. Statuslisten viser hver kanal. Prøv igjen sender bare til kanaler som ikke er publisert. Redigering oppdaterer nettsiden, og sletting fjerner innlegget fra nettsiden.
  - Verifisering: Enhetstest av `pending()` og statusovergangene. Manuelt: publiser, rediger og slett et testinnlegg lokalt.
  - Filer: `src/lib/publisering/status.ts`, `src/lib/publisering/status.test.ts`, `src/app/styret/[id]/page.tsx`, `src/app/api/styret/innlegg/[id]/publiser/route.ts`

- [x] **T5b: Innleggene på oppslagstavla i /test** (M) *Bygget 2026-12-01: /test serveres av `src/app/test/route.ts` fra malen `src/app/test/forside.html`, og bare tavla byttes ut (`lib/forside/tavle.ts` + `tavle-html.ts`). Regler: kunngjøringer fra de siste 14 dagene (maks 2) først, så kommende arrangementer, maks 5. Tom tavle fjerner seksjonen. Bønnepanelet og skjemaene på /test er fortsatt statiske; full ombygging til React tas når /test skal bli forsiden.* (opprinnelig: *Besluttet 2026-11-30: /test (public/test/index.html) blir den nye forsiden, og tavla «Arrangementer» skal vise både arrangementer og kunngjøringer som plakater. Den erstatter A/B/C-forslagene. Krever at /test bygges om fra statisk HTML til en Next-side (egen oppgave). Auto-bildet tegnes i samme stil som plakatene på /test.*

### Sjekkpunkt B
- [ ] Innlegg fra `/styret` vises på /nyheter, på forsiden og under /arrangementer (lokalt og i Preview).
- [ ] Gjennomgang med brukeren. Deretter avgjør brukeren om dette skal merges før WhatsApp.

## Fase 3: WhatsApp

- [x] **T8: Del til WhatsApp-kanalen** (S) *Bygget 2026-12-01 (`DelWhatsApp.tsx`). Gjenstår: prøve på ekte Android og iPhone at kanalen kan velges.*
  - Akseptanse: Etter publisering finnes knappen «Del til WhatsApp». På mobil bruker den `navigator.share` med bilde og tekst når `canShare({ files })` er sant. Ellers brukes `wa.me/?text=` med tekst og lenke til innlegget. Knappene «Kopier tekst» og «Last ned bilde» er alltid med.
  - Verifisering: Enhetstest av tekst og lenke. **Test på ekte telefon** (Android og iPhone) at WhatsApp-kanalen kan velges. Resultatet noteres i specen.
  - Filer: `src/components/styret/DelWhatsApp.tsx`, `src/lib/publisering/whatsapp.ts`, `src/lib/publisering/whatsapp.test.ts`

### Sjekkpunkt C
- [ ] Styret kan legge ut på nettsiden og i WhatsApp fra ett sted. Dette er første nyttige leveranse.

## Fase 4: Meta

- [ ] **T9: Meta-oppsett (styret og IT, ikke kode)** (S) *Kan starte nå. Blokkert av åpent spørsmål 4.*
  - Akseptanse: Instagram er bedriftskonto og koblet til Facebook-siden. Det finnes en Meta-app eid av moskeens Business, og en systembruker med tilgang til siden og Instagram-kontoen. `META_PAGE_ID`, `META_IG_USER_ID` og `META_SYSTEM_TOKEN` ligger i Vercel (Production). Det er avklart om App Review trengs. Oppskriften står i `docs/krysspublisering.md`.
  - Verifisering: `GET /{page-id}?fields=name` og `GET /{ig-user-id}/content_publishing_limit` svarer med tokenen.
  - Filer: `docs/krysspublisering.md`

- [x] **T10: Publisering til Facebook** (M) *Kode og tester mot innspilte svar ferdig 2026-12-01 (`lib/publisering/meta.ts`, Graph API v26.0). Avslått til META_*-innstillingene finnes. Første ekte post: spør brukeren.*
  - Akseptanse: Publiser poster tekst og bilde til siden og lagrer post-id. En feil lagres med Metas melding, uten å stoppe andre kanaler. Redigering oppdaterer teksten. Sletting tilbyr å slette posten.
  - Verifisering: Tester mot innspilte svar (suksess, utløpt token, rate limit). Første ekte post går til en test-side eller som skjult post, **etter å ha spurt brukeren**.
  - Filer: `src/lib/publisering/facebook.ts`, `src/lib/publisering/facebook.test.ts`, `src/app/api/styret/innlegg/[id]/publiser/route.ts`

- [x] **T11: Publisering til Instagram** (M) *Kode og tester ferdig 2026-12-01: container → FINISHED → publish, bildet får hvite kanter til 4:5–1,91:1 (`?f=ig`). Sletting/endring må gjøres i appen. Første ekte post: spør brukeren.*
  - Akseptanse: Først opprettes en container med `image_url` (innleggets offentlige JPEG) og caption, deretter `media_publish`. Media-id lagres. Styresiden sier at Instagram-innlegg ikke kan redigeres via API-et. Sletting forklarer at det gjøres i appen hvis API-et ikke tillater det.
  - Verifisering: Tester mot innspilte svar, inkludert at containeren ikke er klar ennå. Første ekte post **etter å ha spurt brukeren**.
  - Filer: `src/lib/publisering/instagram.ts`, `src/lib/publisering/instagram.test.ts`, `src/app/api/styret/innlegg/[id]/publiser/route.ts`

### Å sjekke når Meta er koblet til (notert 2026-12-01)
- [ ] Meta må få hentet `/api/innlegg/<id>/bilde.jpg` fra live-siden. Vercels bot-sjekk har avvist skript siden ~2026-10-07; samme sjekk gjelder forhåndsvisning av lenker.
- [ ] Bekreft at POST /{post-id} med `message` endrer teksten på et bildeinnlegg, og at DELETE /{post-id} sletter det.
- [ ] Bekreft at Instagram-innlegg ikke kan slettes via API-et (koden ber styret slette i appen).
- [ ] Hent `?f=ig` for et høyt opplastet bilde og sjekk formen (bare hjelpefunksjonen er testet).
- [ ] Et nytt bilde på et publisert innlegg endres ikke på Facebook. Si det i merknaden til styret.
- [ ] `merknad` i adressen viser vilkårlig tekst. Bytt til faste koder når innloggingen (T1) kommer.
- [ ] WhatsApp på ekte Android og iPhone: at kanalen kan velges, og at teksten følger med bildet.

### Sjekkpunkt D: ferdig
- [ ] Alle suksesskriteriene i specen er oppfylt.
- [ ] `/review` og `security-auditor` på hele grenen før merge.
- [ ] Brukeren avgjør om `EVENTS_SOURCE=innlegg` skal settes i produksjon, og om IT skal varsles om SharePoint.
