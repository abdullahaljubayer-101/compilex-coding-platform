import type { Random } from "../../src/services/judge/random.ts";
import type { Task } from "./task.ts";

interface Shop {
  customers: [id: number, name: string][];
  orders: [id: number, customerId: number | null, total: number][];
}

const tables = `create table customers (id integer primary key, name text not null);
create table orders (id integer primary key, customer_id integer, total integer not null);
`;

const quote = (value: string | number | null) =>
  value === null ? "null" : typeof value === "number" ? String(value) : `'${value.replaceAll("'", "''")}'`;

/** The input of a test is SQL that makes and fills the tables. */
function setupFor(shop: Shop): string {
  const insert = (table: string, rows: (string | number | null)[][]) =>
    rows.length > 0 ? `insert into ${table} values ${rows.map((row) => `(${row.map(quote).join(", ")})`).join(", ")};\n` : "";
  return tables + insert("customers", shop.customers) + insert("orders", shop.orders);
}

function randomShop(random: Random, customers: number, orders: number): Shop {
  const names = ["Asha", "Bilal", "Chitra", "Dipu", "Esha", "Farid", "O'Neil"];
  return {
    customers: Array.from({ length: customers }, (_, index) => [index + 1, `${random.pick(names)} ${index + 1}`]),
    orders: Array.from({ length: orders }, (_, index) => [
      index + 1,
      random.between(0, 9) === 0 ? null : random.between(1, customers),
      random.between(100, 5_000),
    ]),
  };
}

const examples: Shop[] = [
  { customers: [[1, "Asha"], [2, "Bilal"], [3, "Chitra"]], orders: [[1, 1, 500], [2, 3, 250]] },
  { customers: [[1, "Dipu"], [2, "Asha"]], orders: [] },
];

export const quietCustomers: Task = {
  slug: "customers-without-orders",
  title: "Customers without orders",
  statement: [
    "The table customers has the columns id and name. The table orders has id, customer_id and total.",
    "Write a query that gives the name of each customer who has no order, sorted by name. Some orders have no customer.",
  ],
  kind: { type: "sql" },
  checker: "ordered_rows",
  starters: { sql: "select name\nfrom customers\norder by name;\n" },
  examples: examples.map(setupFor),
  hidden(random) {
    const shops: Shop[] = [
      { customers: [], orders: [] },
      // A query with "not in" finds nobody as soon as one order has no customer.
      { customers: [[1, "Farid"], [2, "Esha"]], orders: [[1, null, 100], [2, 2, 900]] },
      randomShop(random, 5, 3),
      randomShop(random, 12, 10),
      randomShop(random, 40, 60),
    ];
    return shops.map(setupFor);
  },
  answer(input) {
    const { customers, orders } = readShop(input);
    const withOrder = new Set(orders.map(([, customerId]) => customerId));
    const quiet = customers.filter(([id]) => !withOrder.has(id)).map(([, name]) => name);
    return ['["name"]', ...quiet.toSorted((a, b) => (a < b ? -1 : 1)).map((name) => JSON.stringify([name]))].join("\n");
  },
};

/** Reads back what `setupFor` has written. */
function readShop(setup: string): Shop {
  const rowsOf = (table: string) => {
    const line = setup.split("\n").find((text) => text.startsWith(`insert into ${table} `)) ?? "";
    return [...line.matchAll(/\(([^()]*)\)/g)].map(([, row = ""]) =>
      [...row.matchAll(/'((?:[^']|'')*)'|null|-?\d+/g)].map(([value, text]) =>
        text !== undefined ? text.replaceAll("''", "'") : value === "null" ? null : Number(value),
      ),
    );
  };
  return { customers: rowsOf("customers"), orders: rowsOf("orders") } as Shop;
}
