import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";

interface Card {
  id: string;
  size: number;
}
interface Dashboard {
  width: number;
  cards: Card[];
}

export const responsiveDashboard = defineProblem<Dashboard>({
  slug: "responsive-dashboard",
  title: "Responsive Dashboard",
  category: "frontend",
  difficulty: "medium",
  minutes: 30,
  tags: ["layout", "lists"],
  summary: "Arrange the cards of a dashboard in rows that fit the screen.",
  statement: [
    "A dashboard shows cards with numbers and charts. On a big screen they stand next to each other, and on a phone below each other. Your function decides how.",
    "Write the function `layoutDashboard`. It gets the width of the screen and the list of cards, and gives back the rows.",
    "First choose the number of columns:",
    "- less than 640 pixels: 1 column",
    "- 640 to 1,023 pixels: 2 columns",
    "- 1,024 pixels and more: 4 columns",
    "Then place the cards in their order. Each card has a `size`, the number of columns that it would like to have.",
    "- A card that is wider than the screen gets all columns, but not more.",
    "- If a card does not fit into the rest of the row, it starts a new row. Later cards never go back to an earlier row.",
    "- When a row is finished, its last card grows and takes the free columns. So every row is full.",
  ],
  given: ["`width`, a whole number of pixels.", "`cards`, a list of objects like `{ id: \"sales\", size: 2 }`."],
  wanted: ["Return a list of rows. Each row is a list of objects like `{ id: \"sales\", columns: 2 }`. Without any card, return an empty list."],
  limits: ["`width` is between 200 and 4,000.", "There are at most 100 cards, and each `size` is between 1 and 4.", "Each `id` is there only once."],
  hints: [
    "Begin with a small function that gives back the columns for a width. Test it with 639, 640, 1,023 and 1,024.",
    "Keep the current row and the number of columns that are still free in it. For each card, ask only: does it fit?",
    "`Math.min(card.size, columns)` makes a card fit on every screen.",
    "There are two moments when a row is finished: before a new row starts, and after the last card. Do the growing in a helper, so both use the same code.",
  ],
  kind: { type: "function", name: "layoutDashboard" },
  checker: "json",
  starters: {
    javascript: `function layoutDashboard(width, cards) {
  // Write your answer here
  return cards.map((card) => [{ id: card.id, columns: card.size }]);
}
`,
  },
  examples: [
    {
      case: { width: 1_280, cards: [{ id: "sales", size: 2 }, { id: "visits", size: 1 }, { id: "map", size: 2 }] },
      explanation: "There are 4 columns. The map does not fit beside the first two, so it starts a new row. Then visits and map grow to fill their rows.",
    },
    {
      case: { width: 800, cards: [{ id: "chart", size: 4 }, { id: "news", size: 1 }, { id: "tasks", size: 1 }] },
      explanation: "There are only 2 columns, so the chart gets both of them.",
    },
    {
      case: { width: 390, cards: [{ id: "sales", size: 2 }, { id: "visits", size: 1 }] },
      explanation: "On a phone, each card has a row of its own.",
    },
  ],
  hidden: (random) => [
    { width: 1_024, cards: [] },
    { width: 1_024, cards: [{ id: "only", size: 1 }] },
    { width: 639, cards: some(random, 4) },
    { width: 640, cards: some(random, 5) },
    { width: 1_023, cards: some(random, 6) },
    { width: 1_024, cards: some(random, 7) },
    // A small card would fit into the first row again, but it must not go back.
    { width: 1_440, cards: [{ id: "a", size: 3 }, { id: "b", size: 2 }, { id: "c", size: 1 }, { id: "d", size: 4 }, { id: "e", size: 1 }] },
    { width: random.between(1_100, 4_000), cards: some(random, 30) },
    { width: random.between(650, 1_000), cards: some(random, 30) },
    { width: random.between(1_100, 4_000), cards: some(random, 100) },
  ],
  write: ({ width, cards }) => JSON.stringify([width, cards]),
  solve({ width, cards }) {
    const columns = width < 640 ? 1 : width < 1_024 ? 2 : 4;
    const rows: { id: string; columns: number }[][] = [];
    let free = 0;
    for (const { id, size } of cards) {
      const wanted = Math.min(size, columns);
      if (wanted > free) {
        rows.push([]);
        free = columns;
      }
      free -= wanted;
      rows.at(-1)!.push({ id, columns: wanted });
    }
    for (const row of rows) row.at(-1)!.columns += columns - row.reduce((sum, card) => sum + card.columns, 0);
    return JSON.stringify(rows);
  },
});

const some = (random: Random, count: number): Card[] =>
  Array.from({ length: count }, (_, index) => ({ id: `card-${index + 1}`, size: random.pick([1, 1, 1, 2, 2, 3, 4]) }));
