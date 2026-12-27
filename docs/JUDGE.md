# Judge

Code from visitors is the most dangerous thing in this project. It never runs in the API process. It runs in a Vercel Sandbox: a small virtual machine with its own kernel that lives for one submission and is then destroyed.

## How a program is judged

Algorithms and Data Structures problems are full programs that read input and print an answer. The starter code already reads the input, so the learner only fills in one function. This keeps all five languages the same, hides nothing from the learner, and works like the compiler page.

- **Frontend and Backend** (JavaScript): the learner writes a function. A small wrapper calls it with JSON and prints the returned JSON.
- **Database** (SQL): the learner writes one `SELECT`. It runs on SQLite, on several different sets of rows.

One submission:

1. The API checks the session, the limits and the size of the code (64 KB at most).
2. It creates one sandbox: `networkPolicy: 'deny-all'`, `persistent: false`, 1 vCPU, no environment variables, a timeout of 60 seconds.
3. The code is written and compiled as a user with no rights. No test is in the sandbox yet.
4. A small runner script gets the test **inputs** through its standard input. It starts the program once per test, each time as a clean user with an empty folder.
5. The runner returns one JSON report: output, exit code, time and memory for each test.
6. The API compares the outputs with the expected answers, which never left the backend.
7. The sandbox is stopped and deleted in a `finally` block. The 60 second timeout is the safety net.

Results: accepted, wrong answer, time limit, memory limit, runtime error, compile error. If the sandbox itself fails, the result is "could not be judged", the attempt does not count, and nothing is invented.

## Ways to cheat, and what stops them

| Attempt | Protection |
|---|---|
| Read the expected answers | They are never sent to the sandbox |
| Read the inputs of other tests | The runner holds them in memory as another user. Each test starts with only its own input |
| Print a hidden input to see it later | For hidden tests the page shows only the verdict and the test number, never the output or the error text |
| Put a hidden input into a compile error (`#include` a file) | Compiling is finished before any input arrives |
| Fake a "passed" report | Only the runner writes the report. The program's output is captured as plain text inside it, and it cannot write to the runner's files or process |
| Remember things between tests | All processes of the user are killed and its folder is emptied after each test |
| Leave a process behind to disturb the next test | Same, and a limit on the number of processes |
| Send data out or download an answer | No network at all, not even DNS |
| Hard-code the visible answers | Hidden tests differ, with edge cases and random data |
| Return fixed rows in SQL | Several hidden data sets |
| Change the data in SQL | Read-only connection, one statement, no `ATTACH`, `PRAGMA` or extensions |
| Endless loop, fork bomb, huge output, huge file | Limits below |
| Become root | The user has no sudo, and the program starts with "no new privileges" |
| Send the same solution many times for XP | XP is unique per person and problem |
| Submit twice at the same moment | Same database rule |

Each row becomes a test. They run with the local runner here, and again in a real sandbox by the person who deploys.

**The repository is public**, so anything in it can be read, also by a learner. The hidden inputs are therefore not stored in the repo. The repo holds small generators, and the real data is made while seeding from a secret, `JUDGE_TEST_SEED`. The expected answers come from our own correct solution. Those correct solutions must be in the repo for the automatic proof, so a person who searches GitHub can find them, as with most open-source judges.

## Limits

| Limit | Value |
|---|---|
| Time per test | 2 s for C, C++ and JavaScript, 4 s for Java and Python, 2 s for SQL |
| Compile time | 15 s |
| Whole submission | 45 s, inside a 60 s sandbox |
| Memory per program | 256 MB |
| Output per test | 64 KB |
| Files | 10 MB |
| Processes | 64 |
| Tests per problem | 3 visible, about 12 hidden |

The exact numbers are set in phase 4 after measuring.

## The sandbox image

No image made by Vercel has Java or the C and C++ compilers. The default one has Node.js 24 and Python 3.14 ([images](https://vercel.com/docs/sandbox/concepts/images)). There are two ways to add them:

| | Snapshot of a prepared sandbox | Own image in Vercel's registry |
|---|---|---|
| Cost on Hobby | 15 GB of snapshots included ([pricing](https://vercel.com/docs/vercel-sandbox/pricing)) | $0.10 per GB a month, no free amount listed ([pricing](https://vercel.com/docs/container-registry/limits-and-pricing)) |
| Expires | 30 days after last use, or never if we say so | no |
| Region | only where it was made | - |

**Choice: a snapshot that never expires.** A script installs Java, GCC and G++ in a sandbox, runs a small program in every language, saves the snapshot and prints its id for `JUDGE_SNAPSHOT_ID`. SQLite comes with Python.

Vercel gives no number for the start time. A snapshot that is not cached "can take longer". The script measures it.

## Staying inside the free limits

From the [pricing page](https://vercel.com/docs/vercel-sandbox/pricing), dated 16 December 2026, for Hobby: 5 hours of active CPU, 5,000 sandboxes and 420 GB-hours of memory a month, 10 at once. When a limit is reached, new sandboxes are paused. There is no charge.

One more limit matters: new machines start at **20 vCPUs a minute**, rising to 40. With 1 vCPU each, about 20 runs can start in the first minute.

If all 5,000 sandboxes are used, each may take 3.6 seconds of CPU on average, so CPU is counted too:

| Budget | Sandboxes a month | CPU a month | A day |
|---|---|---|---|
| Real accounts | 2,800 | 2.8 h | 30 per person, 250 together |
| Demo | 2,000 | 2.0 h | 20 per visitor, 100 per IP address, 150 together |
| Kept free | 200 | 0.2 h | |

- The limits belong to the whole Vercel account, so other projects that use Sandbox share them.
- If the same code was already judged for the same version of the problem, the saved result is used again and the page says so. This saves a run when many visitors submit the starter code.
- When the machines are busy, the API waits up to 10 seconds and then asks the person to try again. The attempt is not counted.
- When a budget is empty, the page says so and when it starts again.

## Local runner

Development and CI use the same runner script without a sandbox. It refuses to start when `NODE_ENV` is `production` or when any `VERCEL` variable is set. It is only for code we wrote.

## Proof for every problem

`npm run test:problems` runs a correct solution in every offered language (must pass) and a wrong one (must fail), for every problem, on every push.
