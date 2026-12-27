# Progress

## How we work

- One part at a time: build it, test it, commit it, push it, and only then start the next part.
- The phases are 1 plan, 2 foundation, 3 accounts, 4 judge, 5a problem page and the first 10 problems, 5b the other 20 problems, 6 ranking, 7a learning pages, visualizer and the first 2 courses, 7b the other courses and the tutorials, 8 jobs, 9 assistant and admin, 10 demo and design, 11 review and handover.
- Work stops after each phase and after each part of 5 and 7.
- Each phase adds the sample data for its own features. A feature is not finished while its page is empty.

## Now

Foundation: `frontend/` and `backend/`, database connection and migrations, error format, health check, in-memory adapters, contract tests and CI.

## Done

- The plan is written and approved: `ARCHITECTURE.md`, `DATABASE.md`, `API.md`, `JUDGE.md`, `DEMO.md`, `AI-PROVIDERS.md`, `CONTENT.md`, `DECISIONS.md`

## Not done

There is no backend, no database, no tests and no CI yet. The known problems of the old pages are still there.

## Not checked yet

| What | When |
|---|---|
| Start time of a sandbox, and the real CPU use of each language | with the judge, needs a live key |
| Whether the cron entries run together with Vercel Services. The local build keeps them | first deployment |
| Encryption and certificate check against the real Supabase pooler | first deployment |
| What Supabase does with a sign-up for a login that was never confirmed | first live test |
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
| Gmail stops at about 500 emails a day | Own cap of 300, limits on codes |
| The Hobby plan is for personal, non-commercial use | No payments and no ads on the site |
| Real and sample people are read together | One scope rule for every query, and a leak test for every repository method |
| Correct solutions are public in the repo | Hidden inputs are secret. Accepted for a learning site |
| 30 problems in five languages and 30 lessons are a lot of content | The problem and learning phases are split in two |

## Next

Accounts: sign-in, our own emails, sessions, roles, settings, and the one-click demo with the sample people.
