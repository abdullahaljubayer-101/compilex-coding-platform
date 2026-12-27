# Decisions

Newest at the bottom. "Proposed" means that it waits for approval.

| # | Choice | Reason | Status |
|---|---|---|---|
| 1 | One repo, `frontend/` and `backend/`, hosted with Vercel Services | One domain, no CORS, both parts are released together | Given |
| 2 | Kysely as query builder | Supports Postgres and MySQL, small, typed, has a PGlite dialect for tests | Proposed |
| 3 | Migrations use the session pooler, the API uses the transaction pooler | Kysely's migration lock belongs to a session, which transaction mode does not keep | Proposed |
| 4 | Our own session cookie and `sessions` table. Supabase Auth only proves who someone is | The login is shared. Supabase's "sign out others" would also sign people out of the other apps | Proposed |
| 5 | Two-step sign-in is our own TOTP, stored encrypted in `compilex` | Same reason: turning on a Supabase factor ends all other sessions of the shared login | Proposed |
| 6 | Our own 6-digit codes, with Supabase's token kept behind them | Always 6 digits, our own number of tries, no change to the shared project's settings | Proposed |
| 7 | The password is chosen after the email is proven | Nobody can prepare an account for another person's address | Proposed |
| 8 | Real admins must turn two-step on before the admin area opens | Admins can see CVs and personal data. Asking alone would be too weak | Proposed |
| 9 | Algorithm problems are full programs, and the starter code reads the input | Same rules in five languages, nothing hidden, same as the compiler page | Proposed |
| 10 | Expected answers stay in the backend, one sandbox per submission | Stops the main ways to cheat, saves the monthly quota | Proposed |
| 11 | Sandbox starts from a snapshot with Java, GCC and G++ | No ready image has them. Snapshots are free up to 15 GB, own images are priced per GB | Proposed |
| 12 | Hidden test inputs are generated from a secret | The repository is public | Proposed |
| 13 | Saved results are used again for the same code and problem version | The same code always gives the same answer, and the free quota is small | Proposed |
| 14 | A private demo copy for each visitor, made by our backend without logins | Visitors cannot disturb each other, and nothing they write is public. `DEMO_PASSWORD` is not needed | Proposed |
| 15 | Signed-out and demo visitors see the sample world, real accounts see only real data | The site looks alive, and sample numbers never mix with real ones | Proposed |
| 16 | AI order: Gemini, Groq, OpenRouter, Cloudflare. Vercel AI Gateway left out | Vercel's error list says a payment method can be needed for the free credit | Proposed |
| 17 | Gemini is skipped for visitors in the EEA, Switzerland and the UK | Google's terms allow only the paid service there | Proposed |
| 18 | The assistant is for people of 18 and older | Terms of Gemini and Groq | Proposed |
| 19 | CodeMirror 6 as editor | Smaller than Monaco, works on phones, supports all needed languages | Proposed |
| 20 | TypeScript 6.0, not 7.1 | The lint tools support only versions below 6.1 today | Proposed |
| 21 | Vercel Cron Jobs, not Schedules | Cron Jobs do what we need. They are called legacy, but Schedules is still in beta. The change later is small | Proposed |
| 22 | XP totals, ranks and streaks are calculated, not stored | They cannot be wrong or counted twice | Proposed |
