import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";

const minute = 60;
const hour = 60 * minute;
const day = 24 * hour;
const week = 7 * day;

export const relativeTime = defineProblem<number>({
  slug: "format-a-relative-time",
  title: "Format a Relative Time",
  category: "frontend",
  difficulty: "easy",
  minutes: 20,
  tags: ["text", "dates"],
  summary: "Turn seconds into words like \"5 minutes ago\" or \"tomorrow\".",
  statement: [
    "Chats and news pages do not show \"14:05:33\". They show how long ago something was, like \"5 minutes ago\".",
    "Write the function `relativeTime`. It gets a number of seconds. A negative number is in the past, a positive one in the future.",
    "Follow these rules, from the first to the last:",
    "- Less than 60 seconds away, in both directions: `just now`",
    "- Less than 60 minutes: minutes, like `5 minutes ago` or `in 5 minutes`",
    "- Less than 24 hours: hours, like `3 hours ago` or `in 3 hours`",
    "- Less than 7 days: days, like `4 days ago` or `in 4 days`. But for 1 day, say `yesterday` or `tomorrow`.",
    "- Everything else: weeks, like `2 weeks ago` or `in 2 weeks`",
    "Count only whole units: 119 seconds are 1 minute. And watch the grammar: it is `1 minute ago`, not `1 minutes ago`.",
  ],
  given: ["`seconds`, a whole number."],
  wanted: ["Return the text."],
  limits: ["`seconds` is between -100,000,000 and 100,000,000."],
  hints: [
    "First forget about the direction: `Math.abs(seconds)` tells how far away the moment is.",
    "Go through the units from small to big. As soon as one fits, you are done.",
    "`Math.floor(distance / 60)` gives the whole minutes. Be careful to round the distance and not the negative number.",
    "A small helper like `phrase(count, unit)` can add the \"s\" and choose between \"ago\" and \"in\".",
  ],
  kind: { type: "function", name: "relativeTime" },
  checker: "json",
  starters: {
    javascript: `function relativeTime(seconds) {
  // Write your answer here
  return "";
}
`,
  },
  examples: [
    { case: -300, explanation: "300 seconds are 5 minutes, and the number is negative." },
    { case: 90_000, explanation: "90,000 seconds are 25 hours, so 1 whole day. For 1 day there is a word." },
    { case: 45, explanation: "It is less than a minute away." },
  ],
  hidden: (random) => [
    // The borders, where most mistakes happen.
    ...[0, -59, 60, -119, 3_599, -3_600, 86_399, -86_400, -172_799, 172_800, -604_799, 604_800, -1_209_600],
    ...somewhere(random, [2 * minute, hour, day, week, 100_000_000]),
  ],
  write: (seconds) => JSON.stringify([seconds]),
  solve(seconds) {
    const distance = Math.abs(seconds);
    const isPast = seconds < 0;
    if (distance < minute) return JSON.stringify("just now");
    const [size, unit] = distance < hour ? [minute, "minute"] : distance < day ? [hour, "hour"] : distance < week ? [day, "day"] : [week, "week"];
    const count = Math.floor(distance / size);
    if (unit === "day" && count === 1) return JSON.stringify(isPast ? "yesterday" : "tomorrow");
    const text = `${count} ${unit}${count === 1 ? "" : "s"}`;
    return JSON.stringify(isPast ? `${text} ago` : `in ${text}`);
  },
});

/** One moment between each two of these borders, in turn in the past and in the future. */
const somewhere = (random: Random, borders: number[]) =>
  borders.slice(1).map((border, index) => random.between(borders[index]!, border - 1) * (index % 2 === 0 ? -1 : 1));
