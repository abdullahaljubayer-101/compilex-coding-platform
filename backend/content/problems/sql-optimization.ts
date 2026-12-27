import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";
import { compare, describeRows, insertInto } from "./sql.ts";

interface Shop {
  products: [id: number, name: string][];
  sales: [id: number, productId: number, day: string, units: number][];
}

export const sqlOptimization = defineProblem<Shop>({
  slug: "sql-optimization",
  title: "SQL Optimization",
  category: "database",
  difficulty: "hard",
  minutes: 45,
  tags: ["groups", "window functions", "speed"],
  summary: "Replace thousands of small queries with a single fast one.",
  statement: [
    "The report of a shop gets slower every day. Its program first asks for all products. Then it sends three more queries for each of them: one for the units sold, one for the day of the last sale, and one for the units of that last sale. With 1,000 products, that is 3,001 queries.",
    "Write one query that gives the whole report. For each product that was sold at least once, give its name, all units sold together, the day of its last sale, and the units of that last sale.",
    "When a product was sold more than once on its last day, the sale with the highest `id` is the last one.",
    "Sort by the units sold together, the most first. Products with the same number come in the order of their names.",
    "Your query must be fast too. The tables have no index, and you cannot add one. A query that looks through all sales again for each product is as slow as the old program.",
  ],
  given: [
    "`products` with the columns `id` and `name`.",
    "`sales` with the columns `id`, `product_id`, `day` and `units`. A day is a text like `2026-03-09`.",
  ],
  wanted: ["Four columns in this order: name, units together, last day, units of the last sale. You can name the columns as you like."],
  limits: ["The name of each product is there only once.", "There are at most 1,000 products and 40,000 sales.", "The query has 2 seconds, with the longest tables too."],
  hints: [
    "Do not start from the products. Go through the sales once and collect what you need for each product.",
    "`group by product_id` gives the sum and the last day at once. The units of the last sale are harder, because they belong to one certain row.",
    "`row_number() over (partition by product_id order by day desc, id desc)` gives the number 1 to the last sale of each product.",
    "Put that into a `with` part. Then group by product: `sum(units)` for the total, and `max(case when number = 1 then units end)` for the last sale. Join the names at the end.",
  ],
  kind: { type: "sql" },
  checker: "ordered_rows",
  starters: { sql: "select products.name, sum(sales.units)\nfrom products\njoin sales on sales.product_id = products.id\ngroup by products.id;\n" },
  examples: [
    {
      case: {
        products: [[1, "Lamp"], [2, "Chair"], [3, "Desk"]],
        sales: [[1, 1, "2026-03-01", 4], [2, 2, "2026-03-02", 1], [3, 1, "2026-03-09", 2], [4, 2, "2026-02-11", 9]],
      },
      explanation: "10 chairs were sold, the last one on 2 March. The sale of 9 chairs has a higher id, but it was on an earlier day. Nobody bought a desk.",
    },
    {
      case: {
        products: [[1, "Mug"], [2, "Bowl"]],
        sales: [[1, 1, "2026-05-05", 3], [2, 1, "2026-05-05", 2], [3, 2, "2026-04-30", 5]],
      },
      explanation: "The mug was sold twice on its last day, and the sale with the id 2 is the last one. Both products have 5 units, so the names decide.",
    },
  ],
  hidden: (random) => [
    { products: [[1, "Pen"]], sales: [] },
    { products: [[5, "Pen"], [2, "Ink"]], sales: [[9, 5, "2025-12-31", 1], [3, 5, "2026-01-01", 7]] },
    shop(random, 5, 20, 3),
    shop(random, 20, 200, 10),
    shop(random, 300, 2_000, 60),
    shop(random, 1_000, 40_000, 300),
  ],
  write: ({ products, sales }) =>
    "create table products (id integer not null, name text not null);\n" +
    "create table sales (id integer not null, product_id integer not null, day text not null, units integer not null);\n" +
    insertInto("products", products) +
    insertInto("sales", sales),
  tables: ({ products, sales }) => [
    { name: "products", columns: ["id", "name"], rows: products },
    { name: "sales", columns: ["id", "product_id", "day", "units"], rows: sales },
  ],
  solve({ products, sales }) {
    const byProduct = Map.groupBy(sales, ([, productId]) => productId);
    const rows = products.flatMap(([id, name]) => {
      const own = byProduct.get(id);
      if (!own) return [];
      const total = own.reduce((sum, [, , , units]) => sum + units, 0);
      const [, , day, units] = own.toSorted((a, b) => compare(b[2], a[2]) || b[0] - a[0])[0]!;
      return [[name, total, day, units] as const];
    });
    const sorted = rows.toSorted(([nameA, a], [nameB, b]) => b - a || compare(nameA, nameB));
    return describeRows(["name", "units", "last_day", "last_units"], sorted.map((row) => [...row]));
  },
});

function shop(random: Random, productCount: number, saleCount: number, days: number): Shop {
  const kinds = ["Lamp", "Chair", "Desk", "Mug", "Bowl", "Clock", "Shelf", "Rug"];
  const start = Date.UTC(2026, 0, 1);
  const ids = random.shuffle(Array.from({ length: saleCount }, (_, index) => index + 1));
  return {
    products: random.shuffle(Array.from({ length: productCount }, (_, index): [number, string] => [index + 1, `${random.pick(kinds)} ${index + 1}`])),
    sales: ids.map((id) => [
      id,
      random.between(1, productCount),
      new Date(start + random.between(0, days - 1) * 86_400_000).toISOString().slice(0, 10),
      random.between(1, 9),
    ]),
  };
}
