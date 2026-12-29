// Calls the function of a learner with the arguments of one test and prints what it returns as JSON.
const { readFileSync } = require("node:fs");

// Notes of the learner go beside the result and not into it.
for (const name of ["log", "info", "debug"]) console[name] = console.error;

const name = process.argv[2];
const solution = require("/work/build/solution.js")[name];

/** Only the places in the code of the learner. The others say nothing useful. */
const ownPlaces = (stack) =>
  stack
    .split("\n")
    .filter((line) => !/^\s+at .*(node:|\/opt\/judge\/)/.test(line))
    .join("\n")
    .replaceAll("/work/build/", "");

(async () => {
  const result = await solution(...JSON.parse(readFileSync(0, "utf8")));
  process.stdout.write(`${JSON.stringify(result)}\n`);
})().catch((error) => {
  console.error(error instanceof Error && error.stack ? ownPlaces(error.stack) : error);
  process.exit(1);
});
