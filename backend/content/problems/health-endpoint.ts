import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";

interface Check {
  name: string;
  isNeeded: boolean;
  ms: number | null;
}

const slowMs = 1_000;

export const healthEndpoint = defineProblem<Check[]>({
  slug: "health-endpoint",
  title: "Health Endpoint",
  category: "backend",
  difficulty: "easy",
  minutes: 15,
  tags: ["web servers", "lists"],
  summary: "Tell a watching service whether your server is well.",
  statement: [
    "Many servers have an address like `/health`. Another service asks it every minute and calls for help when the answer is bad. Before your server answers, it asks everything that it depends on, for example the database and the mail service.",
    "Write the function `healthReport`. It gets the results of these checks and gives back the answer of the server. Each check has three parts:",
    "- `name`, for example `\"database\"`",
    "- `isNeeded`: `true` when nothing works without it",
    "- `ms`: how many milliseconds the answer took, or `null` when there was no answer",
    "A check has failed when there was no answer, or when the answer took more than 1,000 milliseconds. Now decide:",
    "- Something that is needed has failed: the status is 503 and the state is `down`.",
    "- Only things that are not needed have failed: the status is 200 and the state is `limited`.",
    "- Nothing has failed: the status is 200 and the state is `ok`.",
  ],
  given: ["`checks`, a list of objects like `{ name: \"database\", isNeeded: true, ms: 12 }`."],
  wanted: [
    "Return an object like `{ status: 200, body: { state: \"ok\", failed: [] } }`. `failed` holds the names of all failed checks, in the order of the list.",
  ],
  limits: ["There are 0 to 100 checks. Without any check, nothing has failed.", "`ms` is a whole number from 0 to 60,000, or `null`.", "Each name is there only once."],
  hints: [
    "Start with the list of failed checks. `filter` keeps those that fit a condition.",
    "`null > 1000` is false in JavaScript. So ask for `null` on its own.",
    "0 milliseconds is a very fast answer and not a missing one. `if (!check.ms)` mixes up the two.",
    "`failed.some((check) => check.isNeeded)` tells whether something that is needed has failed. `failed.map((check) => check.name)` gives the names.",
  ],
  kind: { type: "function", name: "healthReport" },
  checker: "json",
  starters: {
    javascript: `function healthReport(checks) {
  // Write your answer here
  return { status: 200, body: { state: "", failed: [] } };
}
`,
  },
  examples: [
    {
      case: [{ name: "database", isNeeded: true, ms: 12 }, { name: "mail", isNeeded: false, ms: null }],
      explanation: "The mail service did not answer. The rest of the site works without it, so the state is `limited`.",
    },
    {
      case: [{ name: "database", isNeeded: true, ms: 1_500 }, { name: "mail", isNeeded: false, ms: 90 }],
      explanation: "The database has answered, but too late, and nothing works without it.",
    },
    {
      case: [{ name: "database", isNeeded: true, ms: 0 }, { name: "files", isNeeded: false, ms: 1_000 }],
      explanation: "Both are in time. Only more than 1,000 milliseconds would be too slow.",
    },
  ],
  hidden: (random) => [
    [],
    [{ name: "cache", isNeeded: false, ms: 1_001 }],
    [{ name: "database", isNeeded: true, ms: null }],
    [{ name: "z", isNeeded: false, ms: null }, { name: "b", isNeeded: true, ms: 5_000 }, { name: "a", isNeeded: false, ms: null }],
    [{ name: "z", isNeeded: false, ms: null }, { name: "b", isNeeded: true, ms: 5 }, { name: "a", isNeeded: false, ms: 60_000 }],
    [{ name: "queue", isNeeded: true, ms: 0 }, { name: "maps", isNeeded: false, ms: 0 }],
    checks(random, 10, false),
    checks(random, 30, true),
    checks(random, 100, false),
  ],
  write: (checks) => JSON.stringify([checks]),
  solve(checks) {
    const failed = checks.filter(({ ms }) => ms === null || ms > slowMs);
    const isDown = failed.some(({ isNeeded }) => isNeeded);
    const state = isDown ? "down" : failed.length > 0 ? "limited" : "ok";
    return JSON.stringify({ status: isDown ? 503 : 200, body: { state, failed: failed.map(({ name }) => name) } });
  },
});

/** With `isUp`, everything that is needed works. */
const checks = (random: Random, count: number, isUp: boolean): Check[] =>
  random.shuffle(
    Array.from({ length: count }, (_, index) => {
      const isNeeded = random.between(1, 3) === 1;
      const good = random.pick([0, random.between(1, 999), slowMs]);
      const ms = random.between(1, 3) > 1 || (isUp && isNeeded) ? good : random.pick([null, slowMs + 1, random.between(1_002, 60_000)]);
      return { name: `service-${index + 1}`, isNeeded, ms };
    }),
  );
