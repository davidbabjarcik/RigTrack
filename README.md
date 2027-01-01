<div align="center">

<img src="public/icons/icon.svg" alt="RigTrack" width="80" />

# RigTrack

**Warehouse, events and show documents for sound and lighting companies.**

**English** · [Slovensky](README.sk.md)

![version](https://img.shields.io/badge/version-14.21-f59e0b)
![PWA](https://img.shields.io/badge/PWA-mobile%20and%20desktop-0ea5e9)
![React](https://img.shields.io/badge/React-TypeScript-3178c6)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ecf8e)

[Open RigTrack](https://davidbabjarcik.github.io/RigTrack) · [What's new](CHANGELOG.en.md) · [Features](#features) · [Getting started](#getting-started) · [For developers](#for-developers)

</div>

RigTrack is a web app for rental houses and companies that do sound, lighting and staging. It keeps track of gear down
to individual pieces, cases and the warehouse, plans events with crew and pack lists, and prepares the documents you
send to sound engineers and venues: input list, stage plot, signal flow, RF plan, site plan and schedule. It runs in
the browser on desktop and mobile, can be added to the home screen, and one account works with several companies –
each of them sees only its own data.

I'm Slovak, so RigTrack is developed in Slovak too: the app is available in English and Slovak (it asks on first
open and can be switched any time), while printed documents are in Slovak for now.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/en/stage-plot.png" alt="Stage plot" /><br /><sub><b>Stage plot</b> – stage to scale with channels from the input list</sub></td>
    <td width="50%"><img src="docs/screenshots/en/synoptic.png" alt="Signal flow" /><br /><sub><b>Signal flow</b> – connections, cables and lengths</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en/rf-plan.png" alt="RF plan" /><br /><sub><b>RF plan</b> – intermodulation, TV channels and suggested frequencies</sub></td>
    <td><img src="docs/screenshots/en/dmx.png" alt="DMX patch list" /><br /><sub><b>DMX patch list</b> – from the lights of an event, with address checks</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en/plan.png" alt="Warehouse plan" /><br /><sub><b>Warehouse plan</b> – racking, pallets, truss and rooms</sub></td>
    <td><img src="docs/screenshots/en/rack.png" alt="Racking from the front" /><br /><sub><b>Racking from the front</b> – shelves, pallets and the cases on them</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en/truss.png" alt="Truss in the warehouse" /><br /><sub><b>Truss in the warehouse</b> – stacks seen from above and from the front</sub></td>
    <td><img src="docs/screenshots/en/case-layout.png" alt="Case layout" /><br /><sub><b>Case layout</b> – drawers and compartments</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en/sheet-cables.png" alt="Contents of a cable case" /><br /><sub><b>Case contents</b> – everything packed inside, with quantities</sub></td>
    <td><img src="docs/screenshots/en/pack.png" alt="Pack list" /><br /><sub><b>Pack list</b> – ticked off while loading and on the way back</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en/stage.png" alt="Nivtec stage" /><br /><sub><b>Nivtec stage</b> – decks, legs and build order</sub></td>
    <td><img src="docs/screenshots/en/ip.png" alt="IP table" /><br /><sub><b>IP table</b> – devices on the network, A4 / A5 printout</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en/invoice.png" alt="Invoice" /><br /><sub><b>Invoices</b> – advance and final, from a quote</sub></td>
    <td><img src="docs/screenshots/en/rating.png" alt="Client rating" /><br /><sub><b>Rating</b> – the client rates the event through a link</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/en/kanban.png" alt="Tasks" /><br /><sub><b>Tasks</b> – kanban by priority, status or person</sub></td>
    <td><img src="docs/screenshots/en/calendar.png" alt="Calendar" /><br /><sub><b>Calendar</b> – events of all your companies and clashes</sub></td>
  </tr>
</table>

<sub>Screenshots use a sample company and made-up data.</sub>

## Latest

| Version | What's new |
|---|---|
| **14.21** | Costs and profit in quotes with equipment hired from another company |
| **14.20** | Tidy up purchased equipment: confirm item by item what you really have |
| **14.19** | Labels with a barcode as well as a QR code |
| **14.18** | Assign barcodes and RFID tags to many kinds of gear in one go; hired gear in quotes |
| **14.17** | Barcodes and RFID tags: assign them to equipment and scan them with a camera or a reader |
| **14.16** | Several invoices and credit notes at once, purchase statistics by year, purchases that were not for you |
| **14.15** | People keep their own gear even when a company deletes it |
| **14.14** | Gear hired from another company on the event, with pack list and costs |
| **14.9** | Protection against flooding with notifications and e-mails |
| **14.8** | Security: stricter access between companies; the database upgrade script keeps the current rules |

The full list of changes is in [CHANGELOG.en.md](CHANGELOG.en.md) and in the app under **What's new**.

---

## Features

### Equipment

- Devices, cables, lights, audio, truss, staging and consumables – each kind has its own fields (cable length and
  connector, DMX modes of a light, box dimensions, rack units and depth…).
- Manufacturer from a brand list, model, serial and inventory number, MAC and IP, Thomann article number with a link;
  photos can also be pasted with Ctrl+V.
- Piece-by-piece records (#1, #2… or your own numbers) with a history for every piece; small items are only counted.
- Colour stripe by category, service intervals and operating hours, minimum stock for consumables.
- A whole set of cables at once by length with colours, who made the cables or whether they were bought ready-made.
- History of purchases, service, loans and events, return on investment, sold equipment for your accountant.
- Availability day by day across events, loans and service, with missing pieces marked.
- Networks – Wi-Fi with a QR code, IP and MAC addresses of equipment, printed IP table.
- Software and licences, Excel export and import, inventory poster.

### Cases and warehouse

- Contents, weight, dimensions, location and item-by-item content checks (who and when).
- Case templates, case labels and contents sheets (also by layout, with photos), printed all at once as a ZIP.
- Case layout – drawers and compartments and what lies where; one layout for a whole set.
- Stocktake by scanning QR codes, barcodes or RFID tags – what is missing, what is out and what is extra.
- Warehouse plan – racking with shelves and pallets, pallets on the floor, truss in stacks, where each case is.

### Events and loans

- Loan: reservation → hand-over → return, date clashes guarded by the database, delivery note.
- Discounts for longer rentals (from N days −X %) and an invoice for items that did not come back.
- Gear hired from other companies on the event: covers shortages, goes into the pack list, return and costs.
- Event: gear and whole cases, crew, multi-day programme, organiser, transport, photos and documents.
- Pack list with reminders (4 speakers → 4 NL4 cables), event packages and templates, substitutes from the warehouse.
- Indoor / outdoor, power, weather forecast for outdoor events.
- Import from Capture (Equipment Report), recurring events based on last year's.
- Freelancers confirm dates through a link, DJ gigs, client rating and event profit.
- Calculators: Nivtec stage, delay (tops ↔ subs, delay tower, cardioid, end-fire), LED walls, loading plan.

### Show documents

- **Input / output list** – channels with microphone, stagebox, phantom and colour, outputs with mixes; warnings,
  CSV, draft from a PDF rider and a scene file for Behringer X32 / M32. Editable as a table with paste from Excel or
  Google Sheets (also the DMX patch). Microphones and stands only within what you own.
- **19" racks** – front and rear layout by drag and drop, weight, power draw, depth, PDF and templates.
- **Stage plot** – stage to scale with channels from the input list, PDF A4 / A3.
- **Signal flow** – block diagram with signal, cable and length, cable summary.
- **RF plan** – 3rd and 5th order intermodulation, TV channels, suggested frequencies, spectrum, CSV and a file for
  Shure WWB.
- **Site plan** – map with markers and cable routes; cables are added to the pack list.
- **Schedule** – get-in, soundcheck, performances and changeovers by day, by stage at festivals.
- **Versions and sharing** – every document has versions and a read-only link for a particular recipient with an
  expiry date, a view log and highlighted changes.
- **Tours** – documents are copied to the next stops. **Rental requests** – several rental houses at once, answers
  compared.

### Service, vehicles and purchasing

- Repairs and inspections with attachments and costs, directory of service companies.
- Vehicles: roadworthiness and emission tests, motorway vignette, insurance, refuelling and cargo space.
- Purchases with items that become equipment: several Thomann invoices and credit notes imported at once, second-hand
  purchases, purchases made for someone else, and yearly statistics by shop, shipping and discounts.

### Quotes, contracts and invoices

- Quotes built from the gear of an event, with versions and a link where the client can accept them.
- Contracts from event data, signed through a link.
- Advance and final invoices with the advance deducted, IBAN and payment reference; an issued invoice cannot be changed.

### Company and people

- Staff with skills and availability, certifications, rewards and a monthly statement.
- Own gear of team members, also in several companies at once; a company can only delete it from itself.
- Tasks (list and kanban), suggestions, calendar with .ics export, notifications and change history.
- Statistics, weekly e-mail summary, bug reports, 30-day recycle bin, company backup to Excel.
- Roles and permissions with per-member exceptions, sign-up by invitation only, two-factor sign-in.
- Light and dark mode, English and Slovak, demo company with sample data.

---

## Security

Companies are separated and every permission is enforced by the database (Row Level Security in Supabase); the app
only hides controls that would be refused anyway. An admin always has everything, so a company cannot lock itself out.
Only the public Supabase publishable key belongs in the app, never the service-role key.

## Limitations

- It needs an internet connection – data is read from and written to the database directly. Only the pack list also
  opens offline and sends the ticks later.
- Printed documents (quotes, contracts, invoices, labels and sheets) and the column names in Excel files are mostly
  Slovak for now.
- The loading plan, warehouse plan, Nivtec stage and the Delay and LED calculators are still in development – check the
  results.
- Importing gear into an event so far understands only the Equipment Report from Capture.
- Weather comes from Open-Meteo, distances and maps from OpenStreetMap (Nominatim, OSRM); only the place and dates of
  the event are sent.
- Photos and documents are kept in Supabase Storage.

---

## Getting started

```bash
npm install
npm run dev
```

The app runs on `http://localhost:5173`. Without a database only the shell without sign-in is shown.

<details>
<summary><b>Connecting Supabase</b></summary>

1. Create a project on supabase.com.
2. **New installation:** run `supabase/baseline.sql` in the SQL Editor – the whole database at once (state after
   migration `0058`), then `supabase/update-all.sql`.
   **Existing database:** `supabase/check-migrations.sql` shows which migrations are missing. The easiest way is to
   paste the whole `supabase/update-all.sql` (migrations from `0086` to the latest and the fixes `0071`, `0072`) – it
   can be run repeatedly. Older migrations `0020`–`0048` are in `supabase/upgrade/`, `0049` and higher in
   `supabase/migrations/`.
3. In Authentication → URL Configuration set the Site URL and add `<address>/auth/update-password` to Redirect URLs.
4. Keep e-mail confirmation (Authentication → Sign In / Providers → Email → Confirm email) **on** – company
   invitations are tied to the confirmed address.
5. In Authentication → Providers → Email set the password requirements (lower and upper case letters, digits and
   symbols).
6. Copy `.env.example` to `.env.local` and fill in the Project URL and the publishable key.

</details>

<details>
<summary><b>Sign-up by invitation only</b></summary>

In Supabase turn on **Authentication → Hooks → Before User Created → Postgres function →
`public.hook_require_invitation`**. Then only an e-mail that has an invitation to some company can create an account
(an admin adds it in Settings → Members). Without the hook anybody can register, they just see no company without an
invitation.

</details>

<details>
<summary><b>E-mails – bug reports and weekly summary</b></summary>

1. Mark yourself as the developer (in the SQL Editor, once):
   `insert into public.app_developers (user_id) select id from auth.users where email = 'your@email';`
2. Create an account on resend.com, verify the sender domain and create an API key.
3. Deploy the functions with the Supabase CLI from the repository root:
   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase functions deploy notify-bug-report
   npx supabase functions deploy notify-new-event
   npx supabase functions deploy weekly-digest --no-verify-jwt
   npx supabase secrets set RESEND_API_KEY=re_... BUG_REPORT_FROM="RigTrack <bugs@your-domain.com>" APP_URL=https://<user>.github.io/RigTrack
   ```

Until the functions are deployed, reports are only saved and shown in the app. The weekly summary uses the same secret
and address from Vault as push notifications; without them save `weekly_digest_url` and `weekly_digest_secret` to
Vault and set the same string as `WEEKLY_DIGEST_SECRET` in Edge Functions → Secrets.

</details>

<details>
<summary><b>Push notifications on mobile</b></summary>

The easiest way is the guide in the app: **Choose a company → Developer → Push notifications – setup**.

1. Generate the keys with the button in the guide (they are created in the browser and not stored anywhere).
2. Save them in Supabase → Edge Functions → Secrets: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
   (mailto:…), `PUSH_WEBHOOK_SECRET` – only there, never in the code or `.env`.
3. Deploy the `send-push` function (code from `supabase/functions/send-push/index.ts`) with **Verify JWT** turned off.
4. Run the SQL from the guide in the SQL Editor – it saves the function address and the secret to Vault.
5. Check with the button in the guide. Everyone then turns notifications on in **Settings → Account** (on iPhone only
   from the app added to the home screen, iOS 16.4+).

</details>

<details>
<summary><b>Automatic database backup</b></summary>

Every Sunday night the GitHub Action `Záloha databázy` (database backup) downloads the whole database with the
Supabase CLI, **encrypts it** (GPG, AES-256) and stores it as a run artifact for 30 days. The backup is never stored
in the repository.

1. In GitHub → Settings → Secrets and variables → Actions add `SUPABASE_DB_URL` (Session pooler connection string from
   Supabase → Connect) and `BACKUP_PASSPHRASE` (a long random password, keep a copy elsewhere too).
2. Try it: Actions → Záloha databázy → Run workflow.
3. Restore: `gpg --decrypt rigtrack-backup.tar.gz.gpg > rigtrack-backup.tar.gz && tar -xzf rigtrack-backup.tar.gz`.

</details>

<details>
<summary><b>Deploying to GitHub Pages</b></summary>

The workflow `.github/workflows/pages.yml` runs the tests, builds the app and deploys it on every push to `main`.

1. **Settings → Pages → Source: GitHub Actions**.
2. **Settings → Secrets and variables → Actions → Variables** – `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. In Supabase → Authentication → URL Configuration add `https://<user>.github.io/RigTrack/` and
   `https://<user>.github.io/RigTrack/auth/update-password`.

The app runs in the `/RigTrack/` subfolder (the `BASE_PATH` variable at build time).

</details>

<details>
<summary><b>Deploying to your own server</b></summary>

Docker + Cloudflare Tunnel: no open ports and no certificates to manage.

1. `npm run package` creates the `release/` folder.
2. Copy it to the server and run `docker compose up -d` in it – the app runs on port 8080.
3. In the Cloudflare tunnel add a Public Hostname (e.g. `rigtrack.your-domain.com`) with the service
   `http://server-IP:8080`.

To build directly on the server: clone the repository, copy `.env.example` to `.env` and run
`docker compose up -d --build` (with your own tunnel add `TUNNEL_TOKEN` and `--profile tunnel`).

</details>

---

## For developers

| Command | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run build` | type check and production build |
| `npm run preview` | preview of the production build |
| `npm run package` | `release/` bundle for deployment |
| `npm run lint` | ESLint |
| `npm test` | tests (Vitest) including database tests in PGlite |
| `npm run db:update` | regenerates `supabase/update-all.sql` after adding a migration |

- `src/features/<module>/` – `model.ts` (rules and calculations with tests), `api.ts` (queries) and screens.
- `src/lib/`, `src/components/` – navigation, permissions, translations (`src/lib/i18n-en.json`), formatting and UI
  parts.
- `supabase/migrations/` – database changes, `supabase/tests/` – access rule tests (run in memory).
- `e2e/` – browser tests (Playwright); `SHOTS=1 npx playwright test e2e/screenshots.e2e.ts --project=pc` retakes the English screenshots.
- The code is written in Slovak where it talks to people: texts are wrapped in `tx()` / `tf()` and translated through
  the dictionary.
- The version comes from `package.json`; a new version adds an entry to [CHANGELOG.md](CHANGELOG.md) and
  [CHANGELOG.en.md](CHANGELOG.en.md) and a row to “Latest” in both READMEs.

---

Made by **DejvoLD** © 2026
