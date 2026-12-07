# Relay

Relay is a local-first, test-safe outreach workspace. It guides a user from résumé-backed profile facts to a ranked directory, reviewed drafts, and a test-only delivery queue. It has its own product design and fictional demo directory; it does not scrape people or send to prospects.

## Stack

- React + Vite frontend and Express API
- Neon-compatible PostgreSQL (`pg`), with additive versioned migrations
- Google ID-token sign-in with server-verified, HTTP-only database sessions
- Development-only demo account, enabled only when `DEMO_MODE=1` and never in production
- PDF.js (`pdfjs-dist`) for in-memory PDF text extraction; TXT resumes work too
- Optional local Ollama inference using `mistral:7b-instruct-v0.3`, Mistral AI’s **Apache-2.0** licensed open-weight instruct model
- Optional Mailpit SMTP delivery through Nodemailer

## Setup

1. Install Node.js 20+, PostgreSQL/Neon access, and optionally [Ollama](https://ollama.com/) and Mailpit.

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env`. Use the Neon URL exactly as issued—do not add a leading character or whitespace.

   ```env
   DATABASE_URL=postgresql://...your-neon-url...?sslmode=require
   SESSION_SECRET=a-long-random-secret
   CLIENT_ORIGIN=http://localhost:5173
   NODE_ENV=development
   DEMO_MODE=1
   OLLAMA_URL=http://127.0.0.1:11434
   OLLAMA_MODEL=mistral:7b-instruct-v0.3
   MAILPIT_HOST=127.0.0.1
   MAILPIT_PORT=1025
   ```

3. Migrate and seed. Migrations preserve existing rows; the seed is idempotent and only maintains fictional demonstration people.

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

4. Optional local tools:

   ```bash
   ollama pull mistral:7b-instruct-v0.3
   mailpit --smtp 1025 --listen 8025
   ```

5. Run Relay:

   ```bash
   npm run dev
   ```

Open `http://localhost:5173`; Mailpit is normally available at `http://localhost:8025`.

## Authentication and demo path

Google OAuth is optional for development. Configure a Google Web OAuth client with `http://localhost:5173` as an authorized JavaScript origin and set `GOOGLE_CLIENT_ID` for real sign-in.

Without Google Cloud credentials, set `DEMO_MODE=1` and select **Use the local demo workspace**. The demo account is a dedicated `google_sub`, so its data is isolated by the same user-scoping rules as normal accounts. The endpoint refuses to operate when `NODE_ENV=production`.

## Data, ranking, and generation

### Startup shortlist

The **Startups** tab is a static, client-side research shortlist. It contains 15 selected companies, their city, product summary, YC source link, and a first-person fit note connected to the project owner's Buddy voice assistant, RAG chatbot, Amora payments, Shopify apps, or Relay experience. It supports text search and a city filter, is deliberately separate from People and all email flows, and does not assert that any company is hiring. The directory source is [YC's India company directory](https://www.ycombinator.com/companies/location/india); Cashfree uses its [dedicated YC profile](https://www.ycombinator.com/companies/cashfree-payments).

Relay seeds a clearly labeled fictional directory. Users can add private contacts or import CSV rows (`name`, `role`, `company`, `location`, `email`, `education`, `facts`); imports preview validation first and deduplicate by user/name/company.

Ranking gives most weight to confirmed user facts that overlap a prospect’s supplied factual tags. A smaller role-fit score is shown as a **role match**, not a claimed shared background. User-owned contacts, drafts, shortlists, delivery records, notes, and sessions are scoped by user ID. Résumé bytes are never persisted: PDF/TXT text is extracted in memory, and only user-confirmed facts are saved. Selecting a résumé attachment records its filename only; Relay does not retain the raw file.

When Ollama is available, it proposes source-backed résumé facts and drafts based solely on confirmed profile/prospect facts. If unavailable, Relay labels and uses a deterministic template fallback. Templates include initial outreach, follow-up, and thank-you notes.

## Delivery safety

Relay prohibits contact with prospect addresses in assignment mode. A scheduled item is a persistent queue entry that ultimately delivers only to the signed-in user’s verified email through Mailpit (when configured), or records a local simulation when it is not. Duplicate sends share one outreach record per user/prospect; scheduling can be cancelled. Pipeline states include Draft, Scheduled, Test sent, Replied, Meeting booked, Closed, and Failed. Replies, meetings, notes, and reminders are manual records and are labeled as such.

## Feature checklist

- [x] In-memory PDF/TXT résumé extraction and fact review
- [x] Manual profile path and confirmed fact persistence
- [x] Ollama generation with deterministic fallback
- [x] Fictional directory, private contacts, CSV preview/import, dedupe, search/ranking
- [x] Prospect details, shared-vs-role match reasons, drafts/history API, shortlist API
- [x] Initial/follow-up/thank-you generation API and editable saved drafts
- [x] Persistent scheduling queue, cancellation API, Mailpit-only self test, delivery status
- [x] Manual pipeline statuses, notes, reminders, and outreach event records
- [x] Google authentication plus development-only isolated demo account

## Two-minute demo

1. Start Mailpit, run migrations/seed, start Relay, and choose the local demo workspace.
2. Open **Profile**, upload a short PDF/TXT résumé, review source-backed facts, choose the ones to confirm, add a goal, and confirm.
3. Open **People**, inspect ranking reasons, or add/import a fictional contact CSV.
4. Open a prospect, review their background and match facts, then draft an email. Generate with Ollama if available or use the clearly labeled deterministic fallback; edit and save.
5. Schedule a future test or send an immediate local test. Inspect it in Mailpit and then open **Outreach** to update notes, reminders, or manually recorded outcomes.

## Verification and limits

Run `npm run check` for the Vite build. A real Google account, a valid Neon URL, Ollama, and Mailpit are environment-owned integrations and are not required for the frontend build. The repository cannot verify external SMTP delivery or model inference until those local services are configured. No real prospect email is supported.

## Production deployment

Relay’s production Express process serves the built Vite app and `/api` from the **same HTTPS origin**. Vite’s `/api` proxy remains development-only. Express trusts one reverse proxy hop, honors the host-provided `PORT`, sends secure HTTP-only cookies, and exposes:

- `GET /healthz` — process liveness; does not check the database
- `GET /readyz` — returns `200` only when Neon is reachable, otherwise `503`

Set these exact values in the host’s secret/environment manager (never in `VITE_*` variables or client code):

```env
NODE_ENV=production
PORT=3001
DATABASE_URL=postgresql://...neon-pooled-runtime-url...
DATABASE_URL_DIRECT=postgresql://...neon-direct-migration-url...
SESSION_SECRET=at-least-32-random-characters
GOOGLE_CLIENT_ID=your-production-google-web-client-id.apps.googleusercontent.com
CLIENT_ORIGIN=https://app.example.com
PUBLIC_ORIGIN=https://app.example.com
COOKIE_SAME_SITE=lax
DEMO_MODE=0
WORKER_ENABLED=1
# Optional hosted Ollama; omit both values for deterministic template fallback.
OLLAMA_URL=http://internal-ollama:11434
OLLAMA_MODEL=mistral:7b-instruct-v0.3
OLLAMA_TIMEOUT_MS=35000
# Leave unset in production assignment deployments unless using a test-only SMTP sandbox.
MAILPIT_HOST=
MAILPIT_PORT=1025
MAIL_FROM=relay-test@app.example.com
```

Create a Google **Web application** OAuth client. Add `https://app.example.com` to **Authorized JavaScript origins**. Use this same value for `CLIENT_ORIGIN` and `PUBLIC_ORIGIN`; do not configure `VITE_API_URL` for a same-origin deployment. Google ID tokens are verified server-side against `GOOGLE_CLIENT_ID`; sessions are stored in Neon and survive process restarts.

### Release steps

Run migrations as a discrete release step against the direct Neon URL, after taking a database backup. The running application never runs migrations or seeds automatically.

```bash
npm ci
npm run check
DATABASE_URL_DIRECT="$DATABASE_URL_DIRECT" npm run db:migrate
npm run build
NODE_ENV=production npm run start:prod
```

Do **not** run `npm run db:seed` in production. It is for local/staging fictional demo data only.

For Docker:

```bash
docker build -t relay:release .
docker run --env-file /secure/relay-production.env -p 3001:3001 relay:release
```

Configure the host’s HTTPS reverse proxy to forward `X-Forwarded-Proto`, preserve the `Host` header, and route `/`, `/api`, `/healthz`, and `/readyz` to the same Relay process. Use `/readyz` for readiness checks.

### Queue and delivery behavior

Scheduled jobs persist in Neon. Workers claim due jobs in a transaction with `FOR UPDATE SKIP LOCKED`, so multiple instances do not process the same record concurrently. Set `WORKER_ENABLED=0` for web-only replicas when a separate worker owns delivery. Scheduled delivery remains test-only: the server derives the recipient from the signed-in user and never accepts a prospect address. Without Mailpit/test SMTP configuration, the result is stored as a local simulation rather than pretending email was delivered.

### Rollback

1. Keep the previous container/image available and revert the host to it.
2. Do not roll back an already-applied database migration automatically. All Relay migrations are additive; restore a Neon backup only after an explicit data-recovery decision.
3. Set `WORKER_ENABLED=0` before rollback if delivery behavior needs to be paused. Scheduled records stay durable in Neon.
4. Check `/healthz`, `/readyz`, a signed-in `/api/auth/me` request, and a saved draft before re-enabling workers.

### Dependency review

`npm audit --omit=dev` currently reports five production dependency advisories: direct ranges for `multer`, `nodemailer`, and `csv-parse`, plus transitive `gaxios`/`uuid` through Google authentication. Several available fixes are major-version upgrades. They were not applied automatically during production preparation; upgrade and integration-test those packages in staging before release.
