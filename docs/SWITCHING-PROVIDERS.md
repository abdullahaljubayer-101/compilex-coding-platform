# Switching providers

CompileX uses Supabase for the database, the logins and the files, but only a few files know that. This page says what to change when one of these services goes away.

## How it is built

- `backend/src/ports/` holds one small interface for each service. The business code in `services/` knows only these. A lint rule stops it from importing an adapter.
- `backend/src/adapters/` holds one folder for each real service, and one that keeps everything in memory.
- `backend/src/container.ts` picks the adapter for each interface. It is the only file of the running site that does.
- `backend/tests/contract/` holds one list of tests for each interface. Every adapter has to pass the same list.

So every switch has the same five steps:

1. Write a new adapter in `backend/src/adapters/<name>/` that fulfills the interface.
2. Run the contract tests against it. Copy one of the small test files that are there, like `supabase-storage.test.ts`.
3. Pick it in `container.ts`, and add its settings to `backend/src/config/environment.ts` and `backend/.env.example`.
4. Move the data that is there already.
5. Remove the old adapter, its package and its settings. Update the privacy page (`frontend/src/features/info/PrivacyPage.tsx`), because it names the companies that get data.

The website needs no change besides that page. It talks only to our own API.

What was really tried: the adapters for the memory, Postgres 17, the login server and the file server of Supabase pass the contract tests. The steps for MySQL, S3 and another login service are a plan that nobody has carried out yet.

## The database

### To another Postgres

No code changes. Any Postgres 17 works, at another company or on an own server.

1. Make an empty database, and a role with a schema, as `DATABASE.md` says under "Schema and role".
2. Stop the site, or accept that what people do from now on is lost.
3. Copy the schema. `pg_dump` must be version 17 or newer:

   ```bash
   pg_dump "<old session address>" --schema=compilex --no-owner --format=custom --file=compilex.dump
   pg_restore --dbname="<new address>" --schema=compilex --no-owner compilex.dump
   ```

4. Set `DATABASE_URL`, `MIGRATION_DATABASE_URL` and `DATABASE_CA_CERT`, and release again.
5. Run `npm run migrate --workspace backend`. It must say that the database is up to date.

Leave out a pooler if the new database has none. Then look at `DATABASE_MAX_CONNECTIONS`: each instance of the API opens that many.

### To MySQL

This is the largest switch. It means a new folder `adapters/mysql/` with the same files as `adapters/postgres/`.

| Part | What to do |
|---|---|
| `connection.ts` | Kysely has a `MysqlDialect`, with the package `mysql2`. In MySQL a schema is a database, so `WithSchemaPlugin("compilex")` can stay |
| `migrations/` | One new first migration with all tables as they are today. `text` becomes `mediumtext` where it can be long, `timestamptz` becomes `datetime(3)` in UTC. MySQL has no `where` in a unique index, so the rules that use one need a generated column |
| `repositories/` | Copy them, and change what only Postgres knows, see below |
| `database.ts` | Transactions work the same way. Use the level "read committed", which Postgres has by default |
| `scripts/migrate.ts` and `scripts/with-database.ts` | They connect to Postgres directly, so they need the new connection too |

Only Postgres knows these, and all of them are inside `adapters/postgres/`:

| In the code | In MySQL |
|---|---|
| `onConflict(...).doUpdateSet` and `doNothing` | `onDuplicateKeyUpdate`, or `insert ignore` |
| `returning` and `returningAll` | a second query inside the same transaction |
| `forNoKeyUpdate` | `forUpdate` |
| `ilike` | `like`, because MySQL ignores upper and lower case by default. The other way round, texts that must be exact, like slugs and hashes, need the collation `utf8mb4_bin` |
| `sql` with `::`, `octet_length` or `timezone` in `ranking.ts`, `numbers.ts`, `usage.ts`, `learning.ts`, `drafts.ts` and `rate-limits.ts` | the same by hand, with `cast`, `length` and `convert_tz` |

The ids are made in our code, JSON is stored as text and never searched, and there are no functions or triggers. That keeps the rest the same.

To move the rows, read each table with the old adapter and write it with the new one, in the order in which the migrations make them, so that a row always comes after the one it points to.

## The logins

The interface is `AuthProvider`, with four methods: `findLogin`, `createLogin`, `checkPassword` and `setPassword`. Sessions, roles, emailed codes and two-step sign-in are our own already, so they stay as they are.

1. Write the adapter, for example for our own logins: a table with the email address, a hash of the password (argon2id or bcrypt) and a date for the confirmation.
2. Keep the rules that the comments in `ports/auth-provider.ts` ask for. The most important one: `createLogin` never changes a login that somebody can already use.
3. **Move the people.** `users.auth_subject` in our database holds the id of the login. Either the new service takes over the old ids, or this column gets the new ones.
4. **Move the passwords.** Supabase keeps them as bcrypt hashes in `auth.users`. The owner of the project can read them with SQL. Take only people who have a row in `compilex.users`, because other apps use the same list. If the new service cannot take the hashes over, nobody is locked out: "Forgot password" and signing in with an emailed code both work without the old password, as long as `findLogin` knows the address and says that it is confirmed.
5. Change the texts about the shared login: the privacy page, "Delete my account" and "Change password" in the settings. After the switch, a password here is no longer the password of the other apps.

Nobody is signed out by the switch, because the sessions are in our own database.

## The files

The interface is `FileStorage`, with `put`, `read` and `remove`. Only CVs are stored, at most 2 MB each.

1. Write the adapter, for example for S3 or a service that speaks its language. Use a private bucket, and set the content type when a file is saved.
2. `read` must answer null only when the file is really not there. A missing bucket or a wrong key has to be an error, or people would be told that their CV is gone.
3. `remove` ignores files that do not exist.
4. Copy all files under `cv/` with the same names. Our table `files` keeps the name in `storage_key`, so nothing in the database changes.
5. The site has its own limits for the free storage of today: `cvLimits` and the uploads and downloads of a day in `backend/src/policies/limits.ts`. Fit them to the new service.

Links to CVs do not change, because the API reads the file and sends it itself. No address of the storage ever reaches a browser.

## The others

| Interface | Today | How to switch |
|---|---|---|
| `EmailSender` | Gmail through SMTP | Another mail server needs only another host and port in `container.ts`. A service with an API of its own needs a small adapter. Fit the number of emails of a day in `policies/limits.ts` |
| `CodeRunner` | Vercel Sandbox online, Docker on a computer | The new machine must keep every rule in `JUDGE.md`. `backend/tests/judge/` holds the attacks that it has to survive |
| `AiProvider` | Five companies with free plans | `backend/src/adapters/ai/free-models.ts` is the list. A company that speaks the same language as the others is one more entry. Read the rules in `AI-PROVIDERS.md` first |
| Hosting | Vercel | The API is a normal Express app (`npm start --workspace backend`), and the website is a folder with files (`frontend/dist`). Another host has to do four things of `vercel.json`: send `/api` to the API and everything else to the website, add the security headers, and call `/api/health` and `/api/cron/nightly` every day. It also has to set `X-Real-Ip` itself, because the limits count it: look at `trustsAddressHeader` in `backend/src/server.ts` |
