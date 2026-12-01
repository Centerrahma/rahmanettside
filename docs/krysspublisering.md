# Krysspublisering: oppsett før innloggingen kan bygges

Styret skal logge inn på `www.centerrahma.no/styret` og skrive innlegg som publiseres på nettsiden, Facebook og Instagram, med en deleknapp for WhatsApp-kanalen. Bakgrunn og plan står i `docs/superpowers/specs/2026-11-30-krysspublisering.md` og `tasks/plan.md`.

Denne listen er det som må på plass utenfor koden. Hver del sier hvem som gjør den.

Ingen hemmeligheter (passord, «client secret», tokener) skal sendes på e-post, i chat eller inn i koden. De legges direkte inn i Vercel.

## Slik fungerer tilgangen

- Man logger inn med **Google** eller **Microsoft**, etter eget valg.
- Bare e-postadressene i innstillingen **`STYRET_TILGANG`** i Vercel slipper inn (se del 4). En gyldig Google- eller Microsoft-konto er ikke nok i seg selv.
- Listen holdes kort, 3–4 personer. For å legge til eller fjerne noen endrer man innstillingen og lager en ny deploy. Adressene ligger ikke i koden, fordi repoet er offentlig.
- **Microsoft:** jobbkontoer slipper bare inn fra moskeens egen Microsoft 365 (centerrahma.no). Personlige Microsoft-kontoer slipper bare inn med Hotmail-, Outlook-, Live- eller MSN-adresser. Andre adresser (for eksempel Gmail) må logge inn med Google. Grunnen er at en annen organisasjon kan gi sine brukere hvilken som helst adresse, så Microsoft-adressen stoles bare på der den ikke kan lånes.
- **Google:** appen står i «Testing». Da må hver Google-adresse også legges inn som testbruker i Google (Audience → Test users). Et nytt styremedlem med Gmail legges altså inn to steder: som testbruker hos Google og i `STYRET_TILGANG`. Google viser en advarsel om at appen ikke er verifisert; trykk «Fortsett».
- Hvert styremedlem bør ha sin egen adresse på listen. Hvis alle logger inn med samme konto, ser man ikke hvem som har publisert hva, og alle må få nytt passord når én person går ut av styret.

## 1. Spørsmål til IT (Microsoft 365)

E-posten for centerrahma.no går til Microsoft 365. Det viser domenets e-postoppføring: `centerrahma-no.mail.protection.outlook.com`.

- [x] **post@centerrahma.no** er en vanlig bruker (lederen i moskeen bruker den), så den kan logge inn med Microsoft. *Avklart 2026-11-30.*
- [ ] Har styremedlemmene egne centerrahma.no-adresser? Ellers bruker de Gmail eller en personlig Microsoft-konto (Hotmail/Outlook).

## 2. Google-innlogging (den som har en Google-konto, ca. 15 minutter)

1. Gå til [console.cloud.google.com](https://console.cloud.google.com) og lag et nytt prosjekt, for eksempel «Center Rahma nettside».
2. **APIs & Services → OAuth consent screen** (heter nå «Google Auth Platform»):
   - Brukertype: **External**.
   - Appnavn: «Center Rahma». Støtte-e-post: en adresse moskeen eier.
   - Tilganger (scopes): bare `openid`, `email` og `profile`. Da trengs ingen gjennomgang fra Google.
   - Publiseringsstatus: **Testing** holder (valgt 2026-12-01). Legg styrets Gmail-adresser inn som testbrukere. «In production» krever bekreftelse av merkevaren hvis appen har logo.
3. **Credentials → Create credentials → OAuth client ID**:
   - Type: **Web application**.
   - Authorized redirect URIs:
     - `https://www.centerrahma.no/api/auth/callback/google`
     - `http://localhost:3000/api/auth/callback/google` (for testing lokalt)
4. Legg **Client ID** og **Client secret** rett inn i Vercel (del 4).

## 3. Microsoft-innlogging (IT eller den som administrerer Microsoft 365)

1. Gå til [entra.microsoft.com](https://entra.microsoft.com) → **App registrations → New registration**.
   - Navn: «Center Rahma nettside – innlogging». Det skal være en egen app, ikke skjemapost-appen eller SharePoint-appen.
   - Supported account types: **Accounts in any organizational directory and personal Microsoft accounts**. Da kan styremedlemmer logge inn med både centerrahma.no-kontoer og Hotmail/Outlook.
   - Redirect URI (Web):
     - `https://www.centerrahma.no/api/auth/callback/microsoft-entra-id`
     - `http://localhost:3000/api/auth/callback/microsoft-entra-id` (legg til under **Authentication** etterpå)
2. **Certificates & secrets → New client secret**. Velg lengste varighet (24 måneder), og **sett en påminnelse i kalenderen** om å lage en ny før den går ut. Uten den slutter Microsoft-innloggingen å virke.
3. Under **API permissions** holder standardtilgangen (`User.Read`). Legg ikke til mer.
4. Legg **Application (client) ID** og **client secret** rett inn i Vercel (del 4).

## 4. Vercel (den som eier Vercel-prosjektet)

**Database**

Innleggene og bildene deres lagres i samme database, så det trengs ingen egen bildelagring.

- [ ] **Storage → Marketplace → Neon (Postgres)**: lag en database og koble den til prosjektet. Det gir `DATABASE_URL`.
- [ ] Kjør `db/skjema.sql` én gang i Neons SQL-editor. Claude kan gjøre dette når databasen er koblet til, hvis du gir tilgang.

**Innstillinger (Settings → Environment Variables, Production)**

| Variabel | Verdi |
|---|---|
| `AUTH_SECRET` | En lang tilfeldig streng, for eksempel fra `npx auth secret` |
| `AUTH_GOOGLE_ID` | Client ID fra del 2 |
| `AUTH_GOOGLE_SECRET` | Client secret fra del 2 |
| `AUTH_MICROSOFT_ENTRA_ID_ID` | Application (client) ID fra del 3 |
| `AUTH_MICROSOFT_ENTRA_ID_SECRET` | Client secret fra del 3 |
| `STYRET_TILGANG` | E-postadressene som får logge inn, adskilt med komma (for eksempel din Gmail-adresse og post@centerrahma.no) |

`AUTH_MICROSOFT_ENTRA_ID_ISSUER` trengs ikke. Hver innlogging slås på av seg selv når de to innstillingene dens finnes, så Google kan tas i bruk før Microsoft er klar.

Kryss av for både **Production** og **Preview** på hver innstilling.

Nye innstillinger, også endringer i `STYRET_TILGANG`, gjelder først etter neste deploy.

## 5. Facebook og Instagram (styret, kan startes nå)

Dette trengs først når publiseringen til Meta bygges (T9–T11), men det kan ta uker hvis Meta vil gjennomgå appen.

- [ ] Gjør Instagram om til **bedriftskonto** (Innstillinger → Kontotype og verktøy → Bytt til profesjonell konto → Bedrift) og koble den til moskeens Facebook-side.
- [ ] Finn ut hvem som er **administrator for Facebook-siden og i Meta Business**. Den personen gjør resten:
- [ ] I [Meta Business](https://business.facebook.com): lag en app (type «Business»), og en **systembruker** med tilgang til Facebook-siden og Instagram-kontoen. Gi systembrukeren tillatelser til å poste på siden og på Instagram, og lag en token. *Ikke bekreftet ennå (sjekkes i Meta når appen lages): nøyaktig hvilke tillatelser som trengs (trolig `pages_manage_posts`, `pages_read_engagement`, `pages_show_list`, `instagram_basic`, `instagram_content_publish` og `business_management`), om Meta må godkjenne appen, og hvor lenge tokenen varer.*
- [ ] Legg disse inn i Vercel (Production):

| Variabel | Verdi |
|---|---|
| `META_SYSTEM_TOKEN` | Tokenen til systembrukeren |
| `META_PAGE_ID` | ID-en til Facebook-siden |
| `META_IG_USER_ID` | ID-en til Instagram-bedriftskontoen (Instagram Business Account ID) |

Koden er ferdig og står avslått til disse finnes. Når de er lagt inn og deployet, viser `/styret` Facebook og Instagram som kanaler. Koden er bare testet mot innspilte svar, aldri mot ekte Meta. Første ekte innlegg sendes ikke uten avtale, og det første som skal sjekkes, er at Meta får hentet bildet fra `www.centerrahma.no/api/innlegg/…/bilde.jpg`: nettsiden har en bot-sjekk som avviser skript, og den kan stoppe Meta.

## Teste på en Preview-adresse

Google og Microsoft sender bare tilbake til adresser som er registrert. Før innloggingen testes på Preview, legg til Preview-adressen til grenen (den faste, `…-git-<gren>-….vercel.app`) som ekstra redirect URI: `https://<preview-adressen>/api/auth/callback/google` hos Google, og tilsvarende `…/microsoft-entra-id` i Entra.

## Teste lokalt

Kjør på port 3000 (den er registrert hos Google) med innstillingene i `.env.local` og `AUTH_TRUST_HOST=true`. Uten innlogging kan sidene prøves med `STYRET_LOKAL=1`; det virker aldri på Vercel.

Status står i `tasks/todo.md`.
