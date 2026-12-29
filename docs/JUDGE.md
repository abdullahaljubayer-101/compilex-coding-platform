# Judge

Code from visitors is the most dangerous thing in this project. It never runs in the process of the API, not live and not on a computer. Each job gets a new machine that is destroyed afterwards:

| Where | Machine |
|---|---|
| Live | a Vercel Sandbox: a small virtual machine with its own kernel |
| On a computer and in CI | a closed Docker container without a network |

Both start the same small script, the **runner** (`backend/judge/runner`), and both are made with the same recipe (`backend/judge/install.sh`). A lint rule refuses `eval`, `vm`, `child_process` and similar in the API. The only file that may start a process is the adapter for Docker, and it refuses to start in production or on Vercel.

## How a program is judged

Algorithms and Data Structures problems are full programs that read input and print an answer. The starter code already reads the input, so the learner only fills in one function. This keeps all five languages the same, hides nothing from the learner, and works like the compiler page.

- **Frontend and Backend** (JavaScript): the learner writes a function. Our own small program calls it with JSON and prints the returned JSON.
- **Database** (SQL): the learner writes one `SELECT`. It runs on SQLite, on several different sets of rows.

One job:

1. The API checks the session, the limits, the size of the code (64 KB at most) and that no text holds a broken character, which would stop the runner.
2. It starts one machine without a network and without environment variables.
3. The runner starts as root and closes the machine: a new and empty network, no writable folder except one of 64 MB. If one of these steps fails, it stops and nothing runs.
4. The API sends the code. It is compiled as a user with no rights. No test is in the machine yet.
5. Only then the API sends the test **inputs**. The runner keeps them in memory and starts the program once for each test, each time as a user with no rights and in an empty folder.
6. After each test, all processes of that user are ended and the folder is removed.
7. The runner sends back what each run printed, its exit code, time and memory. The API compares this with the expected answers, which never left the backend.
8. The machine is destroyed, also when something went wrong.

If a run crashes or goes over a limit, the tests after it do not run. That saves time and changes nothing, because the program has failed already.

If the machine itself fails, the page says "not available", the attempt does not count, and nothing is invented.

## Ways to cheat or to do harm, and what stops them

Each row is a test in `backend/tests/judge/attacks.contract.ts`.

| Attempt | Protection |
|---|---|
| Read the expected answers | They are never sent to the machine |
| Read the inputs of other tests | The runner holds them in its memory as another user. Each test gets only its own input |
| Print a hidden input to see it later | For hidden tests the page shows only the result and the number of the test, never the output or the error text |
| Put a hidden input into a compile error (`#include` a file) | Compiling is finished before any input arrives |
| Print what the runner would say, or write it into every open file | The report travels where the program cannot write. What it prints is only text inside the report |
| Remember things between tests: files, shared memory, message queues, own code | No writable place outlives a test, and the program is not the user who owns the compiled code |
| Leave a process behind to disturb the next test | All processes of the user are ended, also those that hide |
| Send data out, download an answer, call another program in the machine | No network at all, not even inside the machine |
| Read environment variables or secrets | There are none in the machine. The program sees 4 harmless ones, like `PATH` |
| Read files of another run | Every run has its own machine |
| Hard-code the visible answers | Hidden tests differ |
| Return fixed rows in SQL | Several hidden sets of rows |
| Change data, open files or load libraries in SQL | Only reading is allowed, and only one statement |
| Endless loop, sleeping for ever, ignoring signals | Limit on processor time and on time |
| Too much memory, also spread over many processes | Limit on the memory of all processes together |
| Fork bomb | Limit on processes |
| Huge output, huge file, many files | Limits on output, on one file and on the folder |
| Keep the compiler busy, or compile a huge file | The compiler has limits too |
| Become root, stop the runner | The program has no rights, and starting a file like `sudo` gives none |

### What these tests prove, and what they do not

They run three times: in a closed container, in a container that is as open as possible (`openContainer`), and in a real sandbox by the person who deploys (`npm run test:sandbox --workspace backend`). The last time was on 28 December 2026, and everything passed.

- The open container has a network and all rights before the runner starts. So this run proves that **the runner itself** closes everything, without help from Docker.
- Each of 12 protections of the runner was switched off once, and each time a test failed.
- **Only the real sandbox can prove** that the runner gets the rights there that it needs, that Vercel's own network rule works, that nothing of Vercel can be read inside, and that the machine is a separate virtual one. The commands are under "The live machine".

**The repository is public**, so anything in it can be read, also by a learner. The hidden inputs are therefore not stored in the repo. The repo holds small generators, and the real data is made from a secret, `JUDGE_TEST_SEED`. The expected answers come from our own correct solution. Those correct solutions must be in the repo for the automatic proof, so a person who searches GitHub can find them, as with most open-source judges.

## Limits

| Limit | Value |
|---|---|
| Processor time per test | 1 s for C and C++, 2 s for JavaScript and SQL, 4 s for Java and Python. On the clock: twice that plus 1 s |
| Processor time of all tests together | 15 s |
| Compile time | 10 s |
| Memory per program | 256 MB, and more for the language itself: 64 MB for JavaScript, 128 MB for Java |
| Output per test | 64 KB, and the same for errors |
| Files | 10 MB for one, 64 MB together |
| Processes and threads | 64 |
| Tests per problem | 3 visible, about 12 hidden |

Measured on a computer, compiler and one small test together: Python, C and SQL 0.1 s, JavaScript 0.3 s, Java 0.5 s, C++ with all headers 0.7 s of processor time. Two prepared files make this possible: the C++ headers, and an archive that lets the Java compiler start faster.

## The languages

Everything comes from the packages of Ubuntu 26.04: Node.js 22, Python 3.14 (with SQLite 3.46), Java 25 and GCC 15 for C (C17) and C++ (C++20). One source with signed packages is easier to keep safe than five. A Java program needs a class named `Main`.

## The live machine

No image made by Vercel has Java or the C and C++ compilers ([images](https://vercel.com/docs/sandbox/concepts/images)). So a command makes a **snapshot**, once: it starts a sandbox from Vercel's plain Ubuntu 26.04, runs our recipe in it, and saves its files. Every job starts from this snapshot. The person who deploys does this in the folder of the project:

```bash
npx vercel link                                      # connects the folder with the project
npx vercel env pull .env.local                       # a key for 12 hours
npm run judge:snapshot --workspace backend           # prints JUDGE_SNAPSHOT_ID=snap_...
JUDGE_SNAPSHOT_ID=snap_... npm run test:sandbox --workspace backend
```

Only when all tests pass, the id goes into the settings of the live site. It has to be done again whenever a file in `backend/judge` changes, and every few months for the security updates of Ubuntu. When only problems are new, `npm run test:sandbox:times --workspace backend -- two-sum three-sum` tests just these. An old snapshot is deleted with `npm run judge:snapshot --workspace backend -- --delete snap_...`.


- **Why not an own image:** Vercel's registry costs $0.10 per GB a month and lists no free amount ([pricing](https://vercel.com/docs/container-registry/limits-and-pricing)). 15 GB of snapshots are free.
- It never expires. Snapshots normally disappear 30 days after their last use.
- It works only in the region where it was made, `iad1`. Sandboxes always start there, wherever the API runs.
- Each sandbox has one processor, 2 GB of memory and no network, gets no environment variables, and lives for 60 seconds at most. Its files are not saved when it stops.
- The API needs no key: on Vercel, the library uses the short-lived token that Vercel gives to each request.

### A machine that does not get ready

One of 87 machines in the first real test hung until its end after 60 seconds, and in a later one 4 of 133 machines did not get ready. The cause is not known. So a machine gets 15 seconds from the first call until the runner says "ready", about twice as long as a whole small run. Then it is stopped, and one other machine is tried. The program of the visitor has not run until then, so nothing can run twice.

The second machine goes through the same door as every other one: it needs a free place, and all limits must allow it. Both machines count for the address and for everyone, with the time that Vercel measured, or with the longest possible time when nobody knows it. If the second one does not get ready either, the judge is not available, and there is no third try.

What Vercel answers when a sandbox cannot start decides what the visitor reads:

| Answer | Page | Counts for the limits |
|---|---|---|
| 402, the free amount is used up | The free time is used up | no |
| 429, too many at once | The judge is busy, please wait | no |
| Anything else | The judge is not available | no |
| The sandbox was not ready after 15 seconds | nothing yet, a second one is tried | for the address and for everyone, not for the person |
| The sandbox started and then failed | The judge is not available | the same |

### Measured in a real sandbox

Measured by the owner of the site on 27 December 2026, in a real Vercel Sandbox with one processor. Three runs of an empty C program:

| Run | From start to end | Processor time |
|---|---|---|
| 1 | 4.5 s | 3.6 s |
| 2 | 6.3 s | 3.6 s |
| 3 | 6.9 s | 3.5 s |

- **The start of the machine costs about 3.5 seconds of processor time**, whatever the program does. The same program needs 0.1 s in a container on a computer. So the start is what uses up most of the free time.
- A whole job with an endless loop that was stopped after 1 second took between 4.3 and 5.1 s of processor time.

## It must never cost money

From the [pricing page](https://vercel.com/docs/sandbox/pricing), dated 16 December 2026, for the free Hobby plan: 5 hours of processor time, 5,000 sandboxes and 420 GB-hours of memory in 30 days, 10 sandboxes at once. "You will not be charged for any additional usage": new sandboxes are paused until the 30 days are over. **On a paid plan this is different: there, every run is charged.** So the project must stay in a Hobby account.

We do not rely on that alone. Our own limits stop earlier, in `backend/src/policies/run-budgets.ts`:

| | Runs a day | Runs in 30 days | Processor time a day | in 30 days | At once |
|---|---|---|---|---|---|
| **Real accounts** | | | | | |
| One person | 30 | 300 | 2 min 30 s | 25 min | 1 |
| One IP address | 60 | 360 | 5 min | 30 min | 3 |
| Together | 200 | 1,800 | 16 min 40 s | 2 h 30 min | 6 |
| **Demo** | | | | | |
| One visit | 20 | | 1 min 40 s | | 1 |
| One IP address | 50 | 200 | 4 min 10 s | 16 min 40 s | 2 |
| Together | 150 | 1,320 | 12 min 30 s | 1 h 50 min | 4 |

- **The processor time runs out first**, because the start of a machine alone takes about 3.6 seconds. 5,000 empty programs would already need all 5 hours. So the runs are planned with 5 seconds for each: the start, the compiler and a few short tests.
- Together that is 3,120 sandboxes and 4 hours 20 minutes. The other 40 minutes are for making the snapshot and for tests by hand, which count in the same account. Memory stays far below its limit: 104 of 420 GB-hours, when each run counts as one minute with 2 GB.
- **All jobs together never go over the time.** A job starts only when the longest possible time still fits, for itself and for each job that is running: 30 seconds, made of 4 for the start, 10 for the compiler, 15 for the tests and 1 for the runner. A person or an address may go over the own limit, by one job.
- **The number of runs that are left is honest.** It follows from the runs and from the time, with 5 seconds for a usual run. So it falls faster after a slow program, and "0" is shown exactly when the next run would be refused.
- **A month is always the last 30 days**, because Vercel counts from the first use and not from the first of a month. So no 30 days in a row can hold more.
- **Nobody can use it up alone.** One IP address gets at most 20 percent of a month of the real accounts and 15 percent of the demo, also with many accounts or many demo visits. Processor time counts too, because the slowest job costs eight times more than an empty program.
- **What stays possible:** somebody with many IP addresses. 3 are enough for a day of the demo, 4 for a day of the real accounts, 5 to 7 for a whole month. Then the page says that the free time is used up. It never costs money. The two parts do not touch each other.
- All numbers are checked and raised in one transaction, one request after the other. So requests that arrive together cannot slip through.
- If the API stops in the middle of a job, its place is free again after 90 seconds, and the longest possible time is counted.
- If a machine fails, the run does not count for the person. It counts for the address and for everyone, because the machine was used. Otherwise somebody could break machines on purpose without a limit.
- The limits belong to the whole Vercel account. Other projects there that use Sandbox share them.
- New machines start at 20 a minute, rising to 40.

## On your computer

`npm run judge:image --workspace backend` builds the image. It needs Docker, takes a minute or two, and about 1.5 GB. The name of the image follows from the files of the judge, so a changed file never runs in an old image. Without the image, the page says that running code is not available, and the tests of the judge are skipped. CI builds it each time and skips nothing.

## Comparing the answers

This happens in the API, in `backend/src/services/judge`. A problem says how its outputs are compared:

- **text:** the same lines. Spaces and empty lines at the end do not matter.
- **json:** the same value, for problems with a function.
- **rows** and **ordered rows:** for SQL. The names of the columns are free, and the order counts only when the problem asks for it.

"Accepted" needs a right output for every single test. A test that did not run is never a success.

## Saved results

The same code for the same tests always gives the same result, so it is judged only once. The key is a hash of the code, the language, the tests and the mode, separate for the demo and for real accounts. A saved result starts no machine and uses up no run. After "time limit" nothing is saved, because on a busy machine a program can be unlucky. The nightly job removes results after 30 days.

## How the problems are proven

`backend/tests/judge/problems.test.ts` judges real programs in the real container, for each problem in `backend/content/problems`:

| Answer | What must happen |
|---|---|
| a right one in every offered language | accepted, with at most 40 percent of the time limit |
| the code to begin with, in every language | it runs, and is wrong |
| one that only knows the visible examples | the examples pass, the hidden tests do not |
| typical mistakes, each with a name | wrong |
| a slow one, in every language, where the problem asks for a fast one | right on the examples, and stopped by the time limit at a hidden test. In C and C++ also with four times the limit |

The time limit is the same for every problem: 1 second for each test in C and C++, 2 seconds in JavaScript and SQL, and 4 seconds in Python and Java. `npm run judge:speed --workspace backend` measures how much room it leaves on a computer, for all problems or for some.

`backend/tests/live/problems.live.ts` checks the same in a real sandbox and prints the eight answers that come closest to their limit. It fails when one needs more than 60 percent.
