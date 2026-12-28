import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

interface Hall {
  rows: string[];
  pushes: number;
}

const raw = String.raw;

export const shortestPath = defineProblem<Hall>({
  slug: "shortest-path-in-a-grid",
  title: "Shortest Path in a Grid",
  category: "algorithms",
  difficulty: "hard",
  minutes: 60,
  tags: ["graphs", "grids", "searching"],
  summary: "Lead a robot through a full storage hall, with a little pushing.",
  statement: [
    "A robot brings a box through a storage hall. The hall is a grid of square fields. With each step, the robot moves one field up, down, left or right. It never leaves the grid.",
    "Each field is one character:",
    "- `S` is the start, and `G` is the goal. Each is there once.",
    "- `.` is free.",
    "- `#` holds a shelf. The robot can enter such a field by pushing the shelf aside. Its battery is strong enough for `k` pushes on the whole way, and not for more.",
    "Find the smallest number of steps from the start to the goal. Entering a field with a shelf is one step too, like any other.",
  ],
  given: [
    "The first line holds three whole numbers: the number of rows, the number of columns, and `k`.",
    "Each of the next lines holds one row of the grid.",
  ],
  wanted: ["Print the smallest number of steps, or `impossible`."],
  limits: [
    "There are 1 to 200 rows and 2 to 200 columns.",
    "`k` is between 0 and 3.",
    "Trying every possible way is too slow, already in a small hall.",
  ],
  hints: [
    "First forget the pushing, so take `k` as 0. Start with the field `S`. Which fields can you reach with 1 step? And from these, which new ones with 2 steps? This search goes outwards like a wave, and the first time that it reaches `G` is the shortest way.",
    "Put the reached fields into a queue: take one from the front, and add its new neighbors at the end. Mark a field as soon as you add it, so that it never comes twice.",
    "Now with pushing: being on a field with 2 pushes left is better than being there with none left. So these are two different situations.",
    "A situation is a row, a column and the number of pushes that were used. Mark situations and not fields. There are at most 200 * 200 * 4 of them.",
    "Entering a shelf leads to the situation with one more push. It is only allowed when that is not more than `k`.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`const [first, ...lines] = require("fs").readFileSync(0, "utf8").split("\n");
const [rows, columns, k] = first.split(" ").map(Number);
const grid = lines.slice(0, rows);

// Return the smallest number of steps, or -1 when it is impossible
function countSteps(grid, rows, columns, k) {
  // Write your answer here
  return -1;
}

const steps = countSteps(grid, rows, columns, k);
console.log(steps < 0 ? "impossible" : steps);
`,
    python: raw`from collections import deque


# Return the smallest number of steps, or -1 when it is impossible
def count_steps(grid, rows, columns, k):
    # Write your answer here
    return -1


rows, columns, k = map(int, input().split())
grid = [input() for _ in range(rows)]
steps = count_steps(grid, rows, columns, k)
print("impossible" if steps < 0 else steps)
`,
    java: raw`import java.util.*;

class Main {
  // Return the smallest number of steps, or -1 when it is impossible
  static int countSteps(String[] grid, int rows, int columns, int k) {
    // Write your answer here
    return -1;
  }

  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    int rows = in.nextInt(), columns = in.nextInt(), k = in.nextInt();
    String[] grid = new String[rows];
    for (int row = 0; row < rows; row++) grid[row] = in.next();
    int steps = countSteps(grid, rows, columns, k);
    System.out.println(steps < 0 ? "impossible" : "" + steps);
  }
}
`,
    c: raw`#include <stdbool.h>
#include <stdio.h>

int rows, columns, k;
char grid[200][201];

// Return the smallest number of steps, or -1 when it is impossible
int count_steps(void) {
  // Write your answer here
  return -1;
}

int main(void) {
  scanf("%d %d %d", &rows, &columns, &k);
  for (int row = 0; row < rows; row++) scanf("%200s", grid[row]);
  int steps = count_steps();
  if (steps < 0) printf("impossible\n");
  else printf("%d\n", steps);
}
`,
    cpp: raw`#include <iostream>
#include <queue>
#include <string>
#include <vector>
using namespace std;

// Return the smallest number of steps, or -1 when it is impossible
int countSteps(const vector<string>& grid, int rows, int columns, int k) {
  // Write your answer here
  return -1;
}

int main() {
  int rows, columns, k;
  cin >> rows >> columns >> k;
  vector<string> grid(rows);
  for (string& row : grid) cin >> row;
  int steps = countSteps(grid, rows, columns, k);
  if (steps < 0) cout << "impossible" << endl;
  else cout << steps << endl;
}
`,
  },
  examples: [
    { case: { rows: ["S#.", ".#.", "..G"], pushes: 0 }, explanation: "Without pushing, the robot walks down, down, right, right." },
    { case: { rows: ["S.#..", "##.#.", "...#G"], pushes: 1 }, explanation: "The robot goes right and pushes the shelf in the first row aside. Then it goes right twice more and down twice, which makes 6 steps." },
    { case: { rows: ["S##G"], pushes: 1 }, explanation: "Two shelves stand in the way, but the battery is only enough for one." },
  ],
  hidden: (random) => [
    { rows: ["GS"], pushes: 0 },
    { rows: ["S#G", ".#.", "..."], pushes: 0 },
    { rows: ["S#G", ".#.", "..."], pushes: 1 },
    // Whoever pushes the first shelf is quicker at first, but then the second one stays closed.
    { rows: ["S#.#G", "...##"], pushes: 1 },
    { rows: ["S.....", "#####.", "......", ".#####", "..#..G"], pushes: 2 },
    { rows: ["S....", "####.", "G#...", ".####", "....."], pushes: 1 },
    hall(random, 7, 9, 35, 1),
    // Wide open, so there are far too many ways to try them all.
    hall(random, 12, 12, 10, 2),
    hall(random, 60, 45, 33, 3),
    snake(40, 41, 0),
    snake(200, 200, 2),
    hall(random, 200, 200, 35, 3),
    hall(random, 200, 200, 22, 0),
  ],
  write: ({ rows, pushes }) => `${rows.length} ${rows[0]!.length} ${pushes}\n${rows.join("\n")}\n`,
  solve({ rows, pushes }) {
    const height = rows.length;
    const width = rows[0]!.length;
    const row = rows.findIndex((line) => line.includes("S"));
    // The most pushes that can still be left on each field. Coming back is worth it only with more of them.
    const left = new Int8Array(height * width).fill(-1);
    let wave = [row * width + rows[row]!.indexOf("S")];
    left[wave[0]!] = pushes;
    for (let steps = 1; wave.length > 0; steps++) {
      // Within one wave, a field can be reached with more pushes left than a moment before. Both have the same steps.
      const now = new Map(wave.map((place) => [place, left[place]!]));
      const next = new Set<number>();
      for (const [place, rest] of now) {
        const [y, x] = [Math.floor(place / width), place % width];
        for (const [toY, toX] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]] as const) {
          const field = rows[toY]?.[toX];
          if (field === "G") return `${steps}\n`;
          const to = toY * width + toX;
          const restThere = field === "#" ? rest - 1 : rest;
          if (field === undefined || restThere < 0 || restThere <= left[to]!) continue;
          left[to] = restThere;
          next.add(to);
        }
      }
      wave = [...next];
    }
    return "impossible\n";
  },
});

/** Of 100 fields, about this many hold a shelf. The start is near one corner and the goal near the other one. */
function hall(random: Random, height: number, width: number, shelves: number, pushes: number): Hall {
  const fields = Array.from({ length: height }, () => Array.from({ length: width }, (): string => (random.between(1, 100) <= shelves ? "#" : ".")));
  fields[random.between(0, 1)]![random.between(0, 1)] = "S";
  fields[height - random.between(1, 2)]![width - random.between(1, 2)] = "G";
  return { rows: fields.map((row) => row.join("")), pushes };
}

/** One long way from side to side. Pushing makes it shorter. */
function snake(height: number, width: number, pushes: number): Hall {
  const rows = Array.from({ length: height }, (_, row) => {
    if (row % 2 === 0) return ".".repeat(width);
    const wall = "#".repeat(width - 1);
    return row % 4 === 1 ? `${wall}.` : `.${wall}`;
  });
  rows[0] = `S${rows[0]!.slice(1)}`;
  const last = height - (height % 2 === 0 ? 2 : 1);
  rows[last] = `${rows[last]!.slice(0, Math.floor(width / 2))}G${rows[last]!.slice(Math.floor(width / 2) + 1)}`;
  return { rows, pushes };
}
