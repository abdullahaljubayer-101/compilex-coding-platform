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

1. The API checks the session, the limits and the size of the code (64 KB at most).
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

They run three times: in a closed container, in a container that is as open as possible (`openContainer`), and in a real sandbox by the person who deploys.

- The open container has a network and all rights before the runner starts. So this run proves that **the runner itself** closes everything, without help from Docker.
- Each of 12 protections of the runner was switched off once, and each time a test failed.
- **Only the real sandbox can prove** that the runner gets the rights there that it needs, that Vercel's own network rule works, that nothing of Vercel can be read inside, and that the machine is a separate virtual one. `HANDOVER.md` has the steps.

**The repository is public**, so anything in it can be read, also by a learner. The hidden inputs are therefore not stored in the repo. The repo holds small generators, and the real data is made from a secret, `JUDGE_TEST_SEED`. The expected answers come from our own correct solution. Those correct solutions must be in the repo for the automatic proof, so a person who searches GitHub can find them, as with most open-source judges.

## Limits

| Limit | Value |
|---|---|
| Processor time per test | 2 s for C, C++, JavaScript and SQL, 4 s for Java and Python. On the clock: twice that plus 1 s |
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

## On your computer

`npm run judge:image --workspace backend` builds the image. It needs Docker, takes a minute or two, and about 1.5 GB. The name of the image follows from the files of the judge, so a changed file never runs in an old image. Without the image, the page says that running code is not available, and the tests of the judge are skipped. CI builds it each time and skips nothing.

## Comparing the answers

This happens in the API, in `backend/src/services/judge`. A problem says how its outputs are compared:

- **text:** the same lines. Spaces and empty lines at the end do not matter.
- **json:** the same value, for problems with a function.
- **rows** and **ordered rows:** for SQL. The names of the columns are free, and the order counts only when the problem asks for it.

"Accepted" needs a right output for every single test. A test that did not run is never a success.

## Three small tasks to try it

The problems come with their own pages later. Until then the compiler page has three small tasks, one of each kind: a program in five languages, a JavaScript function and an SQL query. They live in `backend/content/tasks`, with the way to make their hidden tests from the secret.

## Proof

A test runs a right answer in every offered language (must pass) and wrong ones (must fail), for every task and later for every problem. The wrong ones include the starter code, answers that only know the visible examples, and typical mistakes like a number that is too big for its type.
