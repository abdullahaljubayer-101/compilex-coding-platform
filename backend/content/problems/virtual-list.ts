import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";

interface Screen {
  heights: number[];
  view: { top: number; height: number; extra: number; focus: number | null };
}

const same = (count: number, height: number) => Array.from({ length: count }, () => height);

export const virtualList = defineProblem<Screen>({
  slug: "virtual-list-window",
  title: "Virtual List Window",
  category: "frontend",
  difficulty: "hard",
  minutes: 50,
  tags: ["layout", "lists", "searching"],
  summary: "Draw only the rows that somebody can see, in a list with thousands of them.",
  statement: [
    "A list with 10,000 rows makes a page slow. So good lists draw only the rows on the screen and put empty blocks in place of all others. Then the scroll bar still has the right size.",
    "Write the function `drawList`. The rows lie below each other without a gap, and each has a height of its own. The first row begins at pixel 0. Follow these steps:",
    "**1. Where is the window?** It shows `height` pixels, from the position `top` on. Phones let you pull a list a little too far. So if `top` is negative, use 0. If the window would end below the last row, move it up until it ends there. A list that is shorter than the window starts at 0.",
    "**2. Which rows can be seen?** Those with at least one pixel inside the window. A row that only touches the edge from outside is not one of them.",
    "**3. Which rows are drawn?** All that can be seen, and `extra` more rows on each side, as far as there are any. The row with the number `focus` is always drawn too, because the keyboard is in it. If `focus` is `null`, there is no such row.",
    "**4. What comes in place of the others?** Rows next to each other that are not drawn become one empty block, as high as all of them together.",
  ],
  given: [
    "`heights`, the height of each row in pixels. The first row has the number 0.",
    "`view`, an object like `{ top: 120, height: 400, extra: 2, focus: null }`.",
  ],
  wanted: [
    "Return the list from top to bottom. A row that is drawn is `{ row: 3 }`, and an empty block is `{ space: 480 }`. There is never a block with 0 pixels. Without any row, return an empty list.",
  ],
  limits: [
    "There are 0 to 10,000 rows, and each is between 1 and 500 pixels high.",
    "`top` is a whole number, `height` is between 1 and 2,000, and `extra` is between 0 and 20.",
    "`focus` is always the number of a row that exists, or `null`.",
  ],
  hints: [
    "First add up all heights. `Math.max(0, Math.min(top, total - height))` moves the window to a place where it can be.",
    "Walk through the rows and keep the position where the current one starts. A row can be seen when it starts before the end of the window and ends after its beginning.",
    "Remember the first and the last row that can be seen. Then make this part bigger by `extra` on both sides, but stay inside of the list.",
    "Walk through all rows once more. If a row is drawn, add it. If not, look at the last thing in your result: is it an empty block already? Then make it higher, and otherwise begin a new one.",
    "With the condition `(row >= first && row <= last) || row === focus`, the row with the keyboard needs no special case.",
  ],
  kind: { type: "function", name: "drawList" },
  checker: "json",
  starters: {
    javascript: `function drawList(heights, view) {
  const { top, height, extra, focus } = view;
  // Write your answer here
  return heights.map((_, row) => ({ row }));
}
`,
  },
  examples: [
    {
      case: { heights: same(8, 50), view: { top: 100, height: 100, extra: 1, focus: null } },
      explanation: "The window goes from pixel 100 to 200, which is just the rows 2 and 3. One more on each side is drawn, and the other four are empty blocks.",
    },
    {
      case: { heights: [40, 60, 200, 30, 80], view: { top: 90, height: 100, extra: 0, focus: 4 } },
      explanation: "Row 1 still has 10 pixels in the window. Row 4 is far away, but the keyboard is in it. Only row 0 and row 3 are not drawn.",
    },
    {
      case: { heights: [100, 100, 100], view: { top: 900, height: 150, extra: 0, focus: null } },
      explanation: "The list is only 300 pixels high, so the window moves up to pixel 150. There it shows the lower half of row 1 and all of row 2.",
    },
  ],
  hidden: (random) => [
    { heights: [], view: { top: 0, height: 300, extra: 3, focus: null } },
    { heights: [20, 30], view: { top: 45, height: 300, extra: 0, focus: 1 } },
    { heights: same(6, 100), view: { top: -80, height: 150, extra: 0, focus: null } },
    { heights: same(6, 100), view: { top: 200, height: 200, extra: 0, focus: 0 } },
    { heights: same(6, 100), view: { top: 201, height: 199, extra: 0, focus: 5 } },
    { heights: same(9, 10), view: { top: 40, height: 1, extra: 1, focus: 2 } },
    { heights: [500, 1, 500], view: { top: 499, height: 2, extra: 0, focus: null } },
    list(random, 40, 3),
    list(random, 300, 0),
    list(random, 3_000, 20),
    list(random, 10_000, 5),
    { ...list(random, 10_000, 8), view: { top: 9_999_999, height: 777, extra: 8, focus: 9_999 } },
  ],
  write: ({ heights, view }) => JSON.stringify([heights, view]),
  solve({ heights, view: { top, height, extra, focus } }) {
    const total = heights.reduce((sum, next) => sum + next, 0);
    const from = Math.max(0, Math.min(top, total - height));
    let position = 0;
    const seen = heights.flatMap((size, row) => {
      const start = position;
      position += size;
      return start < from + height && position > from ? [row] : [];
    });
    const parts: ({ row: number } | { space: number })[] = [];
    for (const [row, size] of heights.entries()) {
      const last = parts.at(-1);
      if ((row >= seen[0]! - extra && row <= seen.at(-1)! + extra) || row === focus) parts.push({ row });
      else if (last && "space" in last) last.space += size;
      else parts.push({ space: size });
    }
    return JSON.stringify(parts);
  },
});

function list(random: Random, count: number, extra: number): Screen {
  const heights = Array.from({ length: count }, () => random.pick([24, 48, 48, 96, random.between(1, 500)]));
  const total = heights.reduce((sum, next) => sum + next, 0);
  return {
    heights,
    view: { top: random.between(Math.floor(total / 4), Math.floor(total / 2)), height: random.between(400, 1_200), extra, focus: random.between(0, count - 1) },
  };
}
