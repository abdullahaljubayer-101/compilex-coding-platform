import type { Answer, Verdict } from "@compilex/shared";
import { twoSum } from "./problems/two-sum.ts";
import { threeSum } from "./problems/three-sum.ts";

interface DemoSubmission extends Answer {
  slug: string;
  verdict: Extract<Verdict, "accepted" | "wrong_answer">;
  daysAgo: number;
  /** In Dhaka. */
  time: string;
}

const inPython = (starter: string | undefined, start: string, body: string) => {
  if (!starter?.includes(start)) throw new Error("The code to begin with has changed");
  return starter.replace(start, body);
};

const twoSumInPython = (firstPosition: 0 | 1) =>
  inPython(
    twoSum.starters.python,
    "    # Write your answer here\n    return 0, 0",
    `    seen = {}
    for position, price in enumerate(prices${firstPosition === 1 ? ", 1" : ""}):
        if target - price in seen:
            return seen[target - price], position
        seen[price] = position`,
  );

/**
 * What the learner of every new demo visit has done already, so no page is empty. A test runs these answers.
 * One right answer on each of the three days before, so the streak is alive and waits for today.
 */
export const demoSubmissions: DemoSubmission[] = [
  { slug: "two-sum", language: "python", code: twoSumInPython(0), verdict: "wrong_answer", daysAgo: 3, time: "18:05" },
  { slug: "two-sum", language: "python", code: twoSumInPython(1), verdict: "accepted", daysAgo: 3, time: "18:20" },
  {
    slug: "employees-by-department",
    language: "sql",
    verdict: "accepted",
    daysAgo: 2,
    time: "17:45",
    code: `select departments.name, count(employees.id) as people
from departments
left join employees on employees.department_id = departments.id
group by departments.id
order by people desc, departments.name;
`,
  },
  {
    slug: "format-a-relative-time",
    language: "javascript",
    verdict: "accepted",
    daysAgo: 1,
    time: "19:10",
    code: `function relativeTime(seconds) {
  const distance = Math.abs(seconds);
  const phrase = (size, unit) => {
    const count = Math.floor(distance / size);
    const text = count + " " + unit + (count === 1 ? "" : "s");
    return seconds < 0 ? text + " ago" : "in " + text;
  };

  if (distance < 60) return "just now";
  if (distance < 3600) return phrase(60, "minute");
  if (distance < 86400) return phrase(3600, "hour");
  if (distance < 172800) return seconds < 0 ? "yesterday" : "tomorrow";
  if (distance < 604800) return phrase(86400, "day");
  return phrase(604800, "week");
}
`,
  },
];

/** The first two lessons of the first course, on days that have a right answer too. */
export const demoLearning = {
  path: "back-end-developer",
  course: "introduction-to-python",
  startedDaysAgo: 3,
  passed: [
    { lesson: "values-and-variables", daysAgo: 2, time: "18:30" },
    { lesson: "making-decisions", daysAgo: 1, time: "19:40" },
  ],
  savedCourse: "typescript-fundamentals",
  savedTutorial: "rest-api-with-node-and-express",
};

export const demoBookmarks = ["binary-search-tree", "three-sum"];

/** Sample people around the place of the demo learner, so the board with friends has a story from the start. */
export const demoFollows = ["leo-fontaine-sample", "maliha-tasnim-sample", "farhan-kabir-sample", "ayesha-siddika-sample"];

/** An idea that somebody left in the middle. */
export const demoDraft = {
  slug: "three-sum",
  language: "python",
  code: inPython(
    threeSum.starters.python,
    "    # Write your answer here\n    return -1",
    `    # Idea: sort the cards. Then take each card once,
    # and look for the other two from both ends.
    cards.sort()
    groups = 0
    return groups`,
  ),
} as const;
