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
| `JUDGE_SNAPSHOT_ID` | The prepared machine that runs code of visitors. Without it, the site works, but says that running code is not available | the command `judge:snapshot`, see "The judge" below | no |
| `JUDGE_TEST_SEED` | The hidden tests are made from it. Needed together with `JUDGE_SNAPSHOT_ID`. Keep it the same, so results stay comparable | `openssl rand -hex 32` | yes |
| `AI_GATEWAY_API_KEY`, `GROQ_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY` | Free AI companies for the assistant. Each company is optional. Without any, the site works, but says that the assistant is not available | see "The assistant" below | yes, except the account ID |

`DATABASE_MAX_CONNECTIONS` is optional and 1 by default, which is right for Vercel. `PORT` and `EMAIL_FOLDER` are only for a computer. In production the API does not start when something is missing, and names what it misses.

## File storage

CVs live in one bucket of Supabase Storage. Make it once, under Storage, New bucket:

- Name: `compilex`
- Public bucket: **off**
- File size limit: 2 MB, allowed MIME types: `application/pdf`
- Leave versioning off. With it, Supabase would keep files that somebody has deleted.

It needs no policies. The API is the only one that reads it, with `SUPABASE_SECRET_KEY`, and without a policy nobody else can.

## Commands

They read `backend/.env`.

| Command | What it does |
|---|---|
| `npm run migrate --workspace backend` | Creates or updates the tables in the schema `compilex` |
| `npm run seed --workspace backend` | Adds the sample people, what they have solved, the sample jobs, and what employers and admins practice with, or brings them up to date. It can run again at any time. Run it after `migrate` when a phase added tables |
| `npm run make-admin --workspace backend -- name@example.com` | Makes an existing CompileX account an admin, and ends a suspension of it. You need it for the first admin, and later admins can make others on the site. Two-step sign-in is needed before the admin pages open |
| `npm run ask-ai --workspace backend` | Asks every free AI model that has a key one short question, and shows which of them work. It needs no database |

The commands of the judge are in the next section.

The demo needs no reset command. Every visitor has a private copy, and the nightly job removes old ones.

## The assistant

It uses the free part of up to five companies, and asks the next one when one of them is used up, slow or down. `AI-PROVIDERS.md` has the limits, the terms and the links. One key is enough to start. With Vercel, Cloudflare and OpenRouter, the free answers are enough for the 200 questions a day that the site allows, also for visitors who do not get Google. This is the order in which they are asked:

| Company | Where to get the key | Variables |
|---|---|---|
| Vercel AI Gateway | vercel.com, in the account of the site: AI Gateway, API Keys, Create API Key, with a monthly budget | `AI_GATEWAY_API_KEY` |
| Groq | console.groq.com, sign up, API Keys, Create API Key | `GROQ_API_KEY` |
| Cloudflare | dash.cloudflare.com, sign up for the Free plan, Workers AI, Use REST API: it shows the account ID and makes a token with the rights "Workers AI - Read" and "Workers AI - Edit" | `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN`, always both |
| OpenRouter | openrouter.ai, sign up, Keys. In the privacy settings, turn off that free models may train on the text | `OPENROUTER_API_KEY` |
| Google Gemini | aistudio.google.com, sign in with a Google account, Get API key, in a new project without billing | `GEMINI_API_KEY` |

Test the keys with `npm run ask-ai --workspace backend`: put them into `backend/.env`, run it, and each model must say "works". "cut" means that the answer was too long. Once is fine, but when a model says it every time, tell it, because its settings have to change. The tests of this repo never talk to a real company, they use a made-up one.

**So that it can never cost money:**

- **Vercel:** it needs a payment method before the free credit works. Add one, but **never buy credits**, because that ends the free $5 a month. Keep **auto-reload off** (AI Gateway, the button with the balance, Auto-reload). Give the key a **monthly budget of $5 or less** as a second protection: `npx vercel ai-gateway api-keys create --name compilex --amount 5 --refresh-period monthly`, or the same on the page of the keys. The site itself asks Vercel at most 50 times a day, which stays below $5 a month.
- **Groq, Cloudflare and OpenRouter:** never add a payment card or credits. A card at Groq means its Developer plan, which takes money automatically.
- **Google:** use a key from a Google project without billing, and never turn billing on for it.
- If the sign-up of Groq, Cloudflare, OpenRouter or Google asks for a card, stop and leave this company out.

**Privacy:** in the settings of the Vercel team, turn off that Vercel may train its AI with the content (Model Training). On the free Hobby plan it is on by default. And look at the numbers of the free plan on the limits page of your Groq account, because its public page does not say them clearly.

## The judge

**Use a Vercel account on the free Hobby plan, and keep it there.** On Hobby, Vercel stops new sandboxes when the free amount is used up and charges nothing. On a paid plan every run is charged. Our own limits stay below the free amount, but other projects in the same account share it.

### Tested in a real sandbox

The owner of the site ran the full test twice, and then the test of the time limits for the problems that were new or had a new limit.

**28 December 2026, the last 20 problems, with the same snapshot:** all of them passed, and so did Two Sum, Three Sum, Linked List and Binary Search Tree, which were tested again because of the new limit of 1 second for C and C++.

- The right answers that need the biggest part of their time limit: Meeting Rooms in JavaScript 17 percent, Word Search Tree in JavaScript 16 percent, Recent Items Cache in JavaScript 14 percent, Three Sum in Python 14 percent.
- All slow answers were stopped, also the slow Python answer to Recent Items Cache, which came closest to its limit in Docker.
- In the big run, 4 of 133 machines did not get ready and were replaced. Once, for Top K Numbers in C++, the second machine did not start either, so the visitor would have been asked to try again. All 10 tests of this problem passed when they were repeated.

**29 December 2026 in Dhaka, five problems with larger tests, still with the same snapshot:** Two Sum, Three Sum, Recent Items Cache, Range Sum with Updates and Word Search Tree. Their slow C and C++ answers had been too close to the time limit on fast computers.

- 50 of 51 tests passed at the first try. All right answers were accepted. The one that needs most is Three Sum in Python with 26 percent of its limit.
- In one test, the slow Python answer to Word Search Tree, the machine got ready and then never answered. So it ended after 60 seconds with "The sandbox stopped working". This problem ran three more times, and all 33 tests passed. Nothing had to change.
- Measured alone on a Mac, every slow C and C++ answer to every problem needs more than 5 times the limit.
- In four problems, a slow Java or Python answer needs only 3.3 to 3.8 times the limit. That stays, because the site stops them.

Measured alone in Docker, as a part or as a multiple of the time limit:

| Problem | Longest test before | Now | Slow C before | Slow C now | Slow C++ before | Slow C++ now | Right answer that needs most |
|---|---|---|---|---|---|---|---|
| Two Sum | 150,000 items | 200,000 items | 3.1 to 3.6 | 5.9 to 6.3 | 3.1 to 3.3 | 6.7 | JavaScript 7 percent |
| Three Sum | 4,000 cards | 4,600 cards | 3.0 to 3.4 | 4.8 to 5.0 | 2.9 | 4.9 to 5.1 | Python 16 percent |
| Recent Items Cache | 150,000 commands | 230,000 commands | 3.2 to 3.3 | 5.0 to 5.6 | more than 12 | more than 12 | JavaScript 17 percent |
| Range Sum with Updates | 200,000 houses, 60,000 sums | 300,000 houses, 80,000 sums | 3.5 | 6.9 to 7.0 | 3.6 | 6.9 to 7.1 | JavaScript 10 percent |
| Word Search Tree | 40,000 names | 70,000 names | 2.7 to 4.5 | 6.8 to 7.9 | 7.0 to 7.9 | more than 8 | JavaScript 18 percent |

The computers of GitHub need about twice as long as this one. With 5,000 cards, the right Python answer to Three Sum took up to 43 percent there, so this test got 4,600.

**28 December 2026, with a new snapshot from commit `136bb20`:** all 106 tests passed in about 10 minutes. The recipe works without a change by hand. All five languages, SQL and every attack passed again. For the first 10 problems, the right answers in every language stayed below 60 percent of their time limit, and the slow ones were stopped, also in C.

**27 December 2026, with the version before that and one line changed by hand:** all five languages, SQL and every attack passed. This is what the test found, and what was done about it:

| Found | Done |
|---|---|
| `judge:snapshot` failed, because `/usr/bin/sudo` is a link to `sudo.ws` in the image of Vercel | The recipe keeps the file behind the link (`backend/judge/close.sh`) |
| Text with half of a character pair stopped the runner | The API refuses it before a machine starts |
| The start of a machine costs about 3.5 s of processor time | All limits count it, see `JUDGE.md` |
| One of 87 machines hung for 60 seconds | A machine gets 15 seconds to get ready, then one other is tried |
| The check of the endless loop failed, with 4.3 to 5.1 s for the whole job | The check allows for the start of the machine |

The snapshot from 28 December is the right one as long as no file in `backend/judge` changes.

### Set it up

Node.js 24 is needed, no Docker. Run everything in the folder of the project.

1. Connect the folder with the Vercel project and get a key that works for 12 hours. It is saved in `.env.local`, which git ignores.

   ```bash
   npm ci
   npx vercel link
   npx vercel env pull .env.local
   ```

2. Make the machine. It takes a few minutes, and prints a line with `JUDGE_SNAPSHOT_ID=...` and how long three small runs took.

   ```bash
   npm run judge:snapshot --workspace backend
   ```

3. Test it, with the id from step 2. It takes 15 to 20 minutes, because Vercel starts only 20 new machines a minute.

   ```bash
   JUDGE_SNAPSHOT_ID=snap_... npm run test:sandbox --workspace backend
   ```

   It runs all five languages and SQL, every attack of `JUDGE.md`, the right and the slow answers to all 30 problems, and checks that no sandbox is left. It uses about 240 of the 5,000 sandboxes of a month and about 23 minutes of the 5 hours. At the end it prints the exact numbers, how many machines did not get ready and were replaced, and the answers that come closest to their time limit. About 3 in 100 replaced machines are normal, as measured on 28 December 2026. Many more would be a sign of a problem. When a test fails because the second machine did not start either, repeat it for that problem with the command below. The same lines stay in `backend/sandbox-report.txt`, which git ignores, until the next run.

4. Only when all tests pass: add `JUDGE_SNAPSHOT_ID` and `JUDGE_TEST_SEED` to the environment variables of the Vercel project, for Production, and deploy again.

If a test fails, do not set `JUDGE_SNAPSHOT_ID`. The site then says that running code is not available, and nothing runs.

Repeat steps 1 to 4 when a file in `backend/judge` changes, and every few months for new security updates of Ubuntu. Delete the old snapshot afterwards, because the free 15 GB are for all of them together:

```bash
npm run judge:snapshot --workspace backend -- --delete snap_...
```

### Test the time limits of some problems only

The full test uses more with every problem. When only problems are new, and nothing in `backend/judge` has changed, test just those. The snapshot stays the same.

```bash
JUDGE_SNAPSHOT_ID=snap_... npm run test:sandbox:times --workspace backend -- two-sum three-sum
```

Before it starts, it prints how many machines and how much processor time it is going to use. A problem in all five languages that asks for a fast answer needs 10 machines and about 1 minute of processor time, one in a single language 1 to 3 machines. A name with a typo stops the command before anything is used.

### What only this test can prove

Everything else was tested with the same recipe and the same runner script in Docker, and the calls to Vercel with its real library and pretended answers. The points below worked on 28 December 2026. They must work again with every new snapshot.

- The runner script may do in a sandbox what it needs to close the machine. If not, it stops and runs nothing.
- Vercel's own network rule works, and a program finds nothing of Vercel in the machine.
- The time limits of the problems are fair for Java and Python. The test prints the eight right answers that need the biggest part of their time. In Docker the first one needs 26 percent, and less than 40 percent on the slower computers of GitHub. If one needs more than 60 percent, the test fails: then tell it, because the problem or the limit has to change.
- The real time of a run and the real processor time. Measured so far: 4.5 to 6.9 seconds from start to end, and 3.5 to 3.6 seconds of processor time. If the runs take much longer, the snapshot may not be cached yet. Try again. If the processor time is above 4 seconds, tell it, because the limits count on it.

### On the live site

1. Open the compiler page and run a small program in each language. The page must say "Running your code" at once, before the result. If both appear together, Vercel holds the answer back, which harms nothing.
2. Look at the project in Vercel, under Sandboxes. Each run is one sandbox with the tag `part: judge`, and none is still running a minute later.
3. Start an endless loop. After a few seconds the page says that the time limit was reached.
4. Open a problem on the practice page as a demo learner, submit a right answer, and look at the points. Then submit it again: the points must not change.
5. Look at the usage of the account after a few days. It must stay far below 5 hours of processor time and 5,000 sandboxes in 30 days.

## To test with the real Supabase project

Everything here passes with the same login server on a computer (version 2.200.0) and a local Postgres 17. The live project may answer differently.

1. The migrations and the sample world (`migrate`, then `seed`), as `compilex_app`, through the pooler and with the certificate. The ranking added the tables `activity_days`, `user_badges` and `follows`, and the learning pages added `enrollments` and `passed_lessons`, so a database from before needs both commands again. The other four courses and the tutorials added no table, but the sample people learn in all six courses now. `seed` brings that up to date. The jobs added seven tables: `companies`, `jobs`, `job_skills`, `files`, `applications`, `application_events` and `audit_log`. The assistant and the admin pages added five: `ai_consents`, `ai_chats`, `ai_messages`, `ai_provider_state` and `content_edits`. After `migrate`, `seed` also adds the made-up people whom an admin can manage and the entries of the sample admins in the audit log.
2. Sign up with a new address. The login appears in Supabase with `app_metadata.app = "compilex"`, and Supabase sends no email itself.
3. A password that is too weak for the rules of the project. We ask for 10 characters, a letter from a to z and a digit. If the project asks for more, the page says so and another password works with the same code. Check the rules under Authentication, Sign In / Providers, Email. If they ask for more than ours, change `newPasswordSchema` and `newPasswordRule` in `shared/src/account.ts`.
4. Sign in with a password, with an email code, with two-step sign-in, and reset a password.
5. Sign in with a login that was made in another app. The page "Welcome to CompileX" opens, and the password still works in the other app.
6. Change the password here. It also changes in the other app, which may ask for a new sign-in.
7. Delete a CompileX account. The login still works in the other app.
8. Several people sign in within a minute. The login service limits calls per address, and all calls come from the addresses of Vercel.

9. Make the bucket as described under "File storage", before anybody uploads a CV. Then upload one, open it, and look in Supabase under Storage: the file has a random name in the folder `cv`. Its address must not open without a key. Delete the CV, and the file is gone from the bucket too.

## Before the site goes online

1. Look at About, Contact, Privacy and Terms. The name, the email address, the links and the team stand in `frontend/src/features/info/owner.ts`.
2. Read `/privacy` and `/terms` once from start to end. They say what the code does, in plain words, and no lawyer has read them. Whether they are enough for you depends on where you and your visitors live.
3. Whoever changes later what the site stores, or adds a company, changes these pages and their date too.

## When somebody wants the login deleted too

"Delete my account" removes everything in CompileX and keeps the login, because other apps use the same list of logins. The privacy page tells people to write to the owner when the login should go too. The site has no button for it. This is done by hand in Supabase, and it cannot be taken back.

Check first:

1. **Is it really this person?** The mail must come from the address of the login. A sender can be faked, so write a new mail to that address, ask for a short yes, and wait for the answer.
2. **Is the CompileX account gone?** Ask the person to use "Delete my account" in the settings first. Without that, the profile, the code and the CVs stay in the schema `compilex`, and nobody can sign in to delete them.
3. **What does the other app keep?** The login ends for every app of this Supabase project. Look in each app whether this person has data there, and say in your mail what will be lost. Tables that point to `auth.users` with `on delete cascade` lose their rows, and one that points to it without that stops the deletion with an error.
4. **Does the login own files?** Supabase refuses to delete a user who owns objects in Storage. CompileX uploads with its secret key, so its files have no owner there. Files of another app must be deleted first, in Storage and not with SQL.

Then open **Authentication, Users** in Supabase, search for the address, compare it once more, open the user and delete it. A person who is signed in to another app at that moment can stay in until the short-lived token there ends. Write a last mail that it is done.

Not tried in the live project yet. The steps follow the page [User Management](https://supabase.com/docs/guides/auth/managing-user-data) of Supabase, read on 29 December 2026.

## To test on the live site

The owner of the site does these checks after the last phase, when the site is online. The same goes for `seed` on the real Supabase project.

1. A code arrives from Gmail within a minute and not in the spam folder.
2. The limits count the address of the visitor and not one of Vercel. Two networks must not share a limit.
3. The session cookie is called `__Host-compilex`, and a sign-in stays after closing the browser.
4. The nightly job runs: Vercel shows a call to `/api/cron/nightly` with the answer 200, between 00:00 and 01:00 in Dhaka.
5. Open the leaderboard signed out and as a demo learner. All four boards have people, all with the label "Sample".
6. Solve a problem with a real account. The points and the place change at once, and a demo visitor does not see this account anywhere.
7. Open a lesson signed out and choose answers. Then enter the demo from there: the answers are still chosen. Pass the quiz twice: only the first time brings 10 XP.
8. Open a course as a real account. A demo visitor sees neither this account nor a higher number of learners.
9. Open `/learn` and `/visualizer` on a real phone, and change the algorithm, the numbers and the speed.
10. Look at "Monthly" on the first day of a month, and at "Weekly improvers" on a Monday. After the nightly job, both have sample people again.
11. Open the lesson "Pages for everybody" and a tutorial on a real phone. The small pages in them fit, and the buttons for copying work.
12. Follow parts 4 to 6 of the tutorial "Deploying React Apps with GitHub Actions" once with an own GitHub account and a new public repository. The run on GitHub is the only step of the tutorials that no test can do. Afterwards, the repository can be deleted.
13. Fill in the form of the tutorial "Building Accessible Web Forms" with a screen reader. It must say the label, the hint and the mistake of each field.

14. Play the story from `DEMO.md` once: post a job as the demo employer, approve it, apply with the sample CV, open the CV and answer.
15. Upload a PDF of nearly 2 MB as a real learner, from a computer and from a phone. Vercel allows 4.5 MB for each request, so it must pass.
16. With two real accounts, apply for a job of the other one with an own PDF. The employer can open it. Copy the address of the download within a minute into a browser where somebody else is signed in: it opens nothing. A demo visitor sees neither the job nor the company, and the number of jobs stays the same.
17. Open the file with all jobs in Excel or Google Sheets. Letters like ü and ব are right, and nothing is calculated.
18. Ask the assistant a question in the demo and with a real account. Under the answer stands the name of the company. Then take the first key out of the settings and release again: the next company answers.
19. As an admin, open "Numbers". Under "Free limits" stands every AI model that has a key, and none of them rests with "Please check its key". The count of the questions to Vercel goes up with a question. After a few days, look at the credit in Vercel: it must fall by less than 17 cents a day.
20. Make a second real account, and give it another role and suspend it as an admin while it is open in another browser. It is signed out with the next click. Then take it back, and look at the audit log.
21. Change the title of a problem as a real admin, and look at it signed out. Then bring the original back.

## Vercel settings

- If Vercel builds every branch, tell it to ignore `screenshots`. There is no app in it.
