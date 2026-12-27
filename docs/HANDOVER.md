# Handover

Notes for the person who deploys CompileX. They grow with each phase and are completed at the end. Remove this file and `PROGRESS.md` before merging.

## Before merging

- Delete the branch `screenshots`. GitHub Actions saves pictures of every page there. It has its own history with one commit and must never be merged.
- Remove the job `screenshots` from `.github/workflows/ci.yml`. It is the only job that may write to the repo.

## Environment variables

All of them belong to the backend. "Where" says where to get the value. Never write a secret into the repo or a chat.

| Name | What it is | Where | Secret |
|---|---|---|---|
| `DATABASE_URL` | Postgres for the running API: transaction pooler, port 6543, user `compilex_app.<project-ref>` | Supabase, Connect, with the password of `compilex_app` | yes |
| `MIGRATION_DATABASE_URL` | Postgres for the commands below: session pooler, port 5432, same user. Only needed on the computer that runs them | same place | yes |
| `DATABASE_CA_CERT` | Certificate of the database server. Remote databases are refused without it | Supabase, Database settings, SSL configuration | no |
| `SUPABASE_URL` | Address of the Supabase project | Supabase, API settings | no |
| `SUPABASE_SECRET_KEY` | Key that starts with `sb_secret_`. It can read and change every login, so it stays in the backend | Supabase, API keys | yes |
| `APP_URL` | Address of the live site, used in emails | the Vercel domain | no |
| `SESSION_SECRET` | Key for the stored codes. A new value makes open email codes and all recovery codes useless. Nobody is signed out | `openssl rand -hex 32` | yes |
| `ENCRYPTION_KEY` | Encrypts the secrets of the two-step sign-in. If it is lost or changed, nobody can use two-step sign-in any more | `openssl rand -base64 32` | yes |
| `GMAIL_USER` | Mail account that sends the codes | the Gmail address | no |
| `GMAIL_APP_PASSWORD` | App password of that account, not the normal password. Google offers it only with 2-Step Verification | Google account, Security | yes |
| `CRON_SECRET` | Lets only Vercel start the nightly job | any random text with 16 characters or more | yes |

`DATABASE_MAX_CONNECTIONS` is optional and 1 by default, which is right for Vercel. `PORT` and `EMAIL_FOLDER` are only for a computer. In production the API does not start when something is missing, and names what it misses.

## Commands

They read `backend/.env`.

| Command | What it does |
|---|---|
| `npm run migrate --workspace backend` | Creates or updates the tables in the schema `compilex` |
| `npm run seed --workspace backend` | Adds the sample people, or brings them up to date. It can run again at any time |
| `npm run make-admin --workspace backend -- name@example.com` | Makes an existing CompileX account an admin. Two-step sign-in is needed before the admin pages open |

The demo needs no reset command. Every visitor has a private copy, and the nightly job removes old ones.

## To test with the real Supabase project

Everything here passes with the same login server on a computer (version 2.200.0) and a local Postgres 17. The live project may answer differently.

1. The migration and the sample people, as `compilex_app`, through the pooler and with the certificate.
2. Sign up with a new address. The login appears in Supabase with `app_metadata.app = "compilex"`, and Supabase sends no email itself.
3. A password that is too weak for the rules of the project. We ask for 10 characters, a letter from a to z and a digit. If the project asks for more, the page says so and another password works with the same code. Check the rules under Authentication, Sign In / Providers, Email. If they ask for more than ours, change `newPasswordSchema` and `newPasswordRule` in `shared/src/account.ts`.
4. Sign in with a password, with an email code, with two-step sign-in, and reset a password.
5. Sign in with a login that was made in another app. The page "Welcome to CompileX" opens, and the password still works in the other app.
6. Change the password here. It also changes in the other app, which may ask for a new sign-in.
7. Delete a CompileX account. The login still works in the other app.
8. Several people sign in within a minute. The login service limits calls per address, and all calls come from the addresses of Vercel.

## To test on the live site

1. A code arrives from Gmail within a minute and not in the spam folder.
2. The limits count the address of the visitor and not one of Vercel. Two networks must not share a limit.
3. The session cookie is called `__Host-compilex`, and a sign-in stays after closing the browser.
4. The nightly job runs: Vercel shows a call to `/api/cron/nightly` with the answer 200.

## Vercel settings

- If Vercel builds every branch, tell it to ignore `screenshots`. There is no app in it.
