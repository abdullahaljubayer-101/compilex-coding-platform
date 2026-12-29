# Database

All tables live in the Postgres schema `compilex`. Nothing touches `public`, `auth` or any other schema. The app connects as the role `compilex_app`.

## Schema and role

A schema and a role for it have to be there before the first migration. Somebody with the right to make roles runs this once:

```sql
create role compilex_app with login password 'THE-PASSWORD';
grant compilex_app to current_user;
create schema compilex authorization compilex_app;
```

`npm run migrate --workspace backend` makes the tables, and `npm run seed --workspace backend` adds the sample world. Both can run again at any time. There are no migrations backwards, so save the schema before each one: `pg_dump "<address>" --schema=compilex --no-owner --format=custom --file=compilex.dump`.

A test with a real Postgres checks that this role is enough for everything, and that it cannot read or make anything outside its schema.

The CVs are not in the database but in a private bucket with the name `compilex`, for PDF files of at most 2 MB, without versions and without policies.

## Rules for every table

- `id` is a UUID made in our code. Times are `timestamptz` in UTC. "Today" for streaks is the date in `Asia/Dhaka`.
- Tables that people write to have a `workspace_id`. It says which world a row belongs to:

| `workspace_id` | Meaning |
|---|---|
| `live` | real people and what they do |
| `sample` | the made-up world. Only the seed and the nightly job write here |
| `shared` | courses, lessons and tutorials, the same for everyone |
| an id | a private copy: one demo visit, or the starter data of one real employer or admin |

### Who reads and writes what

Each session gets one **scope**: the workspaces it may read, and the one it writes to.

| Who | Reads | Writes to |
|---|---|---|
| Signed out | `shared`, `sample` | nothing |
| Demo visitor, any role | `shared`, `sample`, the own visit | the own visit |
| Real learner | `shared`, `sample`, `live` | `live` |
| Real employer | `shared`, `sample`, `live`, the own starter copy | `live`, and the starter copy for its own rows |
| Real admin | `shared`, `sample`, `live`, the own starter copy | `live`, `shared` for problems and lessons, and the starter copy for its own rows |

- The scope comes from the session, never from the request. Every repository method that shows people to each other takes it as its first argument. Methods for things that only the owner may see, like drafts, take the id of the signed-in person instead. A contract test checks each method for leaks: a demo scope must never return a `live` row.
- A row that a real person makes about a sample row belongs to `live`. Example: a real learner follows a sample person, or applies to a sample job. The sample row itself does not change.
- So every count is taken inside the reader's scope. A demo visitor who opens a sample person sees the followers from the sample world and the own visit, not the real ones.
- If a demo admin edits a problem or a lesson, the edit is saved as a private copy (`origin_id` points to the original) that only this visit sees.
- Nobody edits a sample row. Where a page needs something to change, for example a company to approve, the private copy holds one.

### Sample rows

- They have fixed ids, so seeding again updates them and never makes doubles.
- They are never deleted, because real rows may point to them. A sample row that is not wanted any more is hidden.
- All user names of sample people end in `-sample`. Nobody else may choose such a name, so a name means one person in every scope.

## People and sign-in

| Table | Main columns | Notes |
|---|---|---|
| `users` | id, workspace_id, auth_subject, email, role, status, is_sample, username, display_name, bio, links, is_public, welcomed_at, created_at | One table for account and profile, because they are always read together. `auth_subject` is the login's id at the auth provider, empty for demo and sample people. Unique (auth_subject) and (workspace_id, username). The end `-sample` is reserved |
| `sessions` | token_hash, user_id, state, created_at, last_used_at, expires_at, device_label | `state` is `pending_second_step` or `active`. Only the hash of the token is kept. The newest 20 of a person stay, and the newest 5 that wait for the second step |
| `email_challenges` | id, purpose, code_hash, details_encrypted, tries, created_at, expires_at, used_at | sign-up, sign-in and password reset. A row is also written for an unknown address, so nobody can tell the difference |
| `two_factor` | user_id, secret_encrypted, enabled_at, last_used_step | the last step stops a code from being used twice |
| `recovery_codes` | user_id, code_hash, used_at | |

`sessions`, `two_factor` and `recovery_codes` disappear with their user.

## Practice

| Table | Main columns | Notes |
|---|---|---|
| `submissions` | id, workspace_id, user_id, problem_slug, problem_version, language, code, code_hash, verdict, passed, total, result, created_at | unique (user_id, problem_slug, code_hash): the same code again updates its row, and an accepted one never changes. `result` is what the page shows, so it holds nothing of a hidden test |
| `drafts` | user_id, problem_slug, language, code, updated_at | key (user_id, problem_slug, language). All of a person together have at most 400 KB, in the demo 60 KB |
| `bookmarks` | user_id, target_type, target_id, created_at | key (user_id, target_type, target_id). `target_type` is `problem`, `course` or `tutorial` |
| `weekly_challenges` | week_start, problem_slug, bonus_xp | written once per week, so adding problems later does not change a week |

The problems themselves are files in `backend/content/problems`, with their texts, starter code, examples, solution and the way to make the hidden tests from the secret. `problem_slug` points to them, so a slug never changes. What an admin changes on the site lies on top of them, in `content_edits`.

- A problem counts as solved when an accepted submission exists. No mark is stored, so none can be wrong.
- Everything above belongs to its user and disappears with the account or the demo visit.
- **Nobody can fill the database alone.** The newest 20 sessions of a person stay, all drafts together have at most 400 KB, and everything that writes a line for ever, like the audit log, has a limit of 300 a day. A demo visit has smaller limits, see `DEMO.md`.
- An answer or a draft has at most 16 KB. The limits for running code allow at most 1,800 new answers in 30 days from all real accounts together, which is 29 MB in the worst case. The free database has 500 MB.

## Ranking

| Table | Main columns | Notes |
|---|---|---|
| `xp_events` | user_id, reason, ref, workspace_id, amount, created_at | key (user_id, reason, ref): this alone makes XP count once, even when two submissions arrive together. `ref` is the slug of the problem, also for the weekly bonus |
| `activity_days` | user_id, day | key (user_id, day), Dhaka date. A day with at least one right answer, also to a problem that was solved before, or with a quiz that was passed for the first time. Code that was already accepted for the same problem brings no day. Spaces, line breaks and the chosen language are ignored in this comparison |
| `user_badges` | user_id, badge, earned_at | key (user_id, badge), so a badge counts once and keeps its date. The API sends only the date in Dhaka, so every visitor sees the same day. The rules live in `services/ranking/badges.ts` |
| `follows` | follower_id, followed_id, created_at | key (follower_id, followed_id), and nobody follows themselves. It belongs to the world of the follower |

Totals, ranks, levels, streaks and "weekly improvers" are always calculated from `xp_events` and `activity_days`. No total is stored, so none can be wrong.

- XP: Easy 50, Medium 100, Hard 150, weekly challenge bonus 50, lesson quiz passed 10.
- Level n starts at `50 * n * (n - 1)` XP: level 2 at 100, level 3 at 300, level 5 at 1,000.
- The week runs Monday 00:00 to Sunday 23:59 in Dhaka. The month starts at 00:00 on its first day there.
- A streak counts days in a row up to today. When today does not count yet, it counts up to yesterday, so it is only lost after a whole day without one.
- Only learners get points, days and badges. The place of a person is 1 plus the number of people with more points, so equal points mean the same place.
- Sample people have XP from very low to high. The lowest have 10, 20 and 40 XP, so one easy problem is enough to pass someone on the first day. The boards of the month and of the week follow the same rule, also on their first day. These few points come from the quizzes of the first lessons.
- Hidden and suspended people do not exist for others: not on a board, not in a place, not as a follower and not in a count. A hidden person still sees the own place.
- A new learner has 0 XP, no badges and no history. Nothing is invented for real people.
- The weekly bonus counts for a right answer that is submitted in the week, also when the problem was solved before. Each problem gives it once in a lifetime.
- Points, the day and the badges of an answer are given in the same transaction that saves it. It locks the person first, so two answers at the same moment go one after the other, and a badge that needs both is not missed.
- The four boards are one query, which counts the points and compares everybody in the database. All time, this month (since the first day), friends (you and whom you follow, all points) and weekly improvers (points since Monday, with the places won on the board of all time).
- Recommended: four unsolved problems from the categories where you solved the fewest, easiest first. The page says so.

## Learning

Paths, courses, lessons, quizzes and tutorials are files in `backend/content/courses` and `backend/content/tutorials` and not rows, like the problems. The database keeps only what people do:

| Table | Main columns | Notes |
|---|---|---|
| `enrollments` | user_id, target_type (`path` or `course`), target_slug, workspace_id, created_at | key (user_id, target_type, target_slug). Leaving a course deletes the row, and the passed lessons stay |
| `passed_lessons` | user_id, course_slug, lesson_slug, workspace_id, passed_at | key (user_id, course_slug, lesson_slug), so a quiz is passed for the first time only once, also when two attempts arrive together |

Saved courses and tutorials are `bookmarks` with the type `course` or `tutorial`. Nothing else is kept about tutorials. The answers of an attempt are not kept. Progress, "Continue" and the minutes of a lesson are calculated when somebody looks.

## Jobs

| Table | Main columns | Notes |
|---|---|---|
| `companies` | id, workspace_id, owner_id, name, website, about, status, review_note, turned_down_at, is_sample, created_at, updated_at | `pending`, `approved`, `rejected`. Editing an approved company sends it back to `pending` |
| `jobs` | id, workspace_id, company_id, title, location, is_remote, type, level, salary, description, status, review_note, turned_down_at, is_sample, created_at, updated_at, published_at, closes_at | `draft`, `pending`, `published`, `rejected`, `closed`. Editing the text of a published job sends it back to `pending` |
| `job_skills` | job_id, place, skill | in the order of the employer |
| `files` | id, workspace_id, owner_id, storage_key, original_name, size, sha256, created_at | uploaded CVs. The key is random and holds no name. Without an owner, a row only says which file the storage still has to remove |
| `applications` | id, workspace_id, job_id, applicant_id, job_title, company_name, is_sample_job, is_automatic, uses_sample_cv, cv_file_id, note, status, created_at, updated_at | unique (job_id, applicant_id). Title and company are copied, so the history stays right when the job changes or goes away |
| `application_events` | id, application_id, status, created_at | the history that the applicant follows |
| `content_edits` | workspace_id, type, slug, texts, is_hidden, edited_by, updated_at | key (workspace_id, type, slug). What admins have changed in a problem, course, lesson or tutorial. `everyone` is the workspace for real admins, and a demo visit has its own. `texts` holds for each field what it `was` in the file and what it is `now`. When the file gets another text, the edit no longer counts, and the admin sees both |
| `audit_log` | id, workspace_id, actor_id, action, target_id, detail, created_at | what admins decide and change, and which CVs they open. `detail` says it exactly, like "learner to employer" |

A job is open for others when it is published, its last day is not over, its company is approved, and its owner is still an employer and not suspended. This is worked out when somebody looks, so no job has to run on time. The last day ends at midnight in Dhaka.

`turned_down_at` is set when an admin says no to a company or a job, and only a yes empties it. As long as one of the two is set, the employer gets no names, notes and CVs of the applicants, cannot answer them, and links from before stop working. The status cannot say this, because the employer changes it by editing, closing or saving a draft. A job that was closed normally keeps its applications, and so does one that only waits for a new yes. The applicants keep their history, and an admin can still open a CV.

`updated_at` also protects decisions: the admin sends back the time of the text that was on the screen. When the employer has changed it meanwhile, nothing is decided.

### Sample jobs, sample CV and starter copies

- **Sample CV:** one ready PDF in the sample world. Every learner can pick it, so nobody has to upload a real one. An employer sees the label "Sample CV" on it.
- **Applications to sample jobs** move by themselves: "Received", after 2 minutes "In review", after 1 day "Interview", after 3 days a decision. The step is calculated from the time of the application when the page is read. So no job has to run on time and nothing can be missed. The page says: "This company is a sample. Its answers are automatic." Withdrawing stops it.
- **Starter copy of an employer:** one sample company, three jobs and eight applications from sample people. It is made once, in its own workspace, so only this employer can read it. Its jobs never wait for approval and are never shown to others.
- **Real jobs of an employer** need an own company. The company and each job wait for approval by a real admin before others see them. The starter company cannot be used for them, because it is made up.
- **Starter copy of a real admin:** two companies and three jobs that wait for approval, and eight sample people to manage. The admin can try every button without changing the sample world for others.

## Assistant, limits and demo

| Table | Main columns | Notes |
|---|---|---|
| `ai_consents` | user_id, notice_version, accepted_at | who has agreed to which version of the notice about the AI companies |
| `ai_chats` | id, user_id, title, problem_slug, created_at, updated_at | at most 30 for each person, a new one takes the place of the oldest. Only the owner reads them, no admin does. The owner can delete them |
| `ai_messages` | id, chat_id, place, role, task, text, company, is_cut, created_at | unique (chat_id, place). Question and answer are saved together, so there is no question without an answer |
| `ai_provider_state` | provider, blocked_until, reason, detail | which AI model rests, and until when. Shared by all API instances |
| `rate_limits` | bucket, window_start, hits, expires_at | key (bucket, window_start), raised in one statement |
| `usage_counters` | bucket, day, runs, cpu_ms | key (bucket, day). Code runs for each person or demo visit, each IP address and everyone, and in the same way the questions to the assistant (`runs` counts them) |
| `open_runs` | id, buckets, day, ends_by | jobs that use a machine right now |
| `saved_results` | key, result, created_at | results of the judge. The key is a hash of the code and the tests. Deleted after 30 days |
| `demo_visits` | id, visitor_hash, created_at, last_seen_at | the id is also the workspace of the visit |
| `task_runs` | task, run_key, started_at, finished_at, result | unique (task, run_key): a second nightly reset does nothing |

IP addresses are stored only as a keyed hash. Limits for minutes and hours are deleted the next night, and the ones for running code after 31 days.

## The nightly job

1. Moves all dates of the sample world forward by the days since the last move. Totals and streaks of sample people stay the same, and "this week" and "this month" have points again. It runs in the first hour after midnight in Dhaka.
2. Writes the solved problems, passed lessons, points, streaks, badges, follows, jobs and applications of the sample people again, makes the practice copies that are missing, and the challenge of the week if nobody has looked yet.
3. Deletes demo visits that are over, with their files.
4. Deletes expired sessions, used or expired codes, old counters, old results of the judge, and files that belong to a deleted account.

It never changes or deletes what a real account did: no submission, follow, XP, application, job or starter copy. A test runs it on a database with real rows and compares them before and after.

## Deleting an account

One transaction deletes the profile, sessions, drafts, submissions, XP, follows, chats, applications, CV records, companies, jobs and the private copy to practice with. The only admin cannot do it before somebody else is an admin. Whoever has applied for one of these jobs keeps the history, with the title and the name of the company. The CV files are removed from storage next. If that step fails, the nightly task tries again. The login itself stays, because other apps may use it.
