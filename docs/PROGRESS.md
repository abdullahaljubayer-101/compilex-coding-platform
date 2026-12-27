# Progress

## Now

The plan is written and waits for approval. No product code has changed.

## Done

- Read the whole existing front end
- Architecture and interfaces: `ARCHITECTURE.md`
- Tables: `DATABASE.md`
- Routes and permission table: `API.md`
- Judge: `JUDGE.md`
- Demo and feature checklist: `DEMO.md`
- AI providers: `AI-PROVIDERS.md`
- Problems, courses and sample data: `CONTENT.md`
- Choices with reasons: `DECISIONS.md`

## Not done

Everything else. There is no backend, no database, no tests and no CI yet. The known problems of the old pages are still there.

## Not checked yet

| What | When |
|---|---|
| Start time of a sandbox, and the real CPU use of each language | with the judge, needs a live key |
| Cron entries together with Vercel Services | first deployment |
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
| 15 database connections shared by all apps in the project | 2 for each API instance, short transactions |
| The free Supabase project pauses after a quiet week | Health check four times a day. The docs say that a few requests a day are usually enough |
| Gmail stops at about 500 emails a day | Own cap of 300, limits on codes |
| The Hobby plan is for personal, non-commercial use | No payments and no ads on the site |
| Correct solutions are public in the repo | Hidden inputs are secret. Accepted for a learning site |
| 30 problems in five languages and 30 lessons are a lot of content | The problem and learning phases may be split in two |

## Next

After approval: move the app into `frontend/`, start `backend/`, database connection and migrations, error format, health check, in-memory adapters, contract tests, CI, and the right name everywhere.
