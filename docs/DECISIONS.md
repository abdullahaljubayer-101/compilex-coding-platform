# My decisions

What I decided while building CompileX, and why. Only what is true today is here, sorted by topic. The other files in this folder explain how each part works.

## How the project is built

| Decision | Why |
|---|---|
| One repo with `frontend/` and `backend/`, hosted with Vercel Services | One domain, no CORS, and both parts are released together |
| Kysely as query builder | It is small and typed, it supports Postgres and MySQL, and it runs with PGlite in tests |
| The API uses the transaction pooler, and migrations use the session pooler | The lock of the migrations belongs to a session, and transaction mode does not keep it |
| One database connection for each API instance | Supabase recommends it for serverless, and all my apps share 15 connections |
| A remote database is refused without the certificate of its provider | Without it, the connection could be encrypted, but to the wrong server |
| Without `DATABASE_URL`, the API keeps everything in memory, but never on the live site | Anyone can start the project with two commands |
| Account and profile are one table, `users` | They are always read together |
| TypeScript 6.0, and not 7.1 | The lint tools support only versions below 6.1 today |
| Vercel Cron Jobs, and not Schedules | Cron Jobs do what I need. They are called legacy, but Schedules is still in beta, and changing later is little work |
| The contract tests run in memory, on PGlite and on a real Postgres with a role that owns only `compilex` | PGlite needs no server. The real one proves the role, several connections and the driver |
| On GitHub, the tests of the judge are a job of their own, and so are the browser tests for the phone and for the desktop | Some tests measure time, and others must not slow them down. All jobs are free for a public repository |
| CI compares every page with the version before the push and prints what has changed | A page must not change by accident. It only informs and never fails |

## Accounts and sign-in

| Decision | Why |
|---|---|
| My own session cookie and `sessions` table. Supabase Auth only proves who somebody is | My other apps share the same logins. "Sign out others" of Supabase would sign people out there too |
| My own two-step sign-in, stored encrypted in `compilex` | Turning on the one of Supabase ends all other sessions of the shared login |
| My own 6-digit codes. A login is made only after the email address is proven, and the password is chosen after that | Nobody can prepare an account for the address of somebody else. A test with the real login server showed that a password from a stranger could start to work otherwise. It also keeps unconfirmed addresses out of the shared list |
| The email with the sign-up code says "Welcome to CompileX" without the name | Otherwise anybody could write a sentence as the name, and the site would send it to a stranger |
| At most 20 open sessions for each person. The one that was not used for the longest time ends first. Sessions that wait for the second step count apart, at most 5 | Without an end, a program could sign in again and again until the free database is full. Whoever knows only the password cannot push the real person out this way |
| Real admins must turn on two-step sign-in before the admin pages open | Admins can see CVs and personal data. Asking alone would be too weak |

## The sample world, the demo and privacy

| Decision | Why |
|---|---|
| Everybody sees the sample world. Real accounts see it together with other real accounts | This is a demo project without business users, and it has to look full for everyone |
| Signed-out visitors see the sample world only | Whoever leaves the demo is signed out, so real names there would weaken the privacy of the demo |
| Demo visitors never see a trace of real people, not even in a count | What real people do with sample rows belongs to the real world, and every count is taken inside of what the reader may see |
| Each session has a scope: the workspaces that it may read, and the one that it writes to | One rule in one place gives real accounts more, and still keeps real people out of every demo |
| Each demo visitor gets a private copy, made by the backend without a login | Visitors cannot disturb each other, and nothing that they write is public. There is no password that could leak |
| 30 new demo visits a day for each IP address. At a limit, the visitor stays signed out and can look around | Many people can share one address |
| The learner of a new demo visit starts with three solved problems, one wrong try, a draft, two passed lessons, 170 XP, and two problems, a course and a tutorial on the saved lists. All of it is marked with "Sample" | No page of the demo is empty. A new real account starts empty, with a first step, because nothing is invented about a real person |
| The employer of a new demo visit has an approved company already. The learner has applied for two sample jobs, one in progress and one that is over | The story can start at once with posting a job |
| Real employers and admins get made-up things to practice with, which only they can see: a company with 3 jobs and 8 applications, or 2 companies, 3 jobs and 8 people to manage | The first day is not empty, and everything can be tried without bothering anybody |
| Some sample people have only 10, 20 or 40 XP, from lesson quizzes. 18 of the 32 sample learners take courses | One easy problem brings 50 XP and is enough to pass somebody on the first day. Every course page looks alive |
| Hidden and suspended people are on no board, take no place and count nowhere. A hidden person still sees the own place | "Private" has to be true everywhere, also in a number |
| In the demo, a company has at most 10 jobs, all drafts together 60 KB, and all changed texts together 60,000 characters on at most 20 pages | There can be 300 demo visits at the same time, and together they must not fill the free database |

## The judge

| Decision | Why |
|---|---|
| Algorithm problems are full programs, and the starter code reads the input | The same rules in five languages, nothing is hidden, and it works like the compiler page |
| Each run gets one new machine. The expected answers never leave the backend | This stops the main ways to cheat |
| The hidden tests are made from a secret | The repository is public |
| The live machine starts from a snapshot with Java, GCC and G++ | No ready image has them. Snapshots are free up to 15 GB, and own images are priced per GB |
| On a computer, code runs in a closed Docker container | A mistake in a test program cannot harm the computer. The same Linux, the same script and the same attacks run on my computer, in CI and live |
| The languages come from the packages of Ubuntu, so JavaScript runs on Node.js 22 | One signed source for all five, the same everywhere. Node.js 24 would need a second source |
| The same answer to the same task is judged once. The result is kept for 30 days, apart for the demo and for real people. After "time limit" nothing is saved | It saves free time and uses up no run. A busy machine can be unlucky, so a time limit is measured again |
| Limits for runs and processor time, for each person or visit, each IP address and everyone, for a day and for 30 days. Together at most 3,120 runs in 30 days | The start of a machine alone takes 3.6 seconds, so I plan 5 seconds for each run. The site stops before the free part ends, one address cannot use it up alone, and 40 minutes a month stay free for snapshots and tests |
| A run that fails because of the machine does not count for the person, but for the address and the total | Otherwise somebody could break machines on purpose without a limit |
| No queue. A request waits up to 15 seconds for a free machine, and the page shows each step | A queue needs a second service that always runs. With at most 10 machines at once, a short wait is enough |
| A test may take 1 second in C and C++, 2 in JavaScript and SQL, and 4 in Python and Java. The hidden tests are so large that a slow answer in C or C++ needs at least 4 times its limit | C and C++ are so fast that with 2 seconds, slow answers needed only 1.7 to 2.9 times the limit. Larger tests alone would bring right answers in Python too close to theirs |

## Problems and the editor

| Decision | Why |
|---|---|
| Problems, courses, lessons and tutorials are files in the repo. The database keeps only what people do | Text, solution and tests stay together, are reviewed like code, and are proven by tests before they go live |
| An answer or a draft has at most 16 KB, and the compiler page takes 64 KB. The same code again updates one entry | Answers stay for ever in a free database of 500 MB, and the longest right answer has about 2 KB |
| All drafts of a person together have at most 400 KB | Hundreds of real drafts fit, but nobody can store files as drafts |
| Learners and admins solve problems. Employers can only read them, and a demo employer goes on as a learner with one click | Points and solved problems belong to people who practice, and an employer looks for them |
| CodeMirror 6 as editor | It is smaller than Monaco, works on phones and supports all languages that I need |
| Unsaved code stays in the browser tab, also while somebody signs in or enters the demo. It is removed when a real person signs out | Nobody loses code on the way, and the next person at the same computer finds nothing |
| The compiler page shows three problems that fit the visitor | After a first program, the next step is one click away |
| On a phone, the list shows less about each problem, and has a button back to the search at its end | With 30 problems, the page was 11 screens long, and now it is 8 |

## Points and the leaderboard

| Decision | Why |
|---|---|
| Points, places and streaks are calculated and not stored as totals | They cannot be wrong or counted twice |
| Only learners have points, levels, streaks and places | The leaderboard compares learners, and admins know the answers |
| A day counts for the streak with one right answer, also to a problem that was solved before, or with a quiz that is passed for the first time. Code that was already accepted does not count again, whatever its spaces and line breaks are | With 30 problems, nobody could keep a long streak with new ones only, and practicing again is practicing too. Sending the same text every day is not |
| The bonus of the weekly challenge needs a right answer in that week. Each problem gives it only once | People who have solved the problem before can take part too, and nobody can collect the same bonus twice |
| People with equal XP share a place, and the next place is left out (1, 2, 2, 4) | It is fair and easy to understand. A place depends only on points |
| Somebody with 0 XP has no place. The page shows a first step instead | "Place 57 of 57" is not kind to somebody who has just arrived |
| "Weekly improvers" are the people with the most points since Monday, with the places that they have won | Comparing with the week before would show only losses every Monday |
| Only learners can be followed. A profile shows how many people follow somebody, but not who | Following is about comparing points. Who follows whom is nobody else's business |
| The nightly job runs between 00:00 and 01:00 in Dhaka | A new month starts at midnight, and until the job has run, the sample people have no points in it. The free plan allows one run a day and no exact minute |

## Learning

| Decision | Why |
|---|---|
| A quiz is passed when all three answers are right, and everybody can try as often as they like. The page says why a chosen option is wrong, but not which one is right | The learner finds the right answer alone. The right options stay on the server |
| Everybody can read all lessons and use the visualizer. Checking answers and saving need an account or the demo, and the chosen answers come along | There is no place to keep the progress of a stranger. Everything that can be read stays open |
| Employers and admins can take courses too, but get no points or badges for them | The same rule as for problems |
| Passing a quiz starts the course by itself. Leaving a course keeps the passed lessons and their points | Nobody has to press a button before learning, and nothing that was earned gets lost |
| Lessons can be done in any order. The badge "Course Finisher" comes with the last missing quiz | Somebody who knows the start already does not have to wait |
| A course page shows how many people take it and who was active last, without people who hide their profile | A count must not give away a hidden person |
| React lessons describe what the page shows after each click, and do not run in the browser | The security headers forbid running code from a text, and that stays so. A test does the same clicks, so the text is always true |
| Design lessons show good and bad examples as small real pages, closed off from the rest | A picture would not fit every screen, and nobody could test it. The bad examples cannot be used, so they trap nobody |
| The lessons about data structures and machine learning use plain Python, without NumPy | They run in the judge as they are, and the reader sees what happens inside |
| A lesson links to a problem or the visualizer only where it fits | A link that does not fit helps nobody |
| Tutorials can be saved, but have no quiz, points or progress | The work happens on the computer of the reader, where the site cannot see it. A button "Done" with points would be a present for everybody who presses it |
| The tutorials name the newest versions, like Node.js 26 and PostgreSQL 19. The site itself stays on Node.js 24 and PostgreSQL 17 | A reader starts today and should not start with an old version. The site stays with what Vercel and Supabase offer |
| A test follows each tutorial, and fails when it names another version than the packages of this repo | A tutorial cannot become wrong without anybody noticing |
| The tutorial about GitHub Actions publishes to GitHub Pages. The one about Git uses three folders on one computer | GitHub Pages is free and needs no key, so nobody can put one in the wrong place. The Git tutorial works without an account |
| The visualizer takes 2 to 12 whole numbers from 1 to 99, or a graph with up to 10 points and 20 connections. Everything happens in the browser | It fits on a phone, and every step can still be read. Nothing that somebody writes there is sent anywhere |

## Jobs

| Decision | Why |
|---|---|
| A company and a job need the yes of an admin before others see them, and a changed text needs a new one. Only another last day does not. A no always has a reason | Nobody can show something harmless first and change it afterwards. A longer deadline is no risk |
| A real job needs an own company. The made-up one to practice with cannot be used for it | Others see a job after the approval, but only one employer sees the made-up company. One company cannot be both |
| One company for each account, with up to 50 jobs. A job stays open for 180 days at most, or until somebody closes it | It is enough for everybody, and nobody can fill the database |
| Sample jobs answer by themselves: in review after 2 minutes, interview after a day, a decision after 3 days. The step is calculated when somebody looks | A visitor sees the first answer within minutes. The free plan runs a job only once a day, and this way none can be late or missed |
| The 24 sample jobs belong to 8 invented companies, each with the label "Sample" | Names on the old page could have belonged to real companies. The new ones were looked up on the web, and no real company with one of them was found |
| A CV must be a real PDF of at most 2 MB. Everybody can keep 5, in the demo 2. All together stay below 500 MB, with 200 uploads and 500 downloads a day | The free storage has 1 GB, and my other apps use it too. When it is full, the page offers the sample CV |
| A CV is saved as a file and never shown as a page of the site. Its link works for 60 seconds, for one person, and the right to see it is checked again | A PDF from a stranger can hold anything, and my pages must not run it. A copied link is worth nothing |
| An admin can open the CV of an application. Each time is written into the audit log, and the learner is told that this is possible | Without it, nobody could check a complaint |
| An employer sees the name, the note and the CV, but not the email address. There are no emails about jobs | The learner decides which contact details stand in the CV. Gmail allows about 500 emails a day, and the sign-in codes need them |
| Whoever takes an application back takes the note and the CV back too, and cannot apply for the same job again | Taking back should really mean it. Without the rule, somebody could apply again and again |
| Deleting a CV takes it away from the employers who have it. The page says before how many applications use it | The file belongs to the learner |
| When an employer deletes the account, the company and its jobs are gone at once. The applicants keep their history as plain text | Everything of a deleted account goes, and nobody else loses the own history |
| The search starts with a button and shows 10 jobs on a page, and its address can be shared. An employer sees 10 applications on a page. The CSV file has at most 1,000 jobs | It works the same with the keyboard, on a phone and with a slow connection, and popular jobs stay quick to open |

## The assistant

| Decision | Why |
|---|---|
| A company is allowed only if its requests stop when the free part is used up | The assistant can never cost money |
| Five companies, in this order: Vercel AI Gateway, Groq, Cloudflare, OpenRouter, Google Gemini. A company without a key is skipped | Vercel has the best model with confirmed limits, and its credit is lost when nobody uses it. Groq has the same models, but its free limits are not confirmed. Cloudflare has the largest confirmed free part. The free models of OpenRouter can disappear any day. Google may read the text, so it is last |
| Through Vercel, only two models can be asked, and only at Baseten and Amazon Bedrock | Both companies allow a website for others and do not train with the text |
| At most 50 questions a day go to Vercel | The $5 are for a whole month, and even the longest questions cost less than that in 31 days |
| Google is asked only for visitors from countries where its free plan may be used. Visitors from the EU, Switzerland and the United Kingdom, and those from an unknown country, get the other companies | The terms of Google ask for the paid plan there |
| The assistant is for people of 18 and older | The terms of Google, Groq and OpenRouter ask for it |
| I keep Google, although its terms forbid apps that people under 18 are likely to use. I know this risk | If Google blocks the key, the other companies go on |
| 20 questions a day for each account, 60 for each network and 120 for all real accounts. In the demo 10, 50 and 80. At most 6 in one minute | With keys for Vercel, Cloudflare and OpenRouter, the free plans give more than this in one day, and no visitor can use up everything |
| An answer has at most 1,200 tokens, together with what the model thinks before. The models are told to think only a little or not at all | The free models of today think first. With less room, many answers would stop in the middle |
| The answer appears when it is complete, and not word by word | Another company can take over without showing half an answer first |
| Everybody agrees once to a notice about the companies that get the text, in the demo once for each role | The terms of the free plans ask for it, and nobody should be surprised |
| The own name, email addresses and phone numbers are taken out of a question. In normal text that is the whole name and each part of it with 3 letters or more, in any order. A part that is also a common word goes only with a capital letter. In code only the whole name goes, but an error message counts as normal text | An error message can hold a path like "/Users/nadia/work", and nothing breaks there without the name. In code, a part of a name can be the name of a variable. What other people are called cannot be found by a program, so the notice asks not to write it |
| A part of the name goes also with an "s" at the end, like "Abdullahs". It stays when the word with the "s" is a common word of its own, like "this" for the name "Thi" | A list of about 140 such words is checked first, so normal words stay as they are |
| 30 chats for each person with 40 messages each. A new one takes the place of the oldest, and only the owner reads them | They stay useful, and the free database stays small |
| Next to a problem, the assistant gives hints only and never a solution | Whoever wants to learn finds the answer alone. A model can still make a mistake here |
| Without a key, a computer shows a fixed text and says so. The live site says that the assistant is off | Everything can be tried without an account at a company, and visitors never get a made-up answer |

## Admin pages

| Decision | Why |
|---|---|
| On the site, admins change texts only. Code, tests and right answers stay in the files, and new problems and lessons come as files too | A new problem needs a solution and hidden tests that prove it, and a form cannot check that |
| When the text in a file changes later, an older change by an admin no longer counts for it. The admin sees both and decides | A corrected mistake in a file must not stay hidden below an old text |
| Problems and tutorials can be hidden, but not courses, lessons or the challenge of this week. Whoever has solved a hidden problem keeps the points | Progress and "Course Finisher" need complete courses |
| Nobody changes the own role or suspends the own account, and the only admin cannot delete the own account | One admin is always left. If something goes wrong, `make-admin` makes one again |
| A suspension ends all sessions and hides the profile, the jobs and the applications. Nothing is deleted | It works at once, and it can be taken back |
| What a demo admin writes is there only for the own visit, and the AI companies never get it | Nobody else sees it, and nobody has checked it |
| Real and made-up numbers are shown apart. A demo admin sees only made-up ones, and not even how many real ones there are | The same rule as everywhere for the demo |
| The audit log keeps every entry, also after an account was deleted, but then without the name. Nobody can change it on the site | It is there to find out later what has happened |
| Changes that leave a line for ever have a limit of 300 a day for each person | The audit log and the history of an application are never cleaned up, so a program could fill the free database with them |

## The other pages

| Decision | Why |
|---|---|
| The home page starts with a small bug that the visitor can fix at once | Trying is stronger than reading about it, and it is what the whole site does: write, test, look, try again |
| Signing in leads to the first page of the role, and there is a list with things to try. Closing it counts for this browser only | The home page has nothing new for somebody who is in already. This way nothing about the list has to be saved on the server |
| About, Contact, Privacy and Terms speak as "I", and my name and links stand in one file, `owner.ts` | A person runs this site, and no company |
| Mistakes in the site can be written down as issues on GitHub. The page says that private things belong into an email | Everybody can read issues |
| Privacy and Terms are written in plain words from what the code does. A test compares the cookies and the memory of the browser with the text | People should understand it, and it should stay true |
| The reference of the API is a plain page at `/api/docs`, with an OpenAPI file next to it. Both are made from the routes that run, and tests compare them with `API.md` and with the real answers | It needs no package and no script, so the security headers stay strict, and it is never out of date |
