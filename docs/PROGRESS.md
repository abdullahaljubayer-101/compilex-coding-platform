# Progress

## How we work

- One part at a time: build it, test it, commit it, push it, and only then start the next part.
- The phases are 1 plan, 2 foundation, 3 accounts, 4 judge, 5a problem page and the first 10 problems, 5b the other 20 problems, 6 ranking, 7a learning pages, visualizer and the first 2 courses, 7b the other courses and the tutorials, 8 jobs, 9 assistant and admin, 10 demo and design, 11 review and handover.
- Work stops after each phase and after each part of 5 and 7.
- Each phase adds the sample data for its own features. A feature is not finished while its page is empty.

## Now

Accounts are approved. Three problems found in them are fixed first, then the judge is built.

## Done

- **Plan:** `ARCHITECTURE.md`, `DATABASE.md`, `API.md`, `JUDGE.md`, `DEMO.md`, `AI-PROVIDERS.md`, `CONTENT.md`, `DECISIONS.md`
- **Repo:** `frontend/`, `backend/`, `shared/` and `e2e/` as npm workspaces, current package versions with exact numbers, strict TypeScript, one lint config
- **Clean-up:** the name is CompileX everywhere, no outside scripts, fonts or photos, 39 unused source files and 40 packages removed
- **Backend:** settings check, one error format, request ids, safe logs, health check, one file that wires the adapters
- **Database:** connection for a pooler, migrations, first tables (`rate_limits`, `task_runs`)
- **Interfaces with in-memory adapters and contract tests:** database, login, file storage, email
- **Hosting:** `vercel.json` with both services, security headers and four health check entries. A local production build works
- **CI:** lint, types, backend tests with a real Postgres and a real login server, builds, every page in a real browser, visual comparison, and pictures of all pages on the branch `screenshots`
- **Accounts:** sign-up with an emailed code, sign-in with a password or a code, forgotten password, change of password, two-step sign-in with an app and recovery codes, list of devices and signing them out, deleting the account
- **Emails:** our own templates, sent through SMTP. On a computer they become files
- **Permissions:** one table says who may call each route, and a test calls every route as each kind of caller. The scope of a session decides which rows it reads
- **People:** profile, public profile page, 40 sample people with a label, list of people for admins
- **Demo:** one click for each role, a private copy for each visitor, the demo bar, and a nightly clean-up
- **Pages:** header with a phone menu and an account menu, footer without dead links

## Not done

- The old pages still show made-up data and are not connected to the API
- `CodeRunner` and `AiProvider` have no interface yet
- The list of people only shows them. Changing a role or suspending someone comes with the other admin pages
- Nothing ran against the live Supabase project, Gmail or Vercel yet. `HANDOVER.md` lists what to test there

## Known problems of the old pages

They stay until their page is rebuilt.

| Problem | Where |
|---|---|
| Wider than a phone (630 px and 404 px on a 390 px screen) | `/practice`, `/learn` |
| Buttons that do nothing | `/practice`, `/learn`, `/jobs`, `/leaderboard` |
| Every problem opens "Two Sum", and Run and Submit always pass | `/practice/problem/:id` |
| `/learn/tutorial/:id` shows the 404 page | `/learn` |
| "Monthly" and "Friends" are empty | `/leaderboard` |
| `104` and `-109` instead of 10⁴ and -10⁹ | `/practice/problem/:id` |
| Sentences that promise features which are not there yet | `/`, `/jobs` |

## Not checked yet

| What | When |
|---|---|
| Start time of a sandbox, and the real CPU use of each language | with the judge, needs a live key |
| Whether the cron entries run together with Vercel Services. The local build keeps them | first deployment |
| Encryption and certificate check against the real Supabase pooler | first deployment |
| Sign-in against the real Supabase project, and sending through Gmail | first deployment, list in `HANDOVER.md` |
| Gemini's daily limits and today's free models | before the assistant |
| Whether Groq, OpenRouter and Cloudflare open an account without a card | when the keys are made |
| How often other apps already use the shared free quotas | by the person who deploys |

## Risks

| Risk | What we do |
|---|---|
| Vercel Services is in beta and may change | Only `vercel.json` depends on it. Both apps also run without it |
| 5 hours of judge CPU a month is little, mainly for Java | Limits per person and in total, saved results, clear messages |
| Free AI limits shrink or end | Four providers, limits in the database, a clear "used up" message |
| 15 database connections shared by all apps in the project | 1 for each API instance, short transactions |
| The free Supabase project pauses after a quiet week | Health check four times a day. The docs say that a few requests a day are usually enough |
| Gmail stops at about 500 emails a day | Own cap of 300 codes a day, limits for each address |
| Someone with 8 or more IP addresses could use up the 300 codes of a day | At most 40 a day for one IP address, and 120 that sign-ups cannot take. Password sign-in and the demo still work |
| Looking up a login ends an open "forgot password" link of another app for the same person | Only for people who use both, and the other app can send a new link |
| The Hobby plan is for personal, non-commercial use | No payments and no ads on the site |
| Real and sample people are read together | One scope rule for every query, and a leak test for every repository method |
| Correct solutions are public in the repo | Hidden inputs are secret. Accepted for a learning site |
| 30 problems in five languages and 30 lessons are a lot of content | The problem and learning phases are split in two |

## Next

The judge: a safe place to run code in five languages, the queue, the limits and the compiler page.
