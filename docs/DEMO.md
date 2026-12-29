# Demo

One click opens the site as a learner, an employer or an admin. No sign-up, no email, no waiting.

CompileX is a demo project, so the sample world is not only for the demo. Everyone sees it: signed-out visitors, demo visitors and real accounts. Real accounts also see each other. `DATABASE.md` has the exact table.

## Several visitors at the same time

| | Three shared accounts | A private copy for each visitor |
|---|---|---|
| Two recruiters at once | they see and undo each other's work | each has their own story |
| Text and files from visitors | visible to the next visitor | visible only to the visitor who wrote them |
| Cost | none | a small number of rows for each visit, about 100 rows with 33 KB, removed at night. All 300 visits together take 10 MB |
| Extra code | a little | a workspace filter in every query |

**Recommendation: a private copy.** Shared accounts would let any visitor leave text or files for the next recruiter, and one visitor's reset would break another one's tour.

How it works:

- The sample world (people, companies, jobs, past submissions) is stored once. No visitor can change it.
- Entering the demo creates a visit with its own three users, one per role. They share one workspace, so the learner's application reaches the employer, and the employer's new job reaches the admin.
- What the visitor may change is copied into the visit: an approved company with three jobs and eight applications, two companies and three jobs that wait for approval, the learner's history with two applications to sample jobs, and eight sample people to manage (phase 9).
- Editing a shared problem or lesson as the demo admin saves a private copy for this visit.
- The learner of a new visit has solved three problems already, one on each of the three days before, with one wrong try, two bookmarks and a draft. So there is a streak that waits for today. The learner also follows four sample people. The page marks these answers with "Sample", and a test proves that they are what they say.
- Coming back in the same browser on the same day opens the same visit.

The demo users are not logins. Our backend creates the session itself, so the shared user list stays clean, no password exists that could leak, and **`DEMO_PASSWORD` is not needed**.

## One story through the three roles

1. **Employer:** post a job. It waits for approval.
2. **Admin:** approve it.
3. **Learner:** find it, apply with the ready sample CV.
4. **Employer:** open the CV and move the application to "Interview".
5. **Learner:** see the new status.

The demo bar shows the current role and switches it in one click. The list "Things to try" on the first page of each role has these five steps too, and each one switches to the right role and page.

## What is limited, with the sentence on the page

| Where | What the visitor sees |
|---|---|
| Emails | "The demo sends no emails. This is the email you would get." with a preview |
| Password, email codes, two-step sign-in | The real screens, with "Demo accounts have no password, so this cannot be saved here." |
| Delete account | "Use Leave demo. Your demo data is removed tonight." |
| Runs used up | "This demo visit has used up its free computing time. Please try again in 5 hours." The same for the network and for the whole demo |
| AI used up | "This demo visit has used up its questions for today. Please try again in 5 hours." For the network: "Your network has used up its questions for today." For the whole demo: "The free AI credit of the demo is used up for now." All three say when to try again |

## Safety

- The demo admin's queries can reach only the sample world and the visit. Real people are in another workspace that no demo session can name.
- A real person who follows a sample person or applies to a sample job does not show up in the demo, not even in a count.
- Nothing from a demo reaches the live leaderboard, live jobs or real employers.
- Uploaded files are allowed (PDF, 2 MB, 2 per visit), are seen only inside the visit and are deleted at night.
- Sample people have `example.com` addresses and phone numbers that start with 000. Each sample person and job has a "Sample" label.
- Limits: 30 new visits a day per IP address, because many people can share one address, and 300 open visits together.
- At a limit nothing looks broken. The visitor stays signed out, can read everything, and sees: "The demo is full right now. You can look around, or create an account."

## Nightly reset

A cron entry calls `/api/cron/nightly` once a day with `CRON_SECRET`. On the free plan it runs at some minute inside the chosen hour, and Vercel says that a run can be missed or doubled ([docs](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs)). So:

- the first call of the day writes a row in `task_runs`, and a second call finds it and does nothing
- it removes visits that were quiet for two hours, and all visits older than a day
- it moves the dates of the sample world forward, so "this week" is not empty. It runs at 18:00 UTC, in the first hour of a new day in Dhaka. In the minutes between midnight and this run, a new week or month has no sample points yet, and the board says that it has just started, with a button to a problem
- it never touches what real accounts did
- a test (`backend/tests/api/nightly-everything.test.ts`) lets real people and demo visitors use every feature, and then compares every row of every table: nothing of an old visit is left, real people and open visits are as before, and a second run on the same day changes nothing, also when both start at once or the first one stopped in the middle
- visits also expire by themselves after 24 hours, so a missed night is harmless

## Real accounts are never empty either

| New account | What is there on the first day |
|---|---|
| Learner | 0 XP and no invented history. Every page has a first step: an easy problem, a first lesson, sample people to follow, sample jobs to apply to with the sample CV |
| Employer | a private copy to practice with: one sample company, three jobs, eight applications to answer. Nothing in it waits for an admin |
| Admin | all sample and real rows, and a private copy with two companies and three jobs to approve and eight people to manage |

## Checklist

"Page" is where a demo visitor can use it. `e2e/tests/tour.spec.ts` walks through each role and through the whole story, on a phone and on a desktop, and only clicks what a visitor sees.

| Feature | Role | Page | Phase | Works |
|---|---|---|---|---|
| Enter the demo from hero, header, sign-in, sign-up | - | `/`, `/sign-in`, `/sign-up` | 3 | yes |
| Demo bar: switch role, leave, create an account | all | everywhere | 3 | yes |
| Things to try list, with the story through all roles | all | `/practice`, `/employer`, `/admin` | 10 | yes |
| Sign-up, email code, forgot and reset password (shown, explained) | - | `/sign-up`, `/sign-in`, `/forgot` | 3 | yes |
| Change password, two-step, other devices, delete account (shown, explained) | all | `/settings` | 3 | yes |
| Edit profile | all | `/settings` | 3 | yes |
| Run code in JavaScript, Python, Java, C, C++ with input | all | `/compiler` | 4 | yes |
| Next step to three fitting problems and to the practice page | all | `/compiler` | 5b | yes |
| Search, filters, four tabs, bookmarks | learner | `/practice` | 5a | yes |
| Run and submit, all results, hints, related problems | learner | `/practice/problem/:slug` | 5a | yes |
| SQL, backend and frontend problems | learner | `/practice/problem/:slug` | 5a, all 30 in 5b | yes |
| "Go to the editor" on small screens | learner | `/practice/problem/:slug` | 5b | yes |
| Saved drafts, past submissions | learner | `/practice/problem/:slug` | 5a | yes |
| Weekly challenge with bonus | learner | `/practice` | 5a | yes |
| XP, level, streak, badges | learner | `/people/:username`, `/practice` | 6 | yes |
| Leaderboard: all time, monthly, friends, weekly improvers | learner, others can look | `/leaderboard` | 6 | yes |
| Follow people, public profile | learner | `/people/:username` | 6 | yes |
| Paths, courses, enroll, continue, save | all, others can look | `/learn` | 7a, all six courses in 7b | yes |
| Lessons and quizzes | all, points for learners | `/learn/course/:slug/:lesson` | 7a | yes |
| Tutorials: read, copy, save | all, saving needs the demo or an account | `/learn/tutorial/:slug` | 7b | yes |
| Visualizer: six algorithms, own input, speed, single steps | all | `/visualizer` | 7a | yes |
| Job search, filters, CSV export | all | `/jobs` | 8 | yes |
| Apply with the sample CV or an own PDF, follow the automatic answers of a sample job | learner | `/jobs/:id`, `/applications` | 8 | yes |
| Company, post and edit a job | employer | `/employer` | 8 | yes |
| Read applications, open a CV, change the status | employer | `/employer/jobs/:id` | 8 | yes |
| Approve companies and jobs | admin | `/admin/approvals` | 8 | yes |
| Assistant: chat, explain, review, convert, problem hints | all | `/assistant`, problem page, "explain this error" on `/compiler` | 9 | yes |
| Change and hide problems, courses, tutorials | admin | `/admin/content` | 9 | yes |
| Find people, filter by role | admin | `/admin/users` | 3 | yes |
| Change a role, suspend somebody | admin | `/admin/users` | 9 | yes |
| Read the audit log | admin | `/admin/audit` | 9 | yes |
| See the numbers of the site | admin | `/admin` | 9 | yes |
| About, contact, privacy, terms, 404 | all | footer | 10 | yes |
| Home page with a bug to fix, and the demo with each role | - | `/` | 10 | yes |
