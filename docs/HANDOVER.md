# Handover

Everything that the person who deploys CompileX has to do, in the order in which it has to be done. Go from step 1 to step 13. The last three parts are for later: going back when something fails, and what to do now and then.

This file and `PROGRESS.md` are deleted before the merge, see step 13. **Keep a copy of this file outside the repo**, because you need the last three parts as long as the site is online.

**What was tried:** ✅ means that this step was done, on a computer or by the owner of the site. ⚠️ means that nobody has done it for real yet, because it needs the live accounts. Then do it slowly and compare what you see with what is written here.

## What you need

- A computer with [Node.js 24](https://nodejs.org) and Git. No Docker. For backups also `pg_dump` of Postgres 17 or newer.
- An account at Vercel on the **free Hobby plan**. Keep it there: on a paid plan, code runs cost money.
- The Supabase project that the other demo apps use, with the right to open its SQL editor.
- A Gmail account with 2-Step Verification. It sends the codes.
- About two hours. The test of the judge alone takes 15 to 20 minutes.

Never write a secret into the repo, a chat or an issue. `backend/.env` and `.env.local` are ignored by Git.

## 1. Get the code ✅

```bash
git clone https://github.com/abdullahaljubayer-101/compilex-coding-platform.git
cd compilex-coding-platform
git checkout full-stack
npm ci
cp backend/.env.example backend/.env
```

Look at the last run of GitHub Actions for `full-stack`. Everything must be green.

## 2. Make the schema and the role in Supabase

✅ on Postgres 17 with a role that has the same rights as `postgres` at Supabase. ⚠️ in the live project.

CompileX lives in a schema of its own, and its role can use nothing else. Look first whether both are there already: `select nspname from pg_namespace where nspname = 'compilex'` and `select rolname from pg_roles where rolname = 'compilex_app'`. If yes, go on with step 3.

Make a password with `openssl rand -hex 24`. It has only letters and digits, so it needs no special treatment in an address. Then run this in the SQL editor, and do not save it there, because the password is in it:

```sql
create role compilex_app with login password 'THE-PASSWORD';
grant compilex_app to current_user;
create schema compilex authorization compilex_app;
```

The second line is needed since Postgres 16. Without it, the third one says `must be able to SET ROLE "compilex_app"`.

Under the settings of the Data API, `compilex` must **not** be one of the exposed schemas. It is not, unless somebody adds it. Our API is the only one that may read these tables.

## 3. Fill the database

✅ with the same role on an empty Postgres 17: `migrate`, `seed` and both once more. ⚠️ through the pooler of Supabase, with its certificate.

1. In Supabase, press **Connect** and look at the shared pooler. You need its host and the ref of the project. The user name is `compilex_app.` and then the ref.
2. Download the certificate: Database settings, SSL configuration. Put it on one line: `awk 'NF {printf "%s\\n", $0}' prod-ca-2021.crt`
3. Write into `backend/.env`:

   ```bash
   MIGRATION_DATABASE_URL=postgresql://compilex_app.<ref>:<password>@<pooler host>:5432/postgres
   DATABASE_CA_CERT="-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----\n"
   ```

   Port 5432 is the session mode. The migrations need it, because their lock belongs to one session.
4. Make the tables, and then the sample world:

   ```bash
   npm run migrate --workspace backend
   npm run seed --workspace backend
   ```

   `migrate` lists 13 names, from `0001-foundation` to `0013-content-edits`. A second time, it says "The database is already up to date." There are 35 tables then, and less than 2 MB of data. Both commands can run again at any time.

## 4. Make the bucket for the CVs ⚠️

In Supabase: Storage, New bucket.

- Name: `compilex`
- Public bucket: **off**
- File size limit: 2 MB, allowed MIME types: `application/pdf`
- Leave versioning off. With it, Supabase would keep files that somebody has deleted.

It needs no policies. The API is the only one that reads it, with its secret key, and without a policy nobody else can.

## 5. Look at the rules for passwords ⚠️

In Supabase: Authentication, Sign In / Providers, Email. We ask for 10 characters, a letter from a to z and a digit. If the project asks for more, change `newPasswordSchema` and `newPasswordRule` in `shared/src/account.ts`. Change nothing in Supabase, because the other apps use the same rules. Its email templates are not used: we send our own emails.

## 6. Get the Gmail password ⚠️

In the Google account: Security, 2-Step Verification, App passwords. Make one for CompileX. It is not the normal password. Gmail stops at about 500 emails a day, and the site stops itself at 300 codes.

## 7. Make the project at Vercel ⚠️

1. Make a new project from the GitHub repo, in the Hobby account, or use the one that is there. The root directory stays the root of the repo. `vercel.json` says everything else: two services, the addresses, the security headers and five entries for the scheduler. Do not fill in a build command or an output folder.
2. The production branch stays `main`. The site comes from `full-stack` first, by hand, in step 11.
3. Turn off that Vercel may train its AI with your content: settings of the team, **Model Training**. On Hobby it is on by default.
4. If Vercel builds every branch, tell it to ignore `screenshots` until that branch is deleted. There is no app in it.

## 8. Make the machine for the judge

✅ by the owner of the site, on 27 and 28 December 2026. The files in `backend/judge` are the same since commit `136bb20`. **So the snapshot of 28 December is still the right one.** If you have its id, and it belongs to the same Vercel account, go on with step 9.

1. Connect the folder with the Vercel project, and get a key that works for 12 hours. It is saved in `.env.local`.

   ```bash
   npx vercel link
   npx vercel env pull .env.local
   ```

2. Make the machine. It takes a few minutes and prints a line with `JUDGE_SNAPSHOT_ID=...`.

   ```bash
   npm run judge:snapshot --workspace backend
   ```

3. Test it. It takes 15 to 20 minutes, because Vercel starts only 20 new machines a minute.

   ```bash
   JUDGE_SNAPSHOT_ID=snap_... npm run test:sandbox --workspace backend
   ```

   It runs all five languages and SQL, every attack of `JUDGE.md`, and the right and the slow answers to all 30 problems. It uses about 240 of the 5,000 sandboxes of a month, and 23 minutes of the 5 hours. About 3 in 100 machines that do not get ready and are replaced are normal. When a test fails because the second machine did not start either, repeat that problem: `npm run test:sandbox:times --workspace backend -- two-sum`.

Use the id only when all tests pass. Without an id, the site works, says that running code is not available, and runs nothing.

## 9. Get the keys for the assistant ⚠️

Each company is optional, and one key is enough to start. With Vercel, Cloudflare and OpenRouter, the free answers are enough for the 200 questions a day that the site allows. This is the order in which they are asked:

| Company | Where to get the key | Variables |
|---|---|---|
| Vercel AI Gateway | vercel.com, in the account of the site: AI Gateway, API Keys, with a monthly budget | `AI_GATEWAY_API_KEY` |
| Groq | console.groq.com, API Keys | `GROQ_API_KEY` |
| Cloudflare | dash.cloudflare.com, Free plan, Workers AI, Use REST API. It shows the account ID and makes a token with the rights "Workers AI - Read" and "Workers AI - Edit" | `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN`, always both |
| OpenRouter | openrouter.ai, Keys. In the privacy settings, turn off that free models may train on the text | `OPENROUTER_API_KEY` |
| Google Gemini | aistudio.google.com, Get API key, in a new project without billing | `GEMINI_API_KEY` |

**So that it can never cost money:**

- **Vercel:** the free credit works only after a payment method was added. Add one, but **never buy credits**, because that ends the free $5 a month. Keep **auto-reload off** (AI Gateway, the button with the balance). Give the key a **budget of $5 a month** as a second protection: `npx vercel ai-gateway api-keys create --name compilex --amount 5 --refresh-period monthly`, or the same on the page of the keys. The site asks Vercel at most 50 times a day, which stays below $5 a month.
- **Groq, Cloudflare and OpenRouter:** never add a payment card or credits. A card at Groq means its paid plan, which takes money by itself.
- **Google:** the key must come from a Google project without billing. Never turn billing on for it.
- If the sign-up of Groq, Cloudflare, OpenRouter or Google asks for a card, stop and leave this company out.

Look at the limits page of your Groq account, because its public page does not say the numbers of the free plan clearly.

Put the keys into `backend/.env` and test them with `npm run ask-ai --workspace backend`. Each model must say "works". "cut" means that the answer was too long. Once is fine, but when a model says it every time, its settings have to change. No test of this repo has talked to a real company yet.

## 10. Give Vercel the settings ⚠️

Project, Settings, Environment Variables. Add them for **Production only**. Previews of other branches then show the website with an API that does not start, and that is right: a preview must not write into the live database.

| Name | What it is | Where to get it | Secret |
|---|---|---|---|
| `DATABASE_URL` | Postgres for the running site: the same as `MIGRATION_DATABASE_URL`, but with port **6543** (transaction mode) | step 3 | yes |
| `DATABASE_CA_CERT` | Certificate of the database server. A remote database is refused without it | step 3 | no |
| `SUPABASE_URL` | Address of the Supabase project, with `https://` | Supabase, API settings | no |
| `SUPABASE_SECRET_KEY` | Starts with `sb_secret_`. It can read and change every login of all your apps, so it stays in the backend | Supabase, API keys. Make one for CompileX alone, so it can be deleted alone | yes |
| `APP_URL` | Address of the live site, with `https://` and without a slash at the end. It stands in the emails | the domain of the Vercel project | no |
| `SESSION_SECRET` | Key for the stored codes and counters | `openssl rand -hex 32` | yes |
| `ENCRYPTION_KEY` | Encrypts the secrets of the two-step sign-in and the links to CVs | `openssl rand -base64 32` | yes |
| `GMAIL_USER` | The mail account that sends the codes | the Gmail address | no |
| `GMAIL_APP_PASSWORD` | Its app password | step 6 | yes |
| `CRON_SECRET` | Lets only Vercel start the nightly job. Vercel sends it by itself | `openssl rand -hex 32` | yes |
| `JUDGE_SNAPSHOT_ID` | The machine for the code of visitors | step 8 | no |
| `JUDGE_TEST_SEED` | The hidden tests are made from it. Needed together with `JUDGE_SNAPSHOT_ID` | `openssl rand -hex 32` | yes |
| `AI_GATEWAY_API_KEY`, `GROQ_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY` | Free AI companies, each one optional | step 9 | yes, except the account ID |

The first nine and `CRON_SECRET` are needed: without one of them, the API does not start, and its log names what is missing. `MIGRATION_DATABASE_URL` stays on your computer. `DATABASE_MAX_CONNECTIONS` is 1 by default, which is right here. `PORT` and `EMAIL_FOLDER` are only for a computer.

Save these three somewhere safe outside Vercel, like a password manager. If one is lost or changed:

- `ENCRYPTION_KEY`: everybody with two-step sign-in is locked out, also with a recovery code.
- `SESSION_SECRET`: open email codes and all recovery codes stop working. Nobody is signed out.
- `JUDGE_TEST_SEED`: the hidden tests change, so old results are not comparable any more.

## 11. Go online ⚠️

1. Release the branch `full-stack` from the folder of the project:

   ```bash
   npx vercel deploy --prod
   ```

   Vercel builds both parts. If there was an older site at this address, it stays one step away: `npx vercel rollback` brings it back.
2. Open `https://<your site>/api/health`. It must say `{"status":"ok"}`. If not, look at the log of the backend at Vercel. "These environment variables are missing or wrong" names the ones to look at.
3. Make the first admin. Sign up on the live site with your own address, and then run this on your computer. It uses `MIGRATION_DATABASE_URL` from `backend/.env`:

   ```bash
   npm run make-admin --workspace backend -- name@example.com
   ```

   ✅ on a computer. The admin pages open only after you have turned on two-step sign-in in the settings. Save the recovery codes. This admin can make others on the site.
4. Start the nightly job once by hand: `npx vercel crons run /api/cron/nightly`. The log must show the answer 200. Without the secret, `curl -i https://<your site>/api/cron/nightly` must answer 404. After that it runs by itself, once a day between 00:00 and 01:00 in Dhaka. The other four entries call `/api/health`, so that the free database does not fall asleep.

## 12. Test it live ⚠️

Everything here passes on a computer, with the same login server (version 2.200.0), the same file server and Postgres 17. The live services may answer differently, so do all of it once. The most important ones are marked with ❗.

### The base

1. ❗ `curl -I https://<your site>` shows `Content-Security-Policy`, `Strict-Transport-Security` and `X-Content-Type-Options`. The same for `/api/health`.
2. ❗ The limits count the address of the visitor and not one of Vercel. Enter the demo from two networks, for example Wi-Fi and phone. Then look at the table `rate_limits`: the counter `demo-visits:ip` has two rows for today.
3. Open `/api/docs`. It has its colors, so the security headers and the style fit together.
4. The next morning, Vercel shows a call to `/api/cron/nightly` with the answer 200.
5. Look at About, Contact, Privacy and Terms. The name, the email address, the links and the team stand in `frontend/src/features/info/owner.ts`. Read `/privacy` and `/terms` once from start to end. No lawyer has read them. Whether they are enough for you depends on where you and your visitors live.

### Accounts

6. ❗ Sign up with a new address. The code arrives within a minute and not in the spam folder. In Supabase, the login has `app_metadata.app = "compilex"`, and Supabase has sent no email itself.
7. Try a password that is too weak for the rules of the project. The page says so, and another password works with the same code.
8. Sign in with a password, with an emailed code, and with two-step sign-in. Reset a password.
9. The cookie is called `__Host-compilex`, and you are still signed in after closing the browser.
10. ❗ Sign in with a login that was made in another app. The page "Welcome to CompileX" opens, and the password still works in the other app.
11. Change the password here. It also changes in the other app, which may ask for a new sign-in.
12. ❗ Delete a CompileX account. The login still works in the other app.
13. Let several people sign in within a minute. The login service limits calls for each address, and all calls come from the addresses of Vercel.

### The judge

14. ❗ Open the compiler page and run a small program in each language. The page says "Running your code" before the result. If both appear together, Vercel holds the answer back, which harms nothing.
15. Start an endless loop. After a few seconds the page says that the time limit was reached.
16. Under Sandboxes at Vercel, each run is one sandbox with the tag `part: judge`, and none is still running a minute later.
17. Submit a right answer as a demo learner and look at the points. Submit it again: they do not change.
18. After a few days, look at the usage of the account. It must stay far below 5 hours of processor time and 5,000 sandboxes in 30 days.

### Learning and ranking

19. Open the leaderboard signed out and as a demo learner. All four boards have people, all with the label "Sample".
20. ❗ Solve a problem with a real account. The points and the place change at once, and a demo visitor does not see this account anywhere.
21. Open a lesson signed out and choose answers. Then enter the demo from there: the answers are still chosen. Pass the quiz twice: only the first time brings 10 XP.
22. Open a course as a real account. A demo visitor sees neither this account nor a higher number of learners.
23. Open `/learn`, `/visualizer`, the lesson "Pages for everybody" and a tutorial on a real phone. Everything fits, and the buttons work.
24. Look at "Monthly" on the first day of a month and at "Weekly improvers" on a Monday. After the nightly job, both have sample people again.
25. Fill in the form of the tutorial "Building Accessible Web Forms" with a screen reader. It says the label, the hint and the mistake of each field.
26. Follow parts 4 to 6 of the tutorial "Deploying React Apps with GitHub Actions" once, with an own GitHub account and a new public repository. No test can do that. Afterwards, the repository can be deleted.

### Jobs

27. Play the story from `DEMO.md` once: post a job as the demo employer, approve it, apply with the sample CV, open the CV and answer.
28. ❗ Upload a CV as a real learner, open it, and look in Supabase under Storage: the file has a random name in the folder `cv`, and its address opens nothing without a key. Delete the CV, and the file is gone there too.
29. Upload a PDF of nearly 2 MB, from a computer and from a phone. Vercel allows 4.5 MB for each request, so it must pass.
30. With two real accounts, apply for a job of the other one with an own PDF. The employer can open it. Copy the address of the download within a minute into a browser where somebody else is signed in: it opens nothing. A demo visitor sees neither the job nor the company.
31. Open the file with all jobs in Excel or Google Sheets. Letters like ü and ব are right, and nothing is calculated.

### Assistant and admin

32. ❗ Ask the assistant a question in the demo and with a real account. Under the answer stands the name of the company. Then take the first key out of the settings and release again: the next company answers.
33. As an admin, open "Numbers". Under "Free limits" stands every AI model that has a key, and none of them rests with "Please check its key". After a few days, look at the credit at Vercel: it falls by less than 17 cents a day.
34. ❗ Make a second real account, and suspend it as an admin while it is open in another browser. It is signed out with the next click. Then take it back, and look at the audit log.
35. Change the title of a problem as a real admin, and look at it signed out. Then bring the original back.

If one of the ❗ tests fails, go back first (see below) and look for the reason then.

## 13. Before the merge into main

In this order:

1. In `README.md`, replace the comment `LIVE LINK` and the note below it with the address of the site, and the three comments `SCREENSHOT` with pictures. Take the pictures in the demo, so that only sample data is on them.
2. Remove the job `screenshots` from `.github/workflows/ci.yml`. It is the only job that may write to the repo. Take `full-stack` out of the branches at the top of the same file.
3. Delete the branch `screenshots`: `git push origin --delete screenshots`. It has its own history with one commit, and must never be merged.
4. Copy this file to a safe place outside the repo. Then delete `docs/HANDOVER.md` and `docs/PROGRESS.md`.
5. Wait until GitHub Actions is green, and merge `full-stack` into `main`. From then on, Vercel releases `main` by itself with every push.
6. Do the tests 1, 6, 14 and 32 once more.

# When something fails

Decide first what is broken. The app, the database and the judge go back separately. In a hurry, bring back the app: it takes seconds and loses nothing.

## The app ⚠️

- `npx vercel rollback`, or **Instant Rollback** on the page of the project. Website and API go back together, and the scheduler too. On Hobby, only the release before this one can be chosen.
- The old release also uses the settings of its time. A change of an environment variable helps only with a new release.
- After that, new pushes do **not** go online by themselves any more. When the mistake is fixed, release the good version with `npx vercel promote <address of the release>`.
- If the release before was no CompileX with a backend, everybody sees the old site. Nothing is lost in the database.

## The database ✅ on a computer

The free plan of Supabase makes no backups that you can use. So **save the schema before every `migrate`**, with the session address (port 5432):

```bash
pg_dump "<MIGRATION_DATABASE_URL>" --schema=compilex --no-owner --format=custom --file=compilex-before.dump
```

The file holds the emails and texts of all people, so keep it private and delete it when you do not need it any more.

There are no migrations backwards. To go back:

1. Bring back the app first, so that nobody writes.
2. In the SQL editor of Supabase. **This deletes everything of CompileX, and nothing of the other apps:**

   ```sql
   drop schema compilex cascade;
   grant compilex_app to current_user;
   create schema compilex authorization compilex_app;
   ```

3. Put the saved version back:

   ```bash
   pg_restore --dbname="<MIGRATION_DATABASE_URL>" --schema=compilex --no-owner compilex-before.dump
   ```

4. Run `migrate` with the code that is online. It must say "already up to date".

What people did after the backup is lost then. CVs that were uploaded after it stay in the bucket without an owner.

On the very first day there is nothing to restore. After step 2, start again with step 3 of this file. Logins that were made meanwhile stay in the shared list of Supabase, with `app = "compilex"`, and work again as soon as their owners sign in.

## The judge ⚠️

- To switch it off at once: delete `JUDGE_SNAPSHOT_ID` at Vercel and release again (`npx vercel redeploy <address of the release>`). The site then says that running code is not available. Everything else works.
- To go back to an older machine: set the old id and release again. So delete an old snapshot only when the new one has worked for some days.
- A machine must fit the files in `backend/judge`. The app from before a change needs the snapshot from before that change.

## The assistant ⚠️

Delete the key of a company at Vercel and release again, or delete it at the company, which works at once. Then the next company answers. Without any key, the page says that the assistant is not available.

## When a secret was seen by somebody

Make a new one at the service, set it at Vercel, release again, and delete the old one at the service. For the database: `alter role compilex_app with password '...'` in the SQL editor. Read the notes about the three keys in step 10 before you change one of those.

## When somebody attacks the site

Pages that everybody can read have no limit of their own for each address. Vercel stops large attacks by itself, for free. If the site is still slow, run `npx vercel firewall attack-mode enable`. Visitors then wait a moment for a check of their browser. It ends by itself after an hour.

# Now and then

- **A change of the code with a new migration:** save the schema, run `migrate`, then `seed`, and release after that. The new tables must be there before the code that uses them.
- **A new sample person, job or lesson:** run `seed` again after the release.
- **A new machine for the judge**, every few months for the security updates of Ubuntu, and always when a file in `backend/judge` changes: do step 8, set the new id, release. Some days later, delete the old one, because the free 15 GB are for all of them together: `npm run judge:snapshot --workspace backend -- --delete snap_...`
- **Privacy and Terms:** whoever changes later what the site stores, or adds a company, changes these pages and their date too.
- **The free limits of the AI companies** change often. `AI-PROVIDERS.md` has the links.

# When somebody wants the login deleted too

"Delete my account" removes everything in CompileX and keeps the login, because other apps use the same list of logins. The privacy page tells people to write to the owner when the login should go too. The site has no button for it. This is done by hand in Supabase, and it cannot be taken back.

Check first:

1. **Is it really this person?** The mail must come from the address of the login. A sender can be faked, so write a new mail to that address, ask for a short yes, and wait for the answer.
2. **Is the CompileX account gone?** Ask the person to use "Delete my account" in the settings first. Without that, the profile, the code and the CVs stay in the schema `compilex`, and nobody can sign in to delete them.
3. **What does the other app keep?** The login ends for every app of this Supabase project. Look in each app whether this person has data there, and say in your mail what will be lost. Tables that point to `auth.users` with `on delete cascade` lose their rows, and one that points to it without that stops the deletion with an error.
4. **Does the login own files?** Supabase refuses to delete a user who owns objects in Storage. CompileX uploads with its secret key, so its files have no owner there. Files of another app must be deleted first, in Storage and not with SQL.

Then open **Authentication, Users** in Supabase, search for the address, compare it once more, open the user and delete it. A person who is signed in to another app at that moment can stay in until the short-lived token there ends. Write a last mail that it is done.

⚠️ Not tried in the live project yet. The steps follow the page [User Management](https://supabase.com/docs/guides/auth/managing-user-data) of Supabase, read on 29 December 2026.

# What the tests of the judge have shown

The owner of the site ran the full test in a real Vercel Sandbox twice, and later twice more for the problems that were new or had larger tests.

- **28 December 2026, a new snapshot from commit `136bb20`:** all 106 tests passed in about 10 minutes, with all five languages, SQL and every attack.
- **28 December, the last 20 problems, the same snapshot:** all passed. 4 of 133 machines did not get ready and were replaced.
- **29 December, five problems with larger tests, the same snapshot:** all right answers were accepted. The one that needs most of its time is Three Sum in Python, with 26 percent of its limit. Once a machine never answered and was stopped after 60 seconds. The same problem ran three more times without a mistake.
- **The start of a machine costs about 3.5 seconds of processor time.** All limits count it.
- In four problems, a slow Java or Python answer needs only 3.3 to 3.8 times the limit. That stays, because the site stops them.

`JUDGE.md` has the rest. If a right answer ever needs more than 60 percent of its time, or the start of a machine more than 4 seconds of processor time, the limits have to change.
