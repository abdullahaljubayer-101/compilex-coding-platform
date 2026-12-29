# API routes and permissions

The site shows the same list with every field at `/api/docs`. A test compares this file and that page with the routes that really run.

Base path `/api`. JSON in and out, checked with Zod on both sides. Long lists come in pages with `?page=`. `GET` never changes anything of a person. The first look at the problems in a new week writes down the challenge of that week, which is the same for everyone.

What a caller can see depends on the scope of the session (`DATABASE.md`): signed-out visitors see the sample world, demo visitors see the sample world and their own copy, real accounts see the sample world and other real accounts.

Who may call: **P** public, **S** signed in, **L** learner, **E** employer, **A** admin, **C** cron secret. "own" means the row must belong to the caller.

## System

| Route | Who | What |
|---|---|---|
| `GET /health` | P | a small real database query |
| `GET /docs`, `GET /openapi.json` | P | this list with what goes in and what comes back, as a page and for tools. Made from the routes that run |
| `GET /docs/style.css` | P | the style of that page |
| `GET /cron/nightly` | C | fresh sample dates, demo reset, clean-up of old sessions and files |

## Sign-in and account

| Route | Who | What |
|---|---|---|
| `POST /auth/sign-up` | P | email, name, role (learner or employer only). Always the same answer |
| `POST /auth/sign-up/confirm` | P | code, and a password for a new login |
| `POST /auth/sign-in` | P | email and password |
| `POST /auth/code`, `POST /auth/code/confirm` | P | sign in with an emailed code |
| `POST /auth/forgot`, `POST /auth/reset` | P | reset the password with a code |
| `POST /auth/second-step` | pending session | authenticator or recovery code |
| `POST /auth/sign-out`, `POST /auth/sign-out-others` | S | |
| `GET /me` | P | who is signed in, or nobody |
| `PATCH /me/profile` | S own | |
| `POST /me/welcome` | S own | name and role, after the first sign-in with a login that another app has made |
| `POST /me/delete` | S own | asks for the password, and for a code when two-step is on. Not `DELETE`, because its body can get lost on the way |
| `GET /me/sessions` | S own | |
| `POST /me/password` | S own | asks for the current password |
| `GET /me/two-factor`, `POST /me/two-factor/start`, `/me/two-factor/confirm`, `/me/two-factor/disable` | S own | start asks for the password, disable for the password and a code |

## Demo

| Route | Who | What |
|---|---|---|
| `POST /demo/enter` | P | role; makes or reuses the visitor's private copy. At a limit: `demo_limit_reached`, and the visitor stays signed out |
| `POST /demo/switch` | demo | change role in one click |
| `POST /demo/leave` | demo | |
| `GET /demo/emails` | demo | the emails that the demo would send, with a made-up code |

## Practice and judge

| Route | Who | What |
|---|---|---|
| `GET /problems` | P | all problems with the marks of the reader, the recommended ones, the challenge of the week, solved problems and points |
| `GET /problems/:slug` | P | everything for the page. Of the hidden tests only their number |
| `POST /problems/:slug/run` | L, A | the visible examples. Events. Nothing is stored |
| `POST /problems/:slug/submissions` | L, A | all tests. Events. The answer is stored, and the result says which points, level and badges it brought, and whether the day still needs new code to count for the streak. A saved result needs no machine |
| `GET /problems/:slug/submissions` | S own | the last 20, without the code |
| `GET /submissions/:id` | S own | with the code and the result. `not_found` for the answer of somebody else, also for admins |
| `GET /problems/:slug/drafts` | S own | the newest first |
| `PUT`, `DELETE /problems/:slug/drafts/:language` | S own | at most 16 KB, and 60 changes a minute together with bookmarks. All drafts of a person together have at most 400 KB, in the demo 60 KB |
| `PUT`, `DELETE /bookmarks/problem/:slug` | S own | doing it twice changes nothing |
| `POST /compiler/run` | S | any program with its input. Events, see below |
| `GET /compiler/runs-left` | S own | how many runs are left today |

### Events

A job can wait for a free machine, so its answer comes step by step: `application/x-ndjson`, one JSON object on each line.

| Event | Meaning |
|---|---|
| `waiting` | all machines are taken. Repeated every second, for 15 seconds at most |
| `running` | a machine is there |
| `done` | the result, `isSaved` and `runsLeftToday` |
| `failed` | the same `error` as in a normal error answer. It is always the last line |

What is refused before the first event is a normal error answer: wrong input, not signed in, a limit reached (`too_many_requests`, with the time to wait), or the free time of everyone used up (`judge_used_up`). `judge_busy` means that no machine got free, and `judge_unavailable` that code cannot run at the moment. None of them ever holds a result.

If the visitor leaves while waiting, the job never starts and counts for nothing.

## Ranking and people

| Route | Who | What |
|---|---|---|
| `GET /leaderboard?board=&page=` | P | the board is `all`, `month` or `improvers`. 20 people on a page, and always the own place. `month` counts the points since the first day of the month, `improvers` those since Monday, with the places won on the board of all time |
| `GET /leaderboard/friends?page=` | L, A | the people you follow and you, with all points, also those without any |
| `GET /people/:username` | P | public profile. For learners also points, place, streak, badges, the last solved problems, started courses, and how many people follow them |
| `PUT`, `DELETE /people/:username/follow` | L, A | only learners can be followed, and nobody can follow themselves. Doing it twice changes nothing |

## Learning

| Route | Who | What |
|---|---|---|
| `GET /learning` | P | all paths, courses and tutorials, with the own progress and the lesson to go on with |
| `GET /courses/:slug` | P | the lessons of a course, and who was active in it last. People who hide their profile are not shown and not counted |
| `GET /courses/:slug/lessons/:lesson` | P | the whole lesson with its questions, but without anything about which option is right, and with links to fitting problems and algorithms |
| `POST /courses/:slug/lessons/:lesson/quiz` | S own | checks the answers. For each question it tells only whether the chosen option is right, and why. With three right answers the lesson is passed. The first time, learners get their points, the day for the streak and badges |
| `PUT`, `DELETE /enrollments/path/:slug`, `/enrollments/course/:slug` | S own | doing it twice changes nothing. Passed lessons stay after leaving |
| `GET /tutorials/:slug` | P | the whole tutorial, with the versions it was written for and links to fitting problems |
| `PUT`, `DELETE /bookmarks/course/:slug`, `/bookmarks/tutorial/:slug` | S own | puts it on the list "Saved" or takes it off. Doing it twice changes nothing |

## Jobs

| Route | Who | What |
|---|---|---|
| `GET /jobs` | P | open jobs, 10 on a page. `?search=&type=&level=&place=&page=` |
| `GET /jobs/export.csv` | P | all jobs that fit the same filters, at most 1,000. No cell can start a formula. 20 files in 10 minutes for each IP address |
| `GET /jobs/:id` | P | an open job with its company. `not_found` for all others |
| `GET /me/jobs` | E own | the own companies with their jobs and the number of applications. The company to practice with comes last |
| `POST /me/companies`, `PATCH /me/companies/:id` | E own | one company for each account. It waits for an admin, also after a change, and its jobs are not on the board meanwhile |
| `POST /me/jobs`, `PATCH /me/jobs/:id` | E own | at most 50 jobs, in the demo 10. A draft waits for nobody. Everything else waits for an admin, only another last day (180 days ahead at most) does not |
| `GET /me/jobs/:id?page=` | E own | the job with its applications, 10 on a page: name, note and CV, never an email address. After an admin has said no to the job or its company, `hiddenBecause` says which, and there are no applications until the next yes |
| `POST /me/jobs/:id/close` | E own | |
| `PATCH /applications/:id/status` | E own job | `in_review`, `interview`, `offer` or `rejected`. Not after the applicant has taken it back, and not after a no to the job or its company |
| `GET /me/cvs` | L own | the own files and the ready sample CV, with the number of applications that use each |
| `POST /me/cvs` | L own | the file itself as `application/pdf`, with its name in `X-File-Name`. At most 2 MB, and its content must be a PDF. 5 files for each person, 2 in the demo |
| `DELETE /me/cvs/:id` | L own | the employers who have it cannot open it any more either |
| `POST /me/cvs/:id/link` | L own | a link that works for 60 seconds |
| `POST /applications/:id/cv-link` | applicant, that job's employer | the same for the CV of an application. For the employer not after a no to the job or its company |
| `POST /admin/applications/:id/cv-link` | A | the same, and written into the audit log |
| `GET /cv/:token` | S same person | sends the file as a download. Checks the time, the person, and whether this person may still see it |
| `POST /jobs/:id/applications` | L | once for each job, 20 a day. Applications to sample jobs are answered by the time: in review after 2 minutes, interview after a day, a decision after 3 days |
| `GET /me/applications` | L own | with every step so far, and when the next automatic answer comes |
| `POST /applications/:id/withdraw` | L own | the employer sees neither the note nor the CV after that. Not after a no |

## Assistant

| Route | Who | What |
|---|---|---|
| `GET /assistant/status` | S | whether it works right now, why not and when it works again, whether the notice was read, and how many questions are left today |
| `POST /assistant/consent` | S | the person has read the notice of this version and is 18 or older. Without it, `agreement_needed` |
| `POST /assistant/messages` | S | `task` is `chat`, `explain` (an error), `review`, `convert` (to another language) or `hint` (for a problem). With `chatId`, it goes on in that chat. The answer holds both messages, as simple Markdown that must never be used as HTML |
| `GET /assistant/chats`, `GET`, `DELETE /assistant/chats/:id` | S own | nobody else can read them, also no admin |

How one question goes:

1. The text is checked: 8,000 characters at most for all parts together. A chat about a problem gives hints only, whatever somebody asks for in it.
2. It is counted for the person (or the demo visit), for the IP address and for everyone, in one transaction. `policies/ai-budgets.ts` has the numbers. At most 6 questions a minute.
3. The companies are asked one after the other. One that rests, or that is not allowed in the country of the visitor, is skipped. `ai_provider_state` remembers who rests.
4. When none of them answers, nothing is kept and the question does not count for the person. The error is `assistant_used_up`, or `assistant_unavailable` when the reason is something else. `Retry-After` says when it makes sense to try again.

A company gets our instructions, the text of the exercise, at most the last 6 messages and the question. `toAiQuestion` in `services/assistant/questions.ts` is the only place that puts this together. It gets the name of the person only to take it out of the text.

## Admin

All need **A**, and real admins need two-step sign-in on.

| Route | What |
|---|---|
| `GET /admin/users` | everyone in the scope, with email addresses, `?search=&role=&status=&page=`. `fixedBecause` says why somebody cannot be changed |
| `PATCH /admin/users/:id` | `role` or `status`, one at a time. Works at once, also in open sessions, and a suspension ends all of them. Nobody changes the own account, so one admin is always left. Not for the sample world and not for the three accounts of a demo visit. Every change is in the audit log |
| `GET /admin/content` | all problems, courses, lessons and tutorials, with what is changed or hidden |
| `GET /admin/content/:type/:slug` | the texts that can be changed. A lesson has its course in the name: `introduction-to-python.lists` |
| `PUT /admin/content/:type/:slug` | all texts of it, for everyone at once, or for a demo admin only in the own visit. With an older `seen`, nothing happens |
| `POST /admin/content/:type/:slug/visibility`, `/admin/content/:type/:slug/reset` | hides or shows a problem or a tutorial, and brings the original back. The challenge of this week cannot be hidden. Every change of the content is in the audit log |
| `GET /admin/numbers` | people, answers for each day, lessons, jobs. For a real admin real and made-up ones apart, and what is used of the free limits: code runs, questions to the assistant, demo visits, and which AI model rests. For a demo admin `real` and `limits` are null, and `sample` counts the sample world and the own visit |
| `GET /admin/audit` | `?world=real&topic=all&page=`, 20 on a page. What admins have changed, and which CVs they have opened, with the names as they are now. `sample` has the sample world and the own practice. A demo admin always gets the sample world and the own visit. No route changes or deletes an entry |
| `GET /admin/companies`, `GET /admin/jobs` | `?status=pending&page=`, 10 on a page, whoever waits longest comes first. Drafts are not shown |
| `GET /admin/jobs/:id?page=` | the whole job with its applications, 10 on a page |
| `POST /admin/companies/:id/decision`, `POST /admin/jobs/:id/decision` | yes, or no with a reason. Only for the text that was read: with an older `seen`, nothing happens. A job needs an approved company. Every decision is in the audit log. Nobody decides about the sample world |


## Permission table

Yes = allowed. Own = only their own rows. Copy = works fully, but only inside the visitor's private copy.

| Action | Signed out | Learner | Employer | Admin | Demo learner | Demo employer | Demo admin |
|---|---|---|---|---|---|---|---|
| Read problems, lessons, tutorials | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Read sample people, sample jobs, sample companies | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Read real people on the leaderboard, real published jobs | No | Yes | Yes | Yes | No | No | No |
| Use the visualizer | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Use the compiler page | No | Yes | Yes | Yes | Copy | Copy | Copy |
| Run and submit problems, earn XP | No | Yes | No | Yes, no XP | Copy | No | Copy, no XP |
| Read submissions and drafts | No | Own | Own | Own | Own | Own | Own |
| Save and start courses, take quizzes | No | Own | Own, no XP | Own, no XP | Copy | Copy, no XP | Copy, no XP |
| Follow people, sample people too | No | Yes | No | Yes | Copy | No | Copy |
| Use the assistant | No | Yes | Yes | Yes | Copy | Copy | Copy |
| Upload a CV or pick the sample CV, apply for real and sample jobs | No | Yes | No | No | Copy, sample jobs and the jobs of the visit | No | No |
| Create a company, post and edit jobs | No | No | Own, and the starter copy | No | No | Copy | No |
| See applications, change their status | No | Own, read only | Own jobs and starter jobs | Read | Own, read only | Copy | Copy, read |
| Open a CV | No | Own | Own jobs | Yes, logged | Own | Copy | Copy |
| Approve companies and jobs | No | No | No | Yes, and the starter copy | No | No | Copy |
| Change the texts of problems, courses, lessons and tutorials, hide problems and tutorials | No | No | No | Yes | No | No | Copy |
| See users | No | No | No | Real and sample | No | No | Sample only |
| Suspend, change role | No | No | No | Real, not themselves, and the eight people of the own copy | No | No | The eight people of the copy |
| See platform numbers and the audit log | No | No | No | Yes, real and sample numbers apart | No | No | Sample and copy only |
| Change password, email codes, two-step | No | Own | Own | Own | No, explained | No, explained | No, explained |
| Delete the account | No | Own | Own | Own, but not the only admin | No, "Leave demo" instead | Same | Same |

Public names and XP are the only things that real people see of each other. Emails, phones, CVs and messages of real people are open only to themselves, to the employer they applied to (the CV and the note) and to a real admin.

`policies/permissions.ts` holds this table as code. A route cannot be written without naming one of its actions. A test calls every action as every kind of caller, demo roles and half-finished sign-ins included, and each feature tests other people's ids.
