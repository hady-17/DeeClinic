# Beauty Clinic CRM: CI/CD

| | |
|---|---|
| **Status** | Set up, needs one-time configuration (section 4) |
| **Last updated** | 2026-11-14 |
| **Related** | [03-architecture.md](03-architecture.md) section 11, [04-database.md](04-database.md) section 12 |

## 1. How a change reaches production

```mermaid
flowchart LR
  PR["Pull request"] --> CI["CI checks<br/>GitHub Actions"]
  PR --> Preview["Preview deployment<br/>Vercel"]
  CI --> Merge["Merge to main"]
  Merge --> Prod["Production deployment<br/>Vercel"]
  Merge -->|"if supabase/migrations changed"| Stg["Migrations: staging"]
  Stg -->|"after approval"| PrDb["Migrations: production"]
```

| Stage | Tool | Runs when |
|---|---|---|
| Checks | GitHub Actions, `ci.yml` | Every pull request and every push to `main` |
| Preview deploy | Vercel Git integration | Every pull request, for each app |
| Production deploy | Vercel Git integration | Push to `main` |
| Database migrations | GitHub Actions, `migrations.yml` | Push to `main` that changes `supabase/migrations/**`, or run by hand |

Deploys are done by Vercel, not by GitHub Actions. That keeps secrets out of the repository and gives previews for free. GitHub Actions adds the checks and the database step.

## 2. What the checks do

`ci.yml` has two jobs, and both must pass:

1. **Typecheck, lint, test, build.** The same four steps as `npm run ci`, so you can run exactly what the pipeline runs before you push. The build uses placeholder values for the three `NEXT_PUBLIC_*` variables. Nothing in CI talks to a real Supabase project.
2. **Dependency audit.** `npm audit --omit=dev --audit-level=high`. It looks only at packages that ship to users. A high-severity advisory fails the run, which is the point: fix it, or add an `overrides` entry as was done for `path-to-regexp`.

Runs for the same branch cancel each other, so only the newest push is checked.

## 3. Database migrations

- Files in `supabase/migrations` are the source of truth. An applied migration is never edited. A fix is a new file.
- A merge that changes them runs **staging** automatically, then **production** after a person approves it in GitHub. Each job first prints what it would run (`supabase db push --dry-run`), then applies it.
- Production only runs when the repository variable `PRODUCTION_ENABLED` is `true`. Until a production project exists, the pipeline stops after staging.
- Only one migration run happens at a time, and a run is never cancelled halfway.
- Migrations must work on a database that already holds real data. Add columns with defaults, backfill in a separate migration, and never drop something the running app still reads. The deployed app and the new schema are briefly out of step, so make each step safe on its own.

## 4. One-time setup

**GitHub**

1. The project lives at `github.com/hady-17/DeeClinic`. Push `main` there.
2. Settings > Environments: create `staging` and `production`. On `production`, turn on **Required reviewers** and add yourself.
3. In each environment add the secrets `SUPABASE_ACCESS_TOKEN` (a personal access token from the Supabase dashboard) and `SUPABASE_DB_PASSWORD`, and the variable `SUPABASE_PROJECT_REF` for that environment's project.
4. When a production project exists, add the repository variable `PRODUCTION_ENABLED` = `true`.
5. Settings > Branches: protect `main`. Require the **Typecheck, lint, test, build** and **Dependency audit** checks to pass, and require a pull request before merging.

## 4a. Deploying to Vercel for the first time

The whole clinic is **one Vercel project**: the web app, which also serves the API at `/api/v1`. One project, one address, one set of variables, and no cross-site (CORS) setup.

### How it fits together

The API is still its own package (`apps/api`), tested on its own, and still runs as a separate server in local development (`npm run dev:api`). In production, one catch-all route in the web app, [apps/web/src/pages/api/v1/[...path].ts](../apps/web/src/pages/api/v1/%5B...path%5D.ts), hands every `/api/v1/...` request to the same Express app. CI builds the app and checks that it serves the API (`npm run smoke -w @deeclinic/web`) on every pull request.

### Step 1: create the project

1. Vercel dashboard > **Add New > Project**, and import `hady-17/DeeClinic`.
2. **Root Directory:** `apps/web`. Tick **Include source files outside of the Root Directory** (the app uses `apps/api` and `packages/shared`).
3. **Framework Preset:** Next.js (detected). Leave the build settings alone.
4. **Environment variables:**

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | The project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The publishable key |
| `SUPABASE_URL` | The project URL (again, for the server) |
| `SUPABASE_SECRET_KEY` | The secret key. **Server only** |
| `SUPABASE_PUBLISHABLE_KEY` | The publishable key |
| `CRON_SECRET` | A random string of 16 or more characters |
| `PASSCODE_PEPPER` | A random string of 32 or more characters. A different one per environment, kept in the password manager. Changing it invalidates every passcode |
| `WEB_ORIGIN` | The site's address, for example `https://deeclinic.vercel.app`. Used in password-reset and invite emails |

Do **not** set `NEXT_PUBLIC_API_URL`. Left out, the app calls its own address.

Make a random string with:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

5. **Deploy.**

### Step 2: point the emails at it

1. Once you know the address, make sure `WEB_ORIGIN` matches it and **redeploy** (variables are read at build time).
2. **Supabase > Authentication > URL Configuration:** set the **Site URL** to the address and add `https://<your-address>/reset-password` to the redirect URLs.
3. Switch off public sign-ups, and set up custom SMTP, as in the README.
4. Make sure the database has every migration (section 3) and that the first owner exists (README, "The first owner").

### Step 3: check it

1. `https://<your-address>/api/v1/health` answers `{"status":"ok", ...}`.
2. Sign in, set your passcode under *My passcode*, book an appointment and open it.
3. If a page says "Could not load", open the browser's network tab and look at the red request to `/api/v1/...`. A 500 usually means a server variable is missing or misspelled. The Vercel project's **Logs** show the exact message.

### Variables, in short

Set them separately for Production and Preview. Everything beginning with `NEXT_PUBLIC_` is visible to anyone who opens the site, so the secret key and the pepper must never have that prefix.

### From the command line instead

```
npx vercel login
cd apps/web && npx vercel link && npx vercel --prod
```

After the first deployment, every push to `main` deploys by itself.

## 5. Rolling back

- **App:** in Vercel, promote the previous deployment. This takes seconds and needs no code change.
- **Database:** write a new forward migration that undoes the change. Do not edit or delete one that has been applied.

## 6. Local checks before pushing

```
npm run ci
```

Runs typecheck, lint, tests and build, the same as the pipeline.

## 7. Not covered yet

- **Browser tests.** The plan calls for Playwright on the critical flows (login, book, complete a visit, sell a package, record a payment). They need a test database and are added with Phase 2.
- **Error tracking and alerts.** Still an open question in the architecture document.
- **Scheduled cleanup.** Old idempotency keys and rate-limit rows are not yet removed on a schedule. This belongs with the daily cron job in Phase 3.
