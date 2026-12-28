import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";
import { compare, describeRows, insertInto } from "./sql.ts";

interface Shop {
  customers: [id: number, name: string][];
  orders: [id: number, customerId: number | null, status: "paid" | "open" | "cancelled"][];
}

export const customersWithoutOrders = defineProblem<Shop>({
  slug: "customers-without-orders",
  title: "Customers without Orders",
  category: "database",
  difficulty: "easy",
  minutes: 15,
  tags: ["joins", "missing rows"],
  summary: "Find the customers who should get a welcome coupon.",
  statement: [
    "A shop wants to send a coupon to every customer who has never really ordered anything.",
    "Write a query that gives the id and the name of these customers. An order with the status `cancelled` does not count. So a customer who has only cancelled orders is part of the result too.",
    "Sort by the name. Customers with the same name come in the order of their ids.",
  ],
  given: [
    "`customers` with the columns `id` and `name`.",
    "`orders` with the columns `id`, `customer_id` and `status`. The status is `paid`, `open` or `cancelled`. Guests can order without an account, and then `customer_id` is `null`.",
  ],
  wanted: ["Two columns: the id and the name of the customer. You can name the columns as you like."],
  limits: ["Two customers can have the same name, but never the same id.", "There are at most 300 customers and 2,000 orders."],
  hints: [
    "Turn the question around: which customers have an order that counts? You want all the others.",
    "`not exists (select 1 from orders where ...)` is true when no such row is there. The inner query may use columns of the outer one.",
    "Another way is a `left join`. Customers without a partner get `null` in all columns of `orders`. The condition about the status belongs to `on`. In `where` it would remove these customers.",
    "Be careful with `not in`: when the list holds a `null`, it is never true, and the orders of guests have one.",
  ],
  kind: { type: "sql" },
  checker: "ordered_rows",
  starters: { sql: "select id, name\nfrom customers\norder by name, id;\n" },
  examples: [
    {
      case: {
        customers: [[1, "Dipu"], [2, "Asha"], [3, "Chitra"], [4, "Bilal"]],
        orders: [[1, 1, "paid"], [2, 3, "cancelled"], [3, null, "paid"], [4, 1, "cancelled"]],
      },
      explanation: "Asha and Bilal have no order, and the only order of Chitra was cancelled. Dipu has one that was paid. A guest made order 3.",
    },
    {
      case: { customers: [[7, "Esha"], [3, "Esha"], [5, "Farid"]], orders: [[1, 5, "open"]] },
      explanation: "Two customers have the name Esha, so their ids decide. The order of Farid is open, and that counts.",
    },
  ],
  hidden: (random) => [
    { customers: [], orders: [[1, null, "open"]] },
    { customers: [[1, "Nila"]], orders: [] },
    { customers: [[2, "Nila"], [1, "Omar"]], orders: [[1, 2, "open"], [2, 1, "paid"], [3, 1, "paid"]] },
    { customers: [[4, "Omar"], [8, "Omar"], [6, "Nila"]], orders: [[1, null, "cancelled"], [2, 8, "cancelled"], [3, 8, "cancelled"], [4, 6, "cancelled"], [5, 6, "open"]] },
    shop(random, 8, 8),
    shop(random, 40, 60),
    shop(random, 300, 700),
  ],
  write: ({ customers, orders }) =>
    "create table customers (id integer primary key, name text not null);\n" +
    "create table orders (id integer primary key, customer_id integer, status text not null);\n" +
    insertInto("customers", customers) +
    insertInto("orders", orders),
  tables: ({ customers, orders }) => [
    { name: "customers", columns: ["id", "name"], rows: customers },
    { name: "orders", columns: ["id", "customer_id", "status"], rows: orders },
  ],
  solve({ customers, orders }) {
    const real = new Set(orders.filter(([, , status]) => status !== "cancelled").map(([, customerId]) => customerId));
    const rows = customers.filter(([id]) => !real.has(id)).toSorted(([idA, a], [idB, b]) => compare(a, b) || idA - idB);
    return describeRows(["id", "name"], rows);
  },
});

function shop(random: Random, customerCount: number, orderCount: number): Shop {
  const names = ["Asha", "Bilal", "Chitra", "Dipu", "Esha", "Farid", "Gita", "Hasan", "O'Neil", "Omar"];
  return {
    customers: random.shuffle(Array.from({ length: customerCount }, (_, index): [number, string] => [index + 1, random.pick(names)])),
    orders: Array.from({ length: orderCount }, (_, index) => [
      index + 1,
      random.between(1, 8) === 1 ? null : random.between(1, customerCount),
      random.pick(["paid", "open", "cancelled", "cancelled"]),
    ]),
  };
}
