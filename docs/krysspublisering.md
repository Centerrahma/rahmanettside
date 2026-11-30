# Krysspublisering: oppsett før innloggingen kan bygges

Styret skal logge inn på `www.centerrahma.no/styret` og skrive innlegg som publiseres på nettsiden, Facebook og Instagram, med en deleknapp for WhatsApp-kanalen. Bakgrunn og plan står i `docs/superpowers/specs/2026-11-30-krysspublisering.md` og `tasks/plan.md`.

Denne listen er det som må på plass utenfor koden. Hver del sier hvem som gjør den.

Ingen hemmeligheter (passord, «client secret», tokener) skal sendes på e-post, i chat eller inn i koden. De legges direkte inn i Vercel.

## Slik fungerer tilgangen

- Man logger inn med **Google** eller **Microsoft**, etter eget valg.
- Bare e-postadresser som står på **tilgangslisten**, slipper inn. En gyldig Google- eller Microsoft-konto er ikke nok i seg selv.
- **Administratorer** styrer listen selv på `/styret/tilgang`. De kan legge til og fjerne personer og gjøre andre til administrator. Den siste administratoren kan ikke fjernes.
- Den **første administratoren** settes én gang i Vercel (se del 4). Etter det styres alt fra siden.
- Hvert styremedlem bør ha sin egen adresse på listen. Hvis alle logger inn med samme konto, ser man ikke hvem som har publisert hva, og alle må få nytt passord når én person går ut av styret.

## 1. Spørsmål til IT (Microsoft 365)

E-posten for centerrahma.no går til Microsoft 365. Det viser domenets e-postoppføring: `centerrahma-no.mail.protection.outlook.com`.

- [ ] Er **post@centerrahma.no** en vanlig bruker med eget passord, eller en delt postboks eller et alias? Bare en vanlig bruker kan logge inn.
- [ ] Har styremedlemmene egne centerrahma.no-adresser? Ellers bruker de Gmail eller en personlig Microsoft-konto (Hotmail/Outlook).

## 2. Google-innlogging (den som har en Google-konto, ca. 15 minutter)

1. Gå til [console.cloud.google.com](https://console.cloud.google.com) og lag et nytt prosjekt, for eksempel «Center Rahma nettside».
2. **APIs & Services → OAuth consent screen** (heter nå «Google Auth Platform»):
   - Brukertype: **External**.
   - Appnavn: «Center Rahma». Støtte-e-post: en adresse moskeen eier.
   - Tilganger (scopes): bare `openid`, `email` og `profile`. Da trengs ingen gjennomgang fra Google.
   - Sett publiseringsstatus til **In production**. I «Testing» slipper bare adresser som er lagt inn som testbrukere, inn.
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

**Database og bildelagring**

- [ ] **Storage → Marketplace → Neon (Postgres)**: lag en database og koble den til prosjektet. Det gir `DATABASE_URL`.
- [ ] **Storage → Blob**: lag en lagringsplass og koble den til prosjektet. Det gir `BLOB_READ_WRITE_TOKEN`.
- [ ] Kjør `db/skjema.sql` én gang i Neons SQL-editor. Claude kan gjøre dette når databasen er koblet til, hvis du gir tilgang.

**Innstillinger (Settings → Environment Variables, Production)**

| Variabel | Verdi |
|---|---|
| `AUTH_SECRET` | En lang tilfeldig streng, for eksempel fra `npx auth secret` |
| `AUTH_GOOGLE_ID` | Client ID fra del 2 |
| `AUTH_GOOGLE_SECRET` | Client secret fra del 2 |
| `AUTH_MICROSOFT_ENTRA_ID_ID` | Application (client) ID fra del 3 |
| `AUTH_MICROSOFT_ENTRA_ID_SECRET` | Client secret fra del 3 |
| `STYRET_FORSTE_ADMIN` | E-postadressen til den første administratoren (den Gmail-adressen du logger inn med) |

Utstederen for Microsoft (`AUTH_MICROSOFT_ENTRA_ID_ISSUER`) settes når innloggingen bygges, fordi verdien avhenger av kontotypene i del 3.

Nye innstillinger gjelder først etter neste deploy.

## 5. Facebook og Instagram (styret, kan startes nå)

Dette trengs først når publiseringen til Meta bygges (T9–T11), men det kan ta uker hvis Meta vil gjennomgå appen.

- [ ] Gjør Instagram om til **bedriftskonto** (Innstillinger → Kontotype og verktøy → Bytt til profesjonell konto → Bedrift) og koble den til moskeens Facebook-side.
- [ ] Finn ut hvem som er **administrator for Facebook-siden og i Meta Business**. Den personen lager appen og systembrukeren når vi kommer dit.

## Når del 1–4 er klare

Si fra, så bygges innloggingen (T1), tilgangslisten (T1b) og skjemaet (T3). Status står i `tasks/todo.md`.
