# Content plan

All texts are written for CompileX. Nothing is copied from another site. Titles may still change a little while writing.

## Problems (30)

All five languages for Algorithms and Data Structures, SQL for Database, JavaScript for Frontend and Backend. Names marked * were already on the old practice page.

| Category | Easy | Medium | Hard |
|---|---|---|---|
| Algorithms (8) | Two Sum*, Balanced Brackets, Longest Common Start | Three Sum*, Meeting Rooms, Coin Change | Shortest Path in a Grid, Text Edit Distance |
| Data Structures (7) | Linked List*, Queue from Two Stacks | Binary Search Tree*, Recent Items Cache, Top K Numbers | Range Sum with Updates, Word Search Tree |
| Frontend (5) | Format a Relative Time, Class Name Builder | Responsive Dashboard* (choose the columns for a width), Undo and Redo State | Virtual List Window |
| Backend (5) | Parse a Query String, Health Endpoint | Paginate a List, Validate a Sign-up Request | RESTful API* (routes, token check and rate limit in one handler) |
| Database (5) | Employees by Department, Customers without Orders | Monthly Sales, Second Highest Salary per Team | SQL Optimization* (one query instead of many) |

"Three Sum" and "Two Sum" are common exercise names. The story, examples and tests are our own.

All 30 are ready, the easy ones first. Each one is a file in `backend/content/problems`, and its proofs are in `backend/tests/judge/problems`.

## Courses (6) and lessons (30)

Each course has 5 short lessons with a quiz of 3 questions.

| Course | Level | In path |
|---|---|---|
| Introduction to Python | Beginner | Back-End, Full-Stack |
| UI/UX Design Principles | Beginner | Front-End |
| TypeScript Fundamentals | Intermediate | Front-End, Back-End, Full-Stack |
| Data Structures & Algorithms | Advanced | Back-End, Full-Stack |
| Advanced React Patterns | Advanced | Front-End, Full-Stack |
| Machine Learning Basics | Intermediate | none, stands alone |

All six are ready.

Each lesson is a file in `backend/content/courses`. Tests check for every lesson:

- Every example is a whole program, and the test compares what it does with the lesson:

| Kind | Test |
|---|---|
| Python, also for data structures and machine learning | runs in the machine of the judge. The output must be exactly the one in the lesson |
| TypeScript | goes through the compiler, and then through Node.js |
| React | goes through the compiler, and then a test clicks and types what the lesson says. After each step, the page and the console must show exactly the texts of the lesson |
| HTML and CSS in the design lessons | are parts of small pages that the reader sees. A real browser must understand every line. The checker axe finds nothing in the good pages, and in a bad one exactly the problem that the lesson names, where axe can see it |

- Examples that show a mistake must bring exactly the message in the lesson.
- Every question has three options, exactly one of them is right, and each one says why. When a question asks what a program prints or shows, the test runs it: the right option must be the output, and no other option may be.
- Questions without code were checked by hand.
- The links to problems and to the visualizer lead to something that exists.
- The right options stand at different places, so always choosing the first one never passes a quiz.

## Tutorials (6)

The six titles of the old site stayed. Each one is a file in `backend/content/tutorials`, names its versions, and leads from an empty folder to something that works. A test follows it like a reader: it writes the files, runs the commands in their order, and compares what they print.

| Tutorial | At the end | Test |
|---|---|---|
| Building a REST API with Node.js and Express | an API for a reading list, with Postgres | the server runs with a real Postgres, and every request must bring the answer in the text |
| CSS Grid Layout Mastery | the page of a festival | a browser measures the page after each step, on five widths |
| Understanding JavaScript Closures | three tools with tests | all programs run, and the tests must notice a mistake on purpose |
| Git Workflow for Teams | a project with the work of two people | real repositories, with a conflict, a rejected push and a revert |
| Deploying React Apps with GitHub Actions | an app that publishes itself | the app is built and opened in a browser, in a folder like on GitHub Pages. The commands of the workflow run on a fresh copy, and stop at the version with a mistake |
| Building Accessible Web Forms | a form that explains mistakes | a browser fills it in with the keyboard alone, and axe checks every state |

The tests take the packages from this repo, so they need no network, and they fail when a tutorial names another version than the one that is installed here. This command does everything for real, with `npm install` and a database in Docker. It needs port 3000, 5173 and 5433:

```bash
FOLLOW_FOR_REAL=1 npm run test --workspace backend -- tests/content/tutorials.test.ts
```

Checked by hand, because no test can do it: the steps on the website of GitHub, a real run of the workflow (its file went through the parser of GitHub), and what a screen reader says.

## Visualizer (6)

Bubble, merge and quick sort, binary search, BFS and DFS, on `/visualizer`. Each algorithm is a small function that gives back a list of pictures, one for each step, with one sentence about it. The page only goes through this list, so playing, pausing and going back work the same for all six. Tests check for many inputs that every picture is true: no number gets lost, what is called finished never moves again, and the end is right.

Own input: 2 to 12 whole numbers from 1 to 99, or up to 10 points with 20 connections, like "A-B, B-C". Anything else gets a message that says what to change, and the picture stays as it was.

## Changes by an admin

The files are the original, and an admin can change the texts on the site under `/admin/content`. A change lies on top of the file and is there for everyone at once.

- Only texts can change. Code, examples, tests, what a program prints and which answer is right stay in the files, because the tests of this repo prove them.
- Problems and tutorials can be hidden. Courses and lessons cannot, because progress and points need complete courses. The challenge of the week cannot be hidden during its week.
- When a file gets a new text, an older change of this text no longer counts. The admin sees both texts and decides.
- New problems, lessons and tutorials come as files, because they need a solution and tests that run them.

## Badges

First Solve, 7 Day Streak, 30 Day Streak, Five Languages, All Categories, Weekly Winner (solved a weekly challenge), Course Finisher, 1,000 XP.

A badge stays, also when the streak behind it is over. Course Finisher comes with the last missing quiz of a course, whatever the order is.

## Sample world

40 people, 8 companies, 24 jobs, the solved problems of 32 learners and 60 applications, spread over the last 90 days. All marked with a small "Sample" label. Everyone sees it.

Each phase adds the sample data of its own features. A feature is not finished while its page is empty.

| Phase | Sample data |
|---|---|
| 3 Accounts | the 40 people with profiles, the three demo users |
| 4 Judge | an example program for each language on the compiler page |
| 5 Practice | problems, what the sample people have solved, their points, the challenge of the week, and a small history for the learner of each demo visit |
| 6 Ranking | XP from very low to high, streaks, badges, follows |
| 7 Learn | courses, tutorials, started courses and passed lessons of 18 sample people, and two passed lessons, a saved course and a saved tutorial for the learner of each demo visit |
| 8 Jobs | 8 companies with 24 jobs, 60 applications, the sample CV, a private copy for each employer and admin, and two applications for the learner of each demo visit |
| 9 AI and admin | example questions and two example chats for the assistant, written by hand and marked as examples, eight people to manage for each demo visit and each real admin, and an audit log that follows from the sample companies, jobs and applications |
