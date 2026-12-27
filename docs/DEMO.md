# Demo

One click opens the site as a learner, an employer or an admin. No sign-up, no email, no waiting.

## Several visitors at the same time

| | Three shared accounts | A private copy for each visitor |
|---|---|---|
| Two recruiters at once | they see and undo each other's work | each has their own story |
| Text and files from visitors | visible to the next visitor | visible only to the visitor who wrote them |
| Cost | none | about 200 small rows for each visit, removed at night |
| Extra code | a little | a workspace filter in every query |

**Recommendation: a private copy.** Shared accounts would let any visitor leave text or files for the next recruiter, and one visitor's reset would break another one's tour.

How it works:

- The made-up world (people, companies, jobs, past submissions) is stored once and is read only.
- Entering the demo creates a visit with its own three users, one per role. They share one workspace, so the learner's application reaches the employer, and the employer's new job reaches the admin.
- What the visitor may change is copied into the visit: one company with jobs and applications, companies and jobs waiting for approval, eight sample people to manage, and the learner's history.
- Editing a shared problem or lesson as the demo admin saves a private copy for this visit.
- Coming back in the same browser on the same day opens the same visit.

The demo users are not logins. Our backend creates the session itself, so the shared user list stays clean, no password exists that could leak, and **`DEMO_PASSWORD` is not needed**.

## One story through the three roles

1. **Employer:** post a job. It waits for approval.
2. **Admin:** approve it.
3. **Learner:** find it, apply with the ready sample CV.
4. **Employer:** open the CV and move the application to "Interview".
5. **Learner:** see the new status.

The demo bar shows the current role and switches it in one click.

## What is limited, with the sentence on the page

| Where | What the visitor sees |
|---|---|
| Emails | "The demo sends no emails. This is the email you would get." with a preview |
| Password, email codes, two-step sign-in | The real screens, with "Demo accounts have no password, so this cannot be saved here." |
| Delete account | "Use Leave demo. Your demo data is removed tonight." |
| Runs or AI used up | "The demo's free runs for today are used up. They start again at 06:00." |

## Safety

- The demo admin's queries can reach only the sample world and the visit. Real people are in another workspace that no demo session can name.
- Nothing from a demo reaches the live leaderboard, live jobs or real employers.
- Uploaded files are allowed (PDF, 2 MB, 2 per visit), are seen only inside the visit and are deleted at night.
- Sample people have `example.com` addresses and phone numbers that start with 000. Each sample person and job has a "Sample" label.
- Limits for each visitor and each IP address: 5 new visits a day per IP address, 300 open visits together.

## Nightly reset

A cron entry calls `/api/cron/nightly` once a day with `CRON_SECRET`. On the free plan it runs at some minute inside the chosen hour, and Vercel says that a run can be missed or doubled ([docs](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs)). So:

- the first call of the day writes a row in `task_runs`, and a second call finds it and does nothing
- it removes visits that were quiet for two hours, and all visits older than a day
- it moves the dates of the sample world forward, so "this week" is never empty
- visits also expire by themselves after 24 hours, so a missed night is harmless

## Checklist

Filled in as each phase adds its features. "Page" is where a demo visitor can use it.

| Feature | Role | Page | Phase | Works |
|---|---|---|---|---|
| Enter the demo from hero, header, sign-in, sign-up | - | `/`, `/sign-in`, `/sign-up` | 3 | |
| Demo bar: switch role, leave, create an account | all | everywhere | 3 | |
| Things to try list | all | first page of each role | 10 | |
| Sign-up, email code, forgot and reset password (shown, explained) | - | `/sign-up`, `/sign-in`, `/forgot` | 3 | |
| Change password, two-step, other devices, delete account (shown, explained) | all | `/settings` | 3 | |
| Edit profile | all | `/settings` | 3 | |
| Run code in JavaScript, Python, Java, C, C++ with input | all | `/compiler` | 4 | |
| Search, filters, four tabs, bookmarks | learner | `/practice` | 5 | |
| Run and submit, all results, hints, related problems | learner | `/practice/problem/:slug` | 5 | |
| SQL, backend and frontend problems | learner | `/practice/problem/:slug` | 5 | |
| Saved drafts, past submissions | learner | `/practice/problem/:slug` | 5 | |
| Weekly challenge with bonus | learner | `/practice` | 5 | |
| XP, level, streak, badges | learner | `/people/:username` | 6 | |
| Leaderboard: global, monthly, friends, improvers | learner | `/leaderboard` | 6 | |
| Follow people, public profile | learner | `/people/:username` | 6 | |
| Paths, courses, enroll, continue, save | learner | `/learn` | 7 | |
| Lessons and quizzes | learner | `/learn/course/:slug` | 7 | |
| Tutorials | all | `/learn/tutorial/:slug` | 7 | |
| Visualizer: six algorithms, own input, speed | all | `/visualizer` | 7 | |
| Job search, filters, CSV export | all | `/jobs` | 8 | |
| Apply with the sample CV or an own PDF, follow the status | learner | `/jobs/:id`, `/applications` | 8 | |
| Company, post and edit a job | employer | `/employer` | 8 | |
| Read applications, open a CV, change the status | employer | `/employer/jobs/:id` | 8 | |
| Approve companies and jobs | admin | `/admin/approvals` | 8 | |
| Assistant: chat, explain, review, convert, problem hints | all | `/assistant`, problem page | 9 | |
| Manage problems, lessons, tutorials | admin | `/admin/content` | 9 | |
| Manage users, numbers, audit log | admin | `/admin` | 9 | |
| About, contact, privacy, terms, 404 | all | footer | 10 | |
