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

The first two are Introduction to Python and TypeScript Fundamentals, so every path has at least one course from the start. The other four and the tutorials come after them (part 7b). Until then, the site says that they are not ready.

Each lesson is a file in `backend/content/courses`. Tests check for every lesson:

- Every example is a whole program. Python runs in the machine of the judge, and TypeScript goes through the compiler and then through Node.js. The output must be exactly the one in the lesson. Examples that show a mistake must bring exactly the message in the lesson.
- Every question has three options, exactly one of them is right, and each one says why. When a question asks what a program prints, the test runs it: the right option must be the output, and no other option may be.
- Questions without code were checked by hand.
- The right options stand at different places, so always choosing the first one never passes a quiz.

## Tutorials (6)

The six titles on the site today stay: REST API with Node.js and Express, CSS Grid, JavaScript closures, Git workflow for teams, deploying React with GitHub Actions, accessible web forms. The first one is written with Postgres instead of MongoDB, to match this project.

## Visualizer (6)

Bubble, merge and quick sort, binary search, BFS and DFS, on `/visualizer`. Each algorithm is a small function that gives back a list of pictures, one for each step, with one sentence about it. The page only goes through this list, so playing, pausing and going back work the same for all six. Tests check for many inputs that every picture is true: no number gets lost, what is called finished never moves again, and the end is right.

Own input: 2 to 12 whole numbers from 1 to 99, or up to 10 points with 20 connections, like "A-B, B-C". Anything else gets a message that says what to change, and the picture stays as it was.

## Badges

First Solve, 7 Day Streak, 30 Day Streak, Five Languages, All Categories, Weekly Winner (solved a weekly challenge), Course Finisher, 1,000 XP.

A badge stays, also when the streak behind it is over. Course Finisher comes with the last missing quiz of a course, whatever the order is. A course that is not written yet cannot be finished.

## Sample world

40 people, 8 companies, 24 jobs, the solved problems of 32 learners and 60 applications, spread over the last 90 days. All marked with a small "Sample" label. Everyone sees it.

Each phase adds the sample data of its own features. A feature is not finished while its page is empty.

| Phase | Sample data |
|---|---|
| 3 Accounts | the 40 people with profiles, the three demo users |
| 4 Judge | an example program for each language on the compiler page |
| 5 Practice | problems, what the sample people have solved, their points, the challenge of the week, and a small history for the learner of each demo visit |
| 6 Ranking | XP from very low to high, streaks, badges, follows |
| 7 Learn | courses, tutorials, started courses and passed lessons of about 20 sample people, and two passed lessons for the learner of each demo visit |
| 8 Jobs | companies, jobs, applications, the sample CV, starter copies |
| 9 AI and admin | audit entries, things to approve, example questions for the assistant |
