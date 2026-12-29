import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";
import { compare, describeRows, insertInto } from "./sql.ts";

type Sale = [id: number, day: string, amount: number];

export const monthlySales = defineProblem<Sale[]>({
  slug: "monthly-sales",
  title: "Monthly Sales",
  category: "database",
  difficulty: "medium",
  minutes: 30,
  tags: ["groups", "window functions", "dates"],
  summary: "Add up the sales of each month and compare them with the month before.",
  statement: [
    "The owner of a small shop wants to see at a glance whether a month was better than the last one.",
    "Write a query that gives one row for each month in which something was sold or given back:",
    "- the month as a text like `2026-03`",
    "- the sum of all amounts of this month",
    "- the change: this sum minus the sum of the row before. In the first row there is nothing to compare, so the change is `null`.",
    "A month without any sale has no row. Then the next month is compared with the last month that has one.",
    "Sort by the month, the oldest first.",
  ],
  given: [
    "`sales` with the columns `id`, `day` and `amount`. A day is a text like `2026-03-09`. An amount is a whole number, and it is negative when something was given back.",
  ],
  wanted: ["Three columns in this order: month, sum, change. You can name the columns as you like."],
  limits: ["There are at most 5,000 sales.", "The rows are in no special order, and the ids say nothing about the day."],
  hints: [
    "The first 7 characters of a day are its month: `substr(day, 1, 7)`.",
    "`group by` this text gives one row for each month, and `sum(amount)` its sum. Look at this result before you go on.",
    "Give this first query a name: `with months as (...)`. Then a second query can work with its rows as if they were a table.",
    "`lag(total) over (order by month)` gives the value of the row before, or `null` in the first row.",
  ],
  kind: { type: "sql" },
  checker: "ordered_rows",
  starters: { sql: "select day, amount, null\nfrom sales\norder by day;\n" },
  examples: [
    {
      case: [[1, "2026-01-05", 40], [2, "2026-02-11", 25], [3, "2026-01-30", 10], [4, "2026-02-12", 45]],
      explanation: "January has 40 + 10 = 50, and February 25 + 45 = 70. That is 20 more.",
    },
    {
      case: [[1, "2025-12-31", 90], [2, "2026-03-01", 60], [3, "2026-03-02", -15]],
      explanation: "Nothing was sold in January and February, so March is compared with December: 45 is 45 less than 90.",
    },
  ],
  hidden: (random) => [
    [],
    [[1, "2026-07-01", 5]],
    [[3, "2026-07-01", 12], [2, "2025-07-01", 30], [1, "2024-07-31", 8]],
    [[1, "2026-09-10", 20], [2, "2026-10-10", 20], [3, "2026-11-10", 7], [4, "2026-11-11", -7], [5, "2026-12-10", 4]],
    sales(random, 12, 5),
    sales(random, 90, 14),
    sales(random, 5_000, 60),
  ],
  write: (all) => `create table sales (id integer primary key, day text not null, amount integer not null);\n${insertInto("sales", all)}`,
  tables: (all) => [{ name: "sales", columns: ["id", "day", "amount"], rows: all }],
  solve(all) {
    const byMonth = [...Map.groupBy(all, ([, day]) => day.slice(0, 7))].toSorted(([a], [b]) => compare(a, b));
    const sums = byMonth.map(([month, sales]) => ({ month, sum: sales.reduce((total, [, , amount]) => total + amount, 0) }));
    return describeRows(["month", "total", "change"], sums.map(({ month, sum }, index) => [month, sum, index === 0 ? null : sum - sums[index - 1]!.sum]));
  },
});

/** Some of the months stay empty. */
function sales(random: Random, count: number, months: number): Sale[] {
  const open = Array.from({ length: months }, (_, index) => index).filter(() => random.between(1, 4) > 1);
  const ids = random.shuffle(Array.from({ length: count }, (_, index) => index + 1));
  return ids.map((id) => {
    const month = random.pick(open.length > 0 ? open : [0]);
    const day = new Date(Date.UTC(2022, month, random.between(1, 28))).toISOString().slice(0, 10);
    return [id, day, random.between(1, 9) === 1 ? -random.between(1, 80) : random.between(1, 120)];
  });
}
