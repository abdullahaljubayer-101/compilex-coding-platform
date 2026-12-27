// Calls the function of a learner with the arguments of one test and prints what it returns as JSON.
const { readFileSync } = require("node:fs");

// Notes of the learner go beside the result and not into it.
for (const name of ["log", "info", "debug"]) console[name] = console.error;

const name = process.argv[2];
const solution = require("/work/build/solution.js")[name];

(async () => {
  const result = await solution(...JSON.parse(readFileSync(0, "utf8")));
  process.stdout.write(`${JSON.stringify(result)}\n`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
