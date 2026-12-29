# Architecture

CompileX is one repository and one Vercel project with two separate apps. The browser talks only to our API. The API is the only part that talks to a database, a login service, file storage, email, the code sandbox or an AI provider.

```
Browser
  |  same domain, no CORS
  v
Vercel project (Vercel Services)
  |-- /api/*  -> backend   Express + TypeScript
  |-- /*      -> frontend  React + Vite (static files)
                  |
                  backend only
                  v
     Postgres | Auth | Storage | Gmail | Sandbox | AI providers
```

## Folder layout

```
vercel.json              services, rewrites, headers, cron entries
package.json             npm workspaces and the scripts that run everything
shared/                  Zod schemas and types used by both apps, nothing else
frontend/
  src/
    app/                 the list of pages, and who may open them
    api/                 one typed client, one file of query hooks per feature
    features/            one folder for each part of the site, like practice or jobs
    components/          small shared pieces (ui/ holds only what is used)
    hooks/, lib/         small helpers
    index.css            colors, fonts and base styles
backend/
  src/
    server.ts            starts the app
    container.ts         the ONE file that picks an adapter for each interface
    config/              reads and checks environment variables
    http/                routes, middleware, error format, the reference at /api/docs
    policies/            permissions.ts, the one readable permission table
    services/            business rules, one folder per feature
    ports/               the interfaces (no outside package is imported here)
    adapters/
      postgres/          repositories, migrations, Postgres-only SQL
      supabase/          login and file storage
      smtp/              emails through Gmail
      local/             emails as files, and a stand-in for the assistant
      runner/            code sandbox: Docker for a computer, Vercel Sandbox live
      ai/                the free models and one adapter for all of them
      memory/            in-memory version of every interface
  judge/                 the machine that runs code of visitors: recipe and runner script
  content/               problems, courses and tutorials as readable files
  scripts/               migrate, seed, make admin, judge image, judge snapshot, ask the AI models
  tests/                 contract, service, api, judge, live (only by hand)
e2e/                     browser tests
docs/
```

Rules that a lint rule or test checks:

- `routes -> services -> ports`. A service never imports from `adapters/`. Only `container.ts` does.
- Each page of `frontend/` is a file of its own that the browser loads when somebody opens it. Only the home page is in the first download. When a file is gone after a deployment, the page offers to load again.
- `frontend/` has no Supabase package, key or URL. A test searches the source and the built files. Only the text of the privacy page names the company.
- `shared/` imports only Zod.

## Interfaces

Shown short. Every method takes and returns our own types, never a type from an outside package.

```ts
interface AuthProvider {
  findLogin(email): Promise<{ subject: string; isConfirmed: boolean } | null>;
  createLogin(email, password): Promise<{ subject: string } | null>;   // null: somebody already uses this email
  checkPassword(email, password): Promise<{ subject: string } | null>;
  setPassword(subject, newPassword): Promise<void>;
}

interface FileStorage {
  put(key, bytes, contentType): Promise<void>;
  read(key): Promise<{ content: Uint8Array; contentType: string } | null>;   // files are 2 MB at most
  remove(keys): Promise<void>;
}

interface EmailSender { send(message: { to; subject; html; text }): Promise<void>; }

interface CodeRunner {
  run(job: RunJob): Promise<RunReport>;   // one job = one machine = all its tests. Throws RunnerUnavailable
}

interface AiProvider {              // one free model of one company
  readonly id: string;
  readonly company: string;
  readonly questionsPerDay: number | null;   // our own limit, for credit that has to last a month
  mayServe(country): boolean;       // some free plans are not allowed everywhere
  ask({ instructions, messages }): Promise<{ text; isCut }>;   // throws AiProviderFailed. No place for who asks
}

interface Database {
  readonly repositories: Repositories;                                          // single steps
  transaction<T>(work: (repos: Repositories) => Promise<T>): Promise<T>;        // all or nothing
  check(): Promise<void>;                                                       // a small real query
  close(): Promise<void>;
}

type Clock = () => Date;
```

`Repositories` groups one small interface per subject, like users, sessions, drafts or jobs. `ports/database.ts` has the list.

Repository methods take a `Scope` first: `{ reads: WorkspaceId[], writes: WorkspaceId | null }`. It is made from the session in one place and decides which rows exist for the caller. `DATABASE.md` has the table.

All of them are in `backend/src/ports/`. All AI companies understand the same kind of request, so there is one adapter for them (`adapters/ai/openai-compatible.ts`) and one list with the free models (`free-models.ts`). Switching between them is a business rule and belongs to the service.

`SWITCHING-PROVIDERS.md` says how to replace each of them.

Each interface has an in-memory adapter. The same contract test file runs against the in-memory and the real adapter. The login contract also runs against the real login server of Supabase, in a container with made-up people. Postgres contract tests run on PGlite (Postgres inside Node, no internet) and on a real Postgres in GitHub Actions, there with one and with five connections and as a role that owns only the `compilex` schema.

## Database access

Kysely 0.29 is the query builder. It supports Postgres and MySQL and has a PGlite dialect built in. To keep a later MySQL move cheap:

- ids are UUIDs made in our code, not by the database
- JSON is stored and read as a whole, never searched with database operators
- no database functions, triggers or row-level security
- "insert or update" and row locks live in small helpers inside `adapters/postgres/`

Connections on Supabase:

| Use | Address | Why |
|---|---|---|
| The live API | transaction pooler, port 6543 | made for serverless |
| Migrations and seed | session pooler, port 5432 | Kysely takes a session-level lock (`pg_advisory_lock`) while migrating, which transaction mode does not keep |

- Transaction mode does not support prepared statements, so we never name a query. `pg` only prepares named queries.
- The free plan has a pool of 15 connections, shared by every app in the project. Each API instance opens 1, as Supabase recommends for serverless, and closes it after 5 quiet seconds. So code inside a transaction must use the repositories of that transaction.
- A remote database is only reached with encryption and with a check of the server. That needs the provider's certificate in `DATABASE_CA_CERT`. Settings like `sslmode` in the address are ignored, so they cannot switch the check off.
- No session settings are used. Every query names the `compilex` schema through one Kysely plugin.
- The user name for a custom role on the pooler is `compilex_app.<project-ref>`.

Sources: [connect to Postgres](https://supabase.com/docs/guides/database/connecting-to-postgres), [compute sizes](https://supabase.com/docs/guides/platform/compute-and-disk).

## Sign-in

Our backend owns the session. Supabase Auth only proves who a person is.

- The browser gets one `HttpOnly`, `Secure`, `SameSite=Lax` cookie with a random token. The database keeps only its hash.
- Signing out, or signing out other devices, deletes rows in our `sessions` table. It works at once.
- Every request reads the session, so a suspended user is stopped at once.

Why not use the Supabase session directly: the login is shared with other apps. Supabase's "sign out other sessions" and its authenticator check both end the person's other sessions, which would sign them out of the other apps. (`mfa.verify`: "Upon verifying a factor, all other sessions are logged out", from the types of `@supabase/auth-js` 2.121.0.) For the same reason two-step sign-in is our own: a standard TOTP secret, encrypted in the `compilex` schema, with one-time recovery codes.

### Codes

The 6-digit code is ours. We store only its hash, allow 5 tries and 10 minutes, and each code works once. It proves that a person can read the mailbox, so nothing from Supabase has to be kept beside it. A row is written for every request, also for an unknown address, and the answer and its timing are always the same.

### Sign-up without leaks

1. The person gives an email, a name and a role. The answer is always "We sent you a code". Nothing is created yet, so the shared user list gets no addresses that nobody confirmed.
2. In the background we look up the login and send the code. A known address gets a mail that says so.
3. The person enters the code. Only now may the page say more:
   - New: choose a password. `admin.createUser` makes the login with the confirmed email and this password in one call, with `app_metadata.app = "compilex"`.
   - Known: signed in, the CompileX profile is created, and the old password stays.

**A login that another app created but nobody confirmed** counts as new. It gets the password chosen here, because the older one could have been prepared by a stranger. A real login server showed that such a prepared password would otherwise start to work with the confirmation. A test keeps this closed.

**Looking up a login:** Supabase has no "find by email". We use `auth.admin.generateLink({ type: 'recovery' })`, which sends nothing and answers `user_not_found` for unknown addresses. We throw the link away. (`type: 'magiclink'` would create unknown people.) One side effect: a reset link of another app that is still open for the same person stops working.

**A new password** needs 10 characters, a letter from a to z and a digit. The settings of the shared project can ask for that, so we check it before a code is used. If the login service still refuses a password, for example because it is on a list of stolen ones, the same code works for another try. While the service is asked, the code counts as used, and it is only opened again after a clear "refused". So two requests at the same moment never both get in.

**Checking a password** opens a session at Supabase. We end this one session at once, with the scope `local`.

A new password chosen in CompileX changes the shared login, and Supabase then ends the sessions of all apps that use it. The page says so. "Delete my account" removes all CompileX data and keeps the login.

Sources: [generateLink](https://supabase.com/docs/reference/javascript/auth-admin-generatelink), [updateUserById](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid), and the contract tests, which run against the login server of Supabase (`supabase/gotrue`) in GitHub Actions.

### Other protections

- CSRF: `SameSite=Lax`, plus an `Origin` check, plus a custom header that a plain form cannot send.
- With two-step on, a session is `pending` until the second step. A pending session opens only the second-step route.
- Real admins cannot open the admin area until two-step is on.
- The first admin is made on a computer, with `npm run make-admin --workspace backend`. Admins make others on the site.
- Nobody changes the own role or status, and two admins who change each other wait in line (`lockAdmins`). So one admin is always left.

## Emails

Sent by Gmail SMTP on port 465. Vercel blocks only port 25 ([guide](https://vercel.com/kb/guide/serverless-functions-and-smtp)). Gmail stops at about 500 emails a day ([limits](https://support.google.com/mail/answer/22839?hl=en)), so the site sends at most 300 codes a day. When they are used up, the page says so.

Nobody should be able to use them up alone, because then no one else could sign in with a code or reset a password:

| Limit | Value |
|---|---|
| One email address | 3 in 15 minutes, 10 a day |
| One IP address | 30 an hour, 40 a day |
| All sign-ups together | 180 a day. The other 120 stay free for sign-in and password reset |
| Everything together | 300 a day |

Requests for unknown addresses count too, although no email goes out. Otherwise the limit would show whether an address is known. So someone with 8 or more IP addresses can still use up a day. Password sign-in and the demo work without codes.

## Errors

One shape for the whole API:

```json
{ "error": { "code": "not_found", "message": "This job does not exist.", "fields": {}, "requestId": "..." } }
```

Someone else's private item gives 404, not 403, so ids cannot be probed.

## Security headers

`default-src 'none'` with only our own domain added back, no inline scripts, no outside fonts or scripts, `frame-ancestors 'none'`. Fonts are served from our own domain. The code editor would add a `<style>` tag, so it lives in a shadow root, where it uses a style sheet object instead. Every browser test fails when a page does something that these headers forbid. Markdown is rendered without raw HTML. Logs hold ids, never codes, tokens, emails or user code.

## Vercel facts

| Fact | Value | Source |
|---|---|---|
| Services | Beta, on all plans | [docs](https://vercel.com/docs/services) |
| Function time and body size | 300 s and 4.5 MB on Hobby | [docs](https://vercel.com/docs/functions/limitations) |
| Hobby use | "personal or non-commercial use" only | [terms](https://vercel.com/legal/terms) |
| Cron Jobs | once a day each on Hobby, up to 100, any minute inside the hour, sometimes missed or doubled | [docs](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing) |
| Cron Jobs status | called legacy, will move to Schedules (Beta) later | [docs](https://vercel.com/docs/schedules) |

With `services`, build settings go inside each service, and rewrites and headers stay at the top level. The single-page app needs its own rewrite to `/index.html` inside the frontend service. A local production build with the Vercel CLI keeps the cron entries beside the services. Whether they really run must be checked on the first deployment.

Things that were learned from building it:

- Vercel finds the start file of the API by looking for an import of `express` in it. So `server.ts` makes the Express app itself.
- The Node.js version comes from `engines` in the `package.json` of each service, not from the root.
- A missing file under `/assets/` answers 404 and not the start page, because of the pattern in the rewrite.
- The security headers live only in `vercel.json`. The local preview reads them from there, so the browser tests run with the real ones.

## Main packages

Checked on npm on 27 December 2026.

| Package | Version | Note |
|---|---|---|
| Node.js | 24 | |
| TypeScript | 6.0 | 7.1 is out, but `typescript-eslint` 8.77 supports only versions below 6.1 |
| React | 19.3 | |
| Vite | 8.4 | |
| Tailwind CSS | 4.3 | |
| React Router | 8.5 | |
| TanStack Query | 5.108 | |
| Express | 5.3 | |
| Kysely, pg | 0.29, 8.23 | |
| Zod | 4.6 | |
| CodeMirror | 6 | smaller than Monaco and works on phones. Loaded only on pages with an editor |
| `@vercel/sandbox` | 5.4 | only the live judge uses it |
| Vitest, Playwright | 5.1, 1.66 | |
| ESLint | 10.17 | |

## Environment variables

`backend/.env.example` lists all of them and says where each one comes from. `backend/src/config/environment.ts` checks them when the API starts, and names the ones that are missing or wrong, never their values. Nothing but the backend has any.
