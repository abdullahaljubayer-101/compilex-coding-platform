# Decisions

Newest at the bottom. The plan was approved on 27 December 2026, with the changes in 23 to 33, and 26 to 52 on the same day. 53 to 63 followed on 28 December. "Proposed" means that a choice waits for an answer.

| # | Choice | Reason | Status |
|---|---|---|---|
| 1 | One repo, `frontend/` and `backend/`, hosted with Vercel Services | One domain, no CORS, both parts are released together | Given |
| 2 | Kysely as query builder | Supports Postgres and MySQL, small, typed, has a PGlite dialect for tests | Approved |
| 3 | Migrations use the session pooler, the API uses the transaction pooler | Kysely's migration lock belongs to a session, which transaction mode does not keep | Approved |
| 4 | Our own session cookie and `sessions` table. Supabase Auth only proves who someone is | The login is shared. Supabase's "sign out others" would also sign people out of the other apps | Approved |
| 5 | Two-step sign-in is our own TOTP, stored encrypted in `compilex` | Same reason: turning on a Supabase factor ends all other sessions of the shared login | Approved |
| 6 | Our own 6-digit codes, with Supabase's token kept behind them | Always 6 digits, our own number of tries, no change to the shared project's settings | Approved, made simpler by 42 |
| 7 | The password is chosen after the email is proven | Nobody can prepare an account for another person's address | Approved |
| 8 | Real admins must turn two-step on before the admin area opens | Admins can see CVs and personal data. Asking alone would be too weak | Approved |
| 9 | Algorithm problems are full programs, and the starter code reads the input | Same rules in five languages, nothing hidden, same as the compiler page | Approved |
| 10 | Expected answers stay in the backend, one sandbox per submission | Stops the main ways to cheat, saves the monthly quota | Approved |
| 11 | Sandbox starts from a snapshot with Java, GCC and G++ | No ready image has them. Snapshots are free up to 15 GB, own images are priced per GB | Approved |
| 12 | Hidden test inputs are generated from a secret | The repository is public | Approved |
| 13 | Saved results are used again for the same code and problem version | The same code always gives the same answer, and the free quota is small | Approved |
| 14 | A private demo copy for each visitor, made by our backend without logins | Visitors cannot disturb each other, and nothing they write is public. `DEMO_PASSWORD` is not needed | Approved |
| 15 | Signed-out and demo visitors see the sample world, real accounts see only real data | The site looks alive, and sample numbers never mix with real ones | Replaced by 23 |
| 16 | AI order: Gemini, Groq, OpenRouter, Cloudflare. Vercel AI Gateway left out | Vercel's error list says a payment method can be needed for the free credit | Approved |
| 17 | Gemini is skipped for visitors in the EEA, Switzerland and the UK | Google's terms allow only the paid service there | Approved |
| 18 | The assistant is for people of 18 and older | Terms of Gemini and Groq | Approved |
| 19 | CodeMirror 6 as editor | Smaller than Monaco, works on phones, supports all needed languages | Approved |
| 20 | TypeScript 6.0, not 7.1 | The lint tools support only versions below 6.1 today | Approved |
| 21 | Vercel Cron Jobs, not Schedules | Cron Jobs do what we need. They are called legacy, but Schedules is still in beta. The change later is small | Approved |
| 22 | XP totals, ranks and streaks are calculated, not stored | They cannot be wrong or counted twice | Approved |
| 23 | Everyone sees the sample world. Real accounts see it together with other real accounts | This is a demo project without business users, and it must look full for everyone | Given |
| 24 | Each session has a scope: the workspaces it may read and the one it writes to | One rule in one place gives real accounts more and still keeps real people out of every demo | Approved with 23 |
| 25 | Demo visitors never see a trace of real people, not even in a count | Real rows about sample rows belong to `live`, and counts are taken inside the scope | Given |
| 26 | Applications to sample jobs move by time, calculated when the page is read | The free plan runs a cron only once a day. Nothing can be late or missed | Approved |
| 27 | Real employers and admins get a starter copy in a workspace of their own | Only they can see it, by the same rule that separates demo visits. The admin can try every button without changing the sample world for others | Given for employers, approved for admins |
| 28 | A real job needs the employer's own approved company, not the starter company | "Other people see it after approval" and "only this employer sees the starter company" cannot both be true for one company | Approved |
| 29 | Signed-out visitors see the sample world only | Everyone who leaves the demo is signed out, so real names there would weaken the privacy rule of the demo | Approved |
| 30 | 30 new demo visits a day per IP address. At a limit the visitor stays signed out and can look around | Many people share one address | Given |
| 31 | The limits per IP address for demo runs (40) and demo AI messages (20) rise to 100 and 50 | Same reason as 30. The totals for the whole demo stay, so the free quota is still safe | Approved. The runs were changed by 47 |
| 32 | Phase 5 and 7 are split into 5a, 5b, 7a and 7b, with a stop after each | They hold most of the content | Given |
| 33 | Each phase adds the sample data of its own features | A feature is not finished while its page is empty | Given |
| 34 | One connection for each API instance, not two | Supabase recommends it for serverless, and 15 are shared by all apps | Approved |
| 35 | The certificate of the database provider is required for every remote database | Without it the connection could be encrypted, but to the wrong server | Approved |
| 36 | Without `DATABASE_URL` the API uses the in-memory database, but never in production | Anyone can start the project with two commands | Approved |
| 37 | Contract tests run in memory, on PGlite and on a real Postgres with a role that owns only `compilex` | PGlite needs no server, the real one proves the role, several connections and `pg` | Approved |
| 38 | `CodeRunner` and `AiProvider` get their interface with the judge and the assistant | Their exact shape depends on what the real services return. Guessing now means changing it later | Approved |
| 39 | CI compares every page with the version before the push and prints what changed | Old pages must not change by accident. It only informs and never fails | Approved |
| 40 | The invented photos and the random "+ pts" numbers are gone already | The photos came from other sites, and React's lint rules refuse random numbers in a page | Approved |
| 41 | GitHub Actions saves the pictures of all pages to a branch named `screenshots`. It holds one commit that is replaced each time, only that job may write, and it is never merged | The pages can be looked at without downloading files from GitHub, and the repo does not grow. The branch must be deleted at the handover | Approved |
| 42 | No token of Supabase is kept behind our codes, and a login is created only after the email is proven | A test with the real login server showed that confirming with a token would switch on a password that a stranger had prepared. It is also less code, and no unconfirmed addresses reach the shared user list | Approved |
| 43 | Account and profile are one table, `users` | They are always read together | Approved |
| 44 | The admin's list of people comes with the accounts, not with the other admin pages | It is the only place where the privacy of the demo can be tried in a browser: the demo admin must not find a real person there | Approved |
| 45 | On a computer, code runs in a closed Docker container, not directly on the machine | Mistakes in a test program cannot harm the computer. The same Linux, the same script and the same attacks run on a Mac, in CI and live | Approved |
| 46 | The languages come from the packages of Ubuntu, so JavaScript runs on Node.js 22 | One signed source for all five, the same on a computer and live. Node.js 24 would need a second source | Approved |
| 47 | Limits for running code count runs and processor time, for each person or visit, each IP address and everyone, for a day and for 30 days. One IP address gets 50 demo runs a day, not 100 as in 31 | With 100 of 150, one visitor could take most of a day from everyone | Approved |
| 48 | A run that failed because of the machine does not count for the person, but for the address and the total | Otherwise somebody could break machines on purpose without a limit | Approved |
| 49 | No queue. A request waits up to 15 seconds for a free machine and tells the page each step, one JSON object on a line | A queue needs a second service that always runs. With at most 10 machines at once, a short wait is enough | Approved |
| 50 | The same answer to the same task is judged once. The saved result is kept for 30 days and uses up no run. The demo and real people have separate ones | It saves the free time, mostly for the starter code. After "time limit" nothing is saved, because a busy machine can be unlucky | Approved |
| 51 | Unsaved code stays in the browser tab, also while signing in or entering the demo, and is removed when a real person signs out | Nobody loses code on the way to the demo, and the next person at the same computer finds nothing. Saving it in the account comes with the problem pages | Approved |
| 52 | The compiler page keeps three small tasks to try the judge | A visitor sees Submit and hidden tests at once, before the problem pages are there. They can go when those are finished | Approved, gone since all 30 problems are ready, see 59 |
| 53 | New limits for running code, planned with 5 seconds of processor time for each run: 200 runs a day for all real accounts and 150 for the demo, 3,120 in 30 days instead of 4,800. One real account gets 300 in 30 days instead of 400 | A real sandbox needs 3.6 seconds only to start. With the old numbers, the time would have ended long before the runs. 40 minutes a month stay free for snapshots and tests | Approved |
| 54 | The problems are files in the repo and not rows of the database. A submission points to the slug | Text, solution and tests stay together, are reviewed like code and are proven by tests before they go live. An admin will edit them on the site later, as changes on top | Approved |
| 55 | An answer or a draft for a problem has at most 16 KB, while the compiler page takes 64 KB. Handing in the same code again updates one entry, and an accepted one never changes | Answers are kept for ever in a free database of 500 MB. The longest right answer has about 2 KB | Approved |
| 56 | Learners and admins solve problems. Employers can only read them, and a demo employer goes on as a learner with one click | Points and solved problems belong to people who practice, and an employer looks for them | Approved |
| 57 | The bonus of the weekly challenge needs a right answer in that week, also from somebody who solved the problem before. Each problem gives the bonus only once in a lifetime | Good learners can always take part, and nobody can collect the same bonus again when a problem comes back | Approved |
| 58 | The learner of a new demo visit starts with three solved problems, one wrong try, two bookmarks and a draft, marked with "Sample". A new real account starts empty | No tab is empty in the demo, and nothing is invented about a real person | Approved |
| 59 | The three small tasks on the compiler page stay until all 30 problems are there, and go in part 5b | They are no longer needed as a first look at the judge, but they do no harm | Approved and done |
| 60 | Level, rank and streak are gone from the practice page until the ranking phase. It shows solved problems and points | The old numbers were invented | Approved |
| 61 | A test may take 1 second in C and C++, not 2. JavaScript and SQL keep 2 seconds, Python and Java 4 | These two are so fast that slow answers needed only 1.7 to 2.9 times the limit. Longer tests would help too, but then right answers in Python would come too close to their limit. Right answers in C and C++ need a few percent. The compiler page has the same limit | Approved |
| 62 | In place of the small tasks, the compiler page shows three problems that fit the visitor, and a link to all of them. The old address of "Customers without orders" leads to the real problem with this name, and the other two lead to the easy problems | A first program is written, and the next step is one click away. No old link ends on a broken page | Approved |
| 63 | On a phone, a problem in the list shows only its title, its summary, how hard it is, its category and its points. Minutes and the number of people who solved it are on the page of the problem. The end of the list has a button back to the search | With 30 problems the page was 11 screens long on a phone, and now it is 8. Nothing is hidden behind another tap | Approved |
| 64 | A day counts for the streak when at least one right answer is handed in on it, also to a problem that was solved before. Wrong answers and Run do not count | With 30 problems, nobody could keep a streak longer than 30 days with new ones only, and practicing again is practicing too. Quizzes can count as well when they are there | Proposed |
| 65 | People with equal XP share a place, and the next place is left out (1, 2, 2, 4). In the list, the one who reached the points first stands higher | Fair, and easy to understand. A place depends only on points | Proposed |
| 66 | Somebody with 0 XP has no place, and is not on a board. The page shows a first step in place of a number | "Place 57 of 57" for somebody who has just arrived is not true and not kind | Proposed |
| 67 | Only learners have points, levels, streaks and places. Employers and admins can look at everything. An admin who solved a problem got points until now, against the plan, and that is corrected | The leaderboard compares learners, and admins know the answers | Proposed |
| 68 | Course Finisher is shown as a badge that nobody can earn yet, with the reason. It gets its rule together with the courses | Honest, and the badge does not appear from nowhere later | Proposed |
| 69 | Following is for learners and admins, as planned, and only learners can be followed. Nobody can follow themselves, because everyone is on the own list already. A profile shows how many people follow somebody, but not who | Following is about comparing points, and employers and admins have none. Who follows whom is nobody else's business | Proposed |
| 70 | Hidden and suspended people are on no board, take no place and count nowhere as a follower. A hidden person still sees the own place. A deleted account is gone at once with points, badges and follows on both sides, and everybody below moves up | "Private" has to be true everywhere, also in a number | Proposed |
| 71 | A few sample people already have points for lesson quizzes (10 to 40 XP), although the lessons open later. Their profile says where the points come from | The plan wants people below 50 XP, so that one easy problem is enough to pass somebody. Problems alone bring at least 50 | Proposed |
