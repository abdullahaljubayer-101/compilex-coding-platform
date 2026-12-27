# Database

All tables live in the Postgres schema `compilex`. Nothing touches `public`, `auth` or any other schema. The app connects as the role `compilex_app`.

## Rules for every table

- `id` is a UUID made in our code. Times are `timestamptz` in UTC. "Today" for streaks is the date in `Asia/Dhaka`.
- Tables that people write to have a `workspace_id`. It keeps real data and demo data apart:

| `workspace_id` | Meaning | Who sees it |
|---|---|---|
| `live` | real people and what they do | real accounts |
| `sample` | the made-up world, read only | signed-out visitors and demo visitors |
| a demo visit id | one visitor's private copy | only that visitor |

Problems, lessons and tutorials are `shared`: everyone reads the same ones. If a demo admin edits one, the edit is saved as a private copy (`origin_id` points to the original) that only this visit sees.

Every repository method takes the workspace from the session, never from the request. A contract test checks each method for leaks between workspaces.

## People and sign-in

| Table | Main columns | Notes |
|---|---|---|
| `users` | id, workspace_id, auth_subject, email, role, status, is_sample, created_at, last_seen_at | `auth_subject` is the login's id at the auth provider, empty for demo and sample people. Unique (auth_subject) |
| `profiles` | user_id, username, display_name, bio, links, preferred_language, is_public | username unique inside a workspace |
| `sessions` | token_hash, user_id, workspace_id, state, created_at, last_used_at, expires_at, device_label | `state` is `pending_second_step` or `active` |
| `email_challenges` | id, purpose, email_hash, email_encrypted, code_hash, proof_encrypted, tries, expires_at, used_at | sign-up, sign-in code and password reset |
| `two_factor` | user_id, secret_encrypted, enabled_at, last_used_step | the last step stops a code from being used twice |
| `recovery_codes` | user_id, code_hash, used_at | |
| `audit_log` | id, workspace_id, actor_id, action, target_type, target_id, created_at | approvals, role changes, CV views |

## Practice

| Table | Main columns | Notes |
|---|---|---|
| `problems` | id, workspace_id, origin_id, slug, title, category, difficulty, statement_md, constraints_md, xp, time_limit_ms, memory_limit_mb, checker, version, status, minutes_estimate | unique (workspace_id, slug) |
| `problem_starters` | problem_id, language, code | also says which languages are offered |
| `problem_tests` | id, problem_id, position, is_hidden, input, expected, explanation | hidden rows have their own repository method that only the judge uses |
| `problem_hints` | problem_id, position, text | |
| `problem_tags` | problem_id, tag | related problems share a category and tags |
| `submissions` | id, workspace_id, user_id, problem_id, problem_version, language, code, code_hash, status, verdict, passed, total, first_failed, time_ms, memory_kb, message, reused_from, created_at, finished_at | |
| `drafts` | user_id, problem_id, language, code, updated_at | key (user_id, problem_id, language) |
| `bookmarks` | user_id, target_type, target_id, created_at | problems, courses and tutorials |
| `weekly_challenges` | week_start, problem_id, bonus_xp, ends_at | written once per week, so adding problems later does not change the past |

## Ranking

| Table | Main columns | Notes |
|---|---|---|
| `xp_events` | id, user_id, workspace_id, reason, ref_id, amount, created_at | unique (user_id, reason, ref_id): this alone makes XP count once, even when two submissions arrive together |
| `activity_days` | user_id, day | key (user_id, day), Dhaka date |
| `user_badges` | user_id, badge, earned_at | badge rules live in code |
| `follows` | follower_id, followed_id, created_at | |

Totals, ranks, levels, streaks and "weekly improvers" are always calculated from `xp_events` and `activity_days`. No total is stored, so none can be wrong.

- XP: Easy 50, Medium 100, Hard 150, weekly challenge bonus 50, lesson quiz passed 10.
- Level n starts at `50 * n * (n - 1)` XP: level 2 at 100, level 3 at 300, level 5 at 1,000.
- The week runs Monday 00:00 to Sunday 23:59 in Dhaka.
- Recommended: unsolved problems from the category where you solved the fewest, easiest first. The page says so.

## Learning

| Table | Main columns |
|---|---|
| `paths`, `path_courses` | slug, title, level, description; course order |
| `courses` | id, workspace_id, origin_id, slug, title, level, tags, description, status |
| `lessons` | id, workspace_id, origin_id, course_id, position, slug, title, body_md, minutes, status |
| `quiz_questions` | id, lesson_id, position, prompt, options, correct_index, explanation |
| `tutorials` | id, workspace_id, origin_id, slug, title, summary, body_md, minutes, tags, status |
| `enrollments` | user_id, target_type (path or course), target_id, created_at |
| `lesson_progress` | user_id, lesson_id, completed_at, best_score |

`minutes` is calculated from the word count when a lesson is saved. Correct answers are sent only after an attempt.

## Jobs

| Table | Main columns | Notes |
|---|---|---|
| `companies` | id, workspace_id, owner_id, name, website, about, status, decided_by, decision_note | `pending`, `approved`, `rejected` |
| `jobs` | id, workspace_id, company_id, title, location, is_remote, type, level, salary_text, description_md, status, published_at, closes_at, decision_note | `draft`, `pending`, `published`, `rejected`, `closed`. Editing the text of a published job sends it back to `pending` |
| `job_skills` | job_id, skill | |
| `files` | id, workspace_id, owner_id, storage_key, original_name, size, sha256, created_at | CVs. The key is random and holds no name |
| `applications` | id, workspace_id, job_id, applicant_id, cv_file_id, cover_note, status, created_at | unique (job_id, applicant_id) |
| `application_events` | id, application_id, status, actor_id, created_at | the history the applicant follows |

## Assistant, limits and demo

| Table | Main columns | Notes |
|---|---|---|
| `ai_consents` | user_id, notice_version, accepted_at | |
| `ai_chats`, `ai_messages` | chat: id, workspace_id, user_id, problem_id, title; message: chat_id, role, text, provider, created_at | the owner can delete them |
| `ai_provider_state` | provider, blocked_until, reason | shared by all API instances |
| `rate_limits` | bucket, window_start, hits, expires_at | key (bucket, window_start), raised in one statement |
| `usage_counters` | kind, scope, scope_key, period, used, cpu_ms | code runs and AI messages, per day and per month |
| `demo_visits` | id, visitor_hash, ip_hash, created_at, last_seen_at, content_version | |
| `task_runs` | task, run_key, started_at, finished_at, result | unique (task, run_key): a second nightly reset does nothing |

IP addresses are stored only as a keyed hash that changes every day.

## Deleting an account

One transaction deletes the profile, sessions, drafts, submissions, XP, follows, chats, applications and CV records, and closes the person's jobs. The CV files are removed from storage next. If that step fails, the nightly task tries again. The login itself stays, because other apps may use it.
