# Progress

## How we work

- One part at a time: build it, test it, commit it, push it, and only then start the next part.
- The phases are 1 plan, 2 foundation, 3 accounts, 4 judge, 5a problem page and the first 10 problems, 5b the other 20 problems, 6 ranking, 7a learning pages, visualizer and the first 2 courses, 7b the other courses and the tutorials, 8 jobs, 9 assistant and admin, 10 demo and design, 11 review and handover.
- Work stops after each phase and after each part of 5 and 7.
- Each phase adds the sample data for its own features. A feature is not finished while its page is empty.

## Now

All phases are built. The last one, review and handover, waits for a look and a yes. What is left needs the live accounts, and `HANDOVER.md` has it in the order of doing.

## Done

- **Plan:** `ARCHITECTURE.md`, `DATABASE.md`, `API.md`, `JUDGE.md`, `DEMO.md`, `AI-PROVIDERS.md`, `CONTENT.md`, `DECISIONS.md`
- **Repo:** `frontend/`, `backend/`, `shared/` and `e2e/` as npm workspaces, current package versions with exact numbers, strict TypeScript, one lint config
- **Clean-up:** the name is CompileX everywhere, no outside scripts, fonts or photos, 39 unused source files and 40 packages removed
- **Backend:** settings check, one error format, request ids, safe logs, health check, one file that wires the adapters
- **Database:** connection for a pooler, migrations, first tables (`rate_limits`, `task_runs`)
- **Interfaces with in-memory adapters and contract tests:** database, login, file storage, email
- **Hosting:** `vercel.json` with both services, security headers and four health check entries. A local production build works
- **CI:** lint, types, backend tests with a real Postgres and a real login server, the tests of the judge on a computer of their own, builds, every page in a real browser, visual comparison, and pictures of all pages on the branch `screenshots`
- **Accounts:** sign-up with an emailed code, sign-in with a password or a code, forgotten password, change of password, two-step sign-in with an app and recovery codes, list of devices and signing them out, deleting the account
- **Emails:** our own templates, sent through SMTP. On a computer they become files
- **Permissions:** one table says who may call each route, and a test calls every route as each kind of caller. The scope of a session decides which rows it reads
- **People:** profile, public profile page with points, badges and solved problems, following somebody, 40 sample people with a label, list of people for admins
- **Demo:** one click for each role, a private copy for each visitor, the demo bar, and a nightly clean-up
- **Judge:** five languages and SQL in a closed machine that is destroyed after each job, hidden tests, 19 kinds of attacks as tests, limits for time, memory, output and files
- **Limits for free computing time:** for each person or demo visit, each IP address and everyone, for a day and for 30 days, always below what Vercel gives for free, with the measured 3.6 seconds for the start of each machine
- **Judge in a real Vercel Sandbox:** tested by the owner of the site on 27 and 28 December 2026. All languages, SQL and every attack passed. The six problems of the first test are fixed, and the second one passed with 106 of 106 tests. The time limits of all 30 problems are right there too, also those of the five problems that got larger tests on 28 December, and machines that did not get ready were replaced
- **Compiler page:** editor with colors that works with the strict security headers and the keyboard, input and output, a clear message for every way a run can end, and a next step to three fitting problems
- **30 problems:** five categories, from easy to hard, with our own texts, examples, hints and hidden tests. Each one is proven with right, wrong, slow and starter answers in every language it offers
- **Practice page:** search, filters, four lists (all, recommended, completed, bookmarked), points, and the challenge of the week with a real end time
- **Problem page:** examples with tables for queries, hints one by one, Run and Submit, drafts in the account for each language, past answers with code and result, people who solved it, related problems, and a button to the editor on small screens
- **Points:** once for each problem and person, also when two answers arrive at the same moment
- **Levels, streaks and places:** calculated for learners when somebody looks, with days, weeks and months of Dhaka, and shown on the practice page
- **Badges:** all eight can be earned
- **Leaderboard:** all time, this month, friends and weekly improvers, each with the own place or a first step
- **Sample activity:** what 32 sample learners have solved, from nothing to nearly all 30, with their streaks, badges and follows, and with dates that move on every night
- **Learning pages:** three paths and six courses with 5 lessons each. Starting, continuing, leaving and saving
- **Lessons:** 30 of them, with our own texts. A test runs every code example and every question about code, also in React, HTML and CSS. Good and bad designs are small pages that a browser checks. Links lead to fitting problems and to the visualizer
- **Tutorials:** six guides from an empty folder to something that works, with the versions they were written for. A test follows each of them step by step. Everybody can read them, and whoever is signed in or in the demo can save them
- **Quizzes:** three questions for each lesson. The right answers never reach the browser before an attempt. Points, the day for the streak and Course Finisher come once, also when many attempts arrive at the same moment
- **Visualizer:** bubble, merge and quick sort, binary search, BFS and DFS with own input, three speeds, pause, and single steps forward and back. It works with the keyboard, and nothing slides for people who do not want movement
- **Jobs:** search with filters, pages for each job, and a CSV file in which no cell can start a formula
- **Employers:** present a company, post, change and close jobs, read applications, open CVs and answer. New employers get a private company to practice with
- **Applications:** with a note and an own PDF or the ready sample CV, every step with its time, and taking it back. Sample jobs answer by themselves
- **CVs:** in a private bucket, checked by their content, open only for the owner, that employer and an admin, with a link that ends after a minute. Files of deleted CVs, accounts and demo visits leave the storage, also when it did not answer the first time
- **Approvals:** admins read companies and jobs before others see them, and every decision and every opened CV is written down
- **Managing people:** admins change roles and suspend, which works at once in open sessions too. One admin is always left, and every change is written down
- **Managing content:** admins change the texts of problems, courses, lessons and tutorials on the site, and hide problems and tutorials. The files keep the original, and a demo admin changes only the own copy
- **Numbers:** people, answers of the last 14 days, lessons and jobs, real and made-up ones apart, and what is left of every free limit
- **Audit log:** what admins have changed and which CVs they have opened, with names, real and made-up entries apart
- **Pages:** header with a phone menu and an account menu, footer without dead links. Each page is loaded when somebody opens it, so the first download is 151 kB and not 218 kB (compressed)
- **Home page:** a small program with a bug that visitors fix in the page, what the site can do, and the demo with one click. A test compares every number on it with the content
- **Things to try:** a list on the first page of each role, with the five steps of the story in the demo and with first steps for real accounts. It can be closed and opened again
- **About, Contact, Privacy, Terms and 404:** written from what the code does, in plain words. They name the owner with an email address and three links, and the team that built the first version
- **API reference:** a page at `/api/docs` and an OpenAPI file, made from the routes that run. A test compares them with `API.md`, and another one compares every answer with what they promise
- **Security review:** every route was called with strange input, and as every kind of caller with the ids of others. Many requests at the same moment were tried on a real Postgres. What was found is fixed and has tests
- **Handover:** `README.md`, `SWITCHING-PROVIDERS.md` and `HANDOVER.md`. The steps of the README, the setup of the database, and saving and restoring it were done on a fresh copy
- **Tour:** a browser test uses the main features of each role and plays the whole story, with clicks only

## Not done

- New problems, lessons and tutorials cannot be made on the site. They come as files, with tests
- Nothing ran against the live Supabase project, Gmail or a deployment on Vercel yet. `HANDOVER.md` lists what to test there

## Not checked yet

| What | When |
|---|---|
| The new tables of the practice pages, the ranking, the learning pages, the jobs, the assistant and the admin pages in the real Supabase project | `migrate` and `seed`, steps in `HANDOVER.md` |
| Whether the cron entries run together with Vercel Services. The local build keeps them | first deployment |
| Saving, opening and deleting a file in the real bucket. The same file server passed in a container | first deployment, list in `HANDOVER.md` |
| Encryption and certificate check against the real Supabase pooler | first deployment |
| Sign-in against the real Supabase project, and sending through Gmail | first deployment, list in `HANDOVER.md` |
| The assistant with a real company. All tests use a made-up one | when the keys are made, `npm run ask-ai --workspace backend` |
| Whether Groq, OpenRouter and Cloudflare open an account without a card, and the free limits of Groq | when the keys are made |
| How often other apps already use the shared free quotas | by the person who deploys |

## Risks

| Risk | What we do |
|---|---|
| Pages that everybody can read have no limit of their own for each IP address | Vercel stops large attacks for free, and `HANDOVER.md` says how to turn on its check for visitors |
| Somebody who knows an email address can block its password sign-in for 15 minutes with 10 wrong tries, and use up its 10 codes of a day | Whoever is signed in stays signed in, and nobody gets into the account this way. Without the limits, passwords and codes could be guessed |
| Vercel Services is in beta and may change | Only `vercel.json` depends on it. Both apps also run without it |
| 5 hours of judge CPU a month is little: the start of a machine alone takes 3.6 seconds | Limits per person, per IP address and in total, saved results, clear messages |
| Someone with 3 to 7 or more IP addresses could use up the free computing time of a day or a month | The demo and real accounts have separate parts, and it never costs money. The rest of the site still works |
| About 3 of 100 machines do not get ready, and rarely the second one does not either | Another machine is tried after 15 seconds. When that fails too, the page asks to try again, and the run does not count for the visitor |
| A Docker machine of the tests can hang on the computers of GitHub. It happened once, on 28 December, with a Java answer that normally takes 3 seconds | The same answer passed 100 of 100 times on another computer, so no limit was changed. The live site does not use Docker. If it happens again, look for the cause |
| A slow C or C++ answer can pass on a fast computer. Three Sum, Range Sum with Updates and Word Search Tree needed only 2.2 to 3.7 times the time limit on a Mac, and on another computer Two Sum and Recent Items Cache were below 4 times too | All five got larger hidden tests on 28 December. Alone, with nothing else running, every slow C and C++ answer to every problem now needs at least 4.8 times the limit there, and the tests ask for 4 times. The right answers need 18 percent at most, and below 40 percent on the slower computers of GitHub. The five passed in the real sandbox too, see `HANDOVER.md` |
| The free plan of Vercel counts sandboxes of all projects in the account | Our limits leave 13 percent of the time. Another project that uses Sandbox needs its own account |
| The free storage has 1 GB and 5 GB of traffic a month, together with the other apps | Our files stay below 500 MB, with 500 downloads a day. The sample CV needs no storage |
| A PDF can hold something harmful for the program that opens it | We never open or show it, and it is saved as a file. We do not scan for viruses |
| Free AI limits shrink or end | Five providers, limits in the database, a clear "used up" message |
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

`HANDOVER.md`, from step 1 to step 13. This file is deleted before the merge.
