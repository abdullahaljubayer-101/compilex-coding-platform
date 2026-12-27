import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";
import { compare, describeRows, insertInto } from "./sql.ts";

interface Company {
  departments: [id: number, name: string][];
  employees: [id: number, name: string, departmentId: number | null][];
}

export const employeesByDepartment = defineProblem<Company>({
  slug: "employees-by-department",
  title: "Employees by Department",
  category: "database",
  difficulty: "easy",
  minutes: 15,
  tags: ["joins", "groups"],
  summary: "Count the people in each department, also in the empty ones.",
  statement: [
    "A company wants to know how many people work in each department.",
    "Write a query that gives the name of each department and the number of its employees. A department without any employee must be there too, with the number 0.",
    "Sort by the number of employees, the biggest first. Departments with the same number come in the order of their names.",
  ],
  given: [
    "`departments` with the columns `id` and `name`.",
    "`employees` with the columns `id`, `name` and `department_id`. New employees have no department yet, so theirs is `null`.",
  ],
  wanted: ["Two columns: the name of the department and the number of employees. You can name the columns as you like."],
  limits: ["The name of each department is there only once.", "There are at most 50 departments and 2,000 employees."],
  hints: [
    "You need both tables: `join` puts each employee next to the right department.",
    "`group by` makes one row for each department, and `count` counts inside of it.",
    "A normal `join` loses the departments without employees. `left join` keeps them.",
    "`count(*)` counts rows, and an empty department has one row after a `left join`. `count(employees.id)` counts only real employees.",
  ],
  kind: { type: "sql" },
  checker: "ordered_rows",
  starters: { sql: "select name\nfrom departments\norder by name;\n" },
  examples: [
    {
      case: {
        departments: [[1, "Sales"], [2, "Design"], [3, "Support"]],
        employees: [[1, "Asha", 1], [2, "Bilal", 3], [3, "Chitra", 1], [4, "Dipu", null]],
      },
      explanation: "Two people work in Sales, one in Support and nobody in Design. Dipu has no department yet and is not counted.",
    },
    {
      case: { departments: [[1, "Kitchen"], [2, "Bar"]], employees: [[1, "Esha", 1], [2, "Farid", 2]] },
      explanation: "Both have one employee, so the names decide.",
    },
  ],
  hidden: (random) => [
    { departments: [], employees: [] },
    { departments: [[1, "Lab"]], employees: [] },
    { departments: [[4, "Museum"], [9, "Archive"]], employees: [[1, "Asha", null], [2, "Asha", 9], [3, "Asha", 9]] },
    company(random, 6, 12),
    company(random, 12, 30),
    company(random, 50, 2_000),
  ],
  write: ({ departments, employees }) =>
    "create table departments (id integer primary key, name text not null);\n" +
    "create table employees (id integer primary key, name text not null, department_id integer);\n" +
    insertInto("departments", departments) +
    insertInto("employees", employees),
  tables: ({ departments, employees }) => [
    { name: "departments", columns: ["id", "name"], rows: departments },
    { name: "employees", columns: ["id", "name", "department_id"], rows: employees },
  ],
  solve({ departments, employees }) {
    const rows = departments.map(([id, name]) => [name, employees.filter(([, , departmentId]) => departmentId === id).length] as const);
    const sorted = rows.toSorted(([nameA, a], [nameB, b]) => b - a || compare(nameA, nameB));
    return describeRows(["name", "employees"], sorted.map((row) => [...row]));
  },
});

function company(random: Random, departmentCount: number, employeeCount: number): Company {
  const places = ["North", "South", "East", "West", "Central"];
  const jobs = ["Sales", "Design", "Support", "Finance", "People's Office", "IT", "Repair", "Legal", "Travel", "Research"];
  const names = random.shuffle(places.flatMap((place) => jobs.map((job) => `${job} ${place}`))).slice(0, departmentCount);
  const people = ["Asha", "Bilal", "Chitra", "Dipu", "Esha", "Farid", "O'Neil"];
  // The last department stays empty.
  return {
    departments: random.shuffle(names.map((name, index): [number, string] => [index + 1, name])),
    employees: Array.from({ length: employeeCount }, (_, index) => [
      index + 1,
      random.pick(people),
      random.between(1, 8) === 1 ? null : random.between(1, departmentCount - 1),
    ]),
  };
}
