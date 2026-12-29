import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";
import { compare, describeRows, insertInto } from "./sql.ts";

interface Company {
  teams: [id: number, name: string][];
  employees: [id: number, name: string, teamId: number, salary: number][];
}

export const secondHighestSalary = defineProblem<Company>({
  slug: "second-highest-salary-per-team",
  title: "Second Highest Salary per Team",
  category: "database",
  difficulty: "medium",
  minutes: 30,
  tags: ["joins", "groups", "window functions"],
  summary: "Look behind the top salary of each team, also when several people share it.",
  statement: [
    "A company compares the salaries of its teams. The highest one is often a special case, so it wants to know the second highest.",
    "Write a query that gives one row for each team: its name and its second highest salary.",
    "Equal salaries count once. When the salaries of a team are 90, 90, 70 and 60, the second highest is 70.",
    "Some teams have no second highest salary, because all their people earn the same or because they have at most one person. These teams must be there too, with `null`.",
    "Sort by the name of the team.",
  ],
  given: [
    "`teams` with the columns `id` and `name`.",
    "`employees` with the columns `id`, `name`, `team_id` and `salary`. Everybody is in one of the teams.",
  ],
  wanted: ["Two columns: the name of the team and its second highest salary. You can name the columns as you like."],
  limits: ["The name of each team is there only once.", "There are at most 60 teams and 2,000 employees.", "Each salary is a whole number between 1 and 1,000,000."],
  hints: [
    "First solve it for a single team: the second highest salary is the highest one below the top.",
    "`max` gives `null` when there is no row. That is just what the special teams need.",
    "`dense_rank() over (partition by team_id order by salary desc)` numbers the salaries of each team. Equal ones get the same number, and the next one gets the next number.",
    "`rank` and `row_number` count in another way: after two people with the top salary, `rank` goes on with 3.",
    "Start from `teams` with a `left join`, so that no team gets lost. Put the condition about the number into `on` and not into `where`.",
  ],
  kind: { type: "sql" },
  checker: "ordered_rows",
  starters: { sql: "select teams.name, max(employees.salary)\nfrom teams\njoin employees on employees.team_id = teams.id\ngroup by teams.id\norder by teams.name;\n" },
  examples: [
    {
      case: {
        teams: [[1, "Web"], [2, "Data"], [3, "Office"]],
        employees: [[1, "Asha", 1, 90], [2, "Bilal", 1, 90], [3, "Chitra", 1, 70], [4, "Dipu", 2, 80], [5, "Esha", 2, 85], [6, "Farid", 3, 50]],
      },
      explanation: "In Web, two people share the top salary, and 70 comes next. Office has only one person, so there is no second salary.",
    },
    {
      case: { teams: [[1, "Lab"], [2, "Garage"]], employees: [[1, "Gita", 1, 40], [2, "Hasan", 1, 40]] },
      explanation: "Both people in Lab earn the same, and nobody works in Garage. Neither team has a second salary.",
    },
  ],
  hidden: (random) => [
    { teams: [], employees: [] },
    { teams: [[3, "Solo"]], employees: [[1, "Asha", 3, 1]] },
    { teams: [[2, "North"], [1, "South"]], employees: [[1, "Asha", 1, 10], [2, "Asha", 2, 30], [3, "Asha", 2, 20], [4, "Asha", 1, 5], [5, "Asha", 1, 7]] },
    company(random, 5, 14, 4),
    company(random, 20, 60, 6),
    company(random, 60, 2_000, 900_000),
  ],
  write: ({ teams, employees }) =>
    "create table teams (id integer primary key, name text not null);\n" +
    "create table employees (id integer primary key, name text not null, team_id integer not null, salary integer not null);\n" +
    insertInto("teams", teams) +
    insertInto("employees", employees),
  tables: ({ teams, employees }) => [
    { name: "teams", columns: ["id", "name"], rows: teams },
    { name: "employees", columns: ["id", "name", "team_id", "salary"], rows: employees },
  ],
  solve({ teams, employees }) {
    const rows = teams.map(([id, name]): [string, number | null] => {
      const salaries = new Set(employees.filter(([, , teamId]) => teamId === id).map(([, , , salary]) => salary));
      return [name, [...salaries].toSorted((a, b) => b - a)[1] ?? null];
    });
    return describeRows(["team", "second_salary"], rows.toSorted(([a], [b]) => compare(a, b)));
  },
});

/** The last team stays empty. The salaries are 1,000 plus at most `spread`. */
function company(random: Random, teamCount: number, employeeCount: number, spread: number): Company {
  const places = ["North", "South", "East", "West", "Central", "Island"];
  const jobs = ["Sales", "Design", "Support", "Finance", "Web", "Data", "Repair", "Legal", "Travel", "Research"];
  const names = random.shuffle(places.flatMap((place) => jobs.map((job) => `${job} ${place}`))).slice(0, teamCount);
  const people = ["Asha", "Bilal", "Chitra", "Dipu", "Esha", "Farid", "O'Neil"];
  return {
    teams: names.map((name, index) => [index + 1, name]),
    employees: Array.from({ length: employeeCount }, (_, index) => [
      index + 1,
      random.pick(people),
      random.between(1, teamCount - 1),
      1_000 + random.between(1, spread),
    ]),
  };
}
