import { shortestPath } from "../../../content/problems/shortest-path.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

const answer = (language: Answer["language"], body: string, ...more: [string, string][]) => {
  const [indent, comment, end] = language === "python" ? ["    ", "#", ""] : [language === "java" ? "    " : "  ", "//", ";"];
  return complete(shortestPath, language, [`${indent}${comment} Write your answer here\n${indent}return -1${end}`, body], ...more);
};

const python = `    start = next((row, line.index("S")) for row, line in enumerate(grid) if "S" in line)
    queue = deque([(*start, 0, 0)])
    seen = {(*start, 0)}
    while queue:
        row, column, used, steps = queue.popleft()
        if grid[row][column] == "G":
            return steps
        for r, c in (row - 1, column), (row + 1, column), (row, column - 1), (row, column + 1):
            if not (0 <= r < rows and 0 <= c < columns):
                continue
            pushes = used + (grid[r][c] == "#")
            if pushes <= k and (r, c, pushes) not in seen:
                seen.add((r, c, pushes))
                queue.append((r, c, pushes, steps + 1))
    return -1`;

const javascript = `  const row = grid.findIndex((line) => line.includes("S"));
  const queue = [[row, grid[row].indexOf("S"), 0, 0]];
  const seen = new Uint8Array(rows * columns * (k + 1));
  // The array grows at its end, and this loop walks behind.
  for (const [row, column, used, steps] of queue) {
    if (grid[row][column] === "G") return steps;
    for (const [r, c] of [[row - 1, column], [row + 1, column], [row, column - 1], [row, column + 1]]) {
      if (r < 0 || r >= rows || c < 0 || c >= columns) continue;
      const pushes = used + (grid[r][c] === "#" ? 1 : 0);
      const situation = (r * columns + c) * (k + 1) + pushes;
      if (pushes > k || seen[situation]) continue;
      seen[situation] = 1;
      queue.push([r, c, pushes, steps + 1]);
    }
  }
  return -1;`;

/** Walks on and on, and comes back only when there is no way left. `on` is the way to a field. */
const everyWayInC = `static bool visited[200][200];

static int walk(int row, int column, int left) {
  if (row < 0 || row >= rows || column < 0 || column >= columns || visited[row][column]) return -1;
  if (grid[row][column] == 'G') return 0;
  if (grid[row][column] == '#' && left-- == 0) return -1;
  visited[row][column] = true;
  int best = -1;
  int ways[4] = {walk(row + 1, column, left), walk(row, column + 1, left), walk(row - 1, column, left), walk(row, column - 1, left)};
  for (int i = 0; i < 4; i++) if (ways[i] >= 0 && (best < 0 || ways[i] + 1 < best)) best = ways[i] + 1;
  visited[row][column] = false;
  return best;
}`;

const everyWayInJavaScript = `  const visited = new Set();
  function walk(row, column, left) {
    const field = grid[row]?.[column];
    if (field === undefined || visited.has(row * columns + column)) return Infinity;
    if (field === "G") return 0;
    if (field === "#" && left-- === 0) return Infinity;
    visited.add(row * columns + column);
    const best = 1 + Math.min(walk(row + 1, column, left), walk(row, column + 1, left), walk(row - 1, column, left), walk(row, column - 1, left));
    visited.delete(row * columns + column);
    return best;
  }
  const row = grid.findIndex((line) => line.includes("S"));
  const best = walk(row, grid[row].indexOf("S"), k);
  return best === Infinity ? -1 : best;`;

export const shortestPathAnswers: Answers = {
  right: [
    answer("javascript", javascript),
    answer("python", python),
    answer("java", `    boolean[][][] seen = new boolean[rows][columns][k + 1];
    Deque<int[]> queue = new ArrayDeque<>();
    for (int row = 0; row < rows; row++) if (grid[row].contains("S")) queue.add(new int[] {row, grid[row].indexOf("S"), 0, 0});
    int[][] moves = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
    while (!queue.isEmpty()) {
      int[] now = queue.poll();
      if (grid[now[0]].charAt(now[1]) == 'G') return now[3];
      for (int[] move : moves) {
        int r = now[0] + move[0], c = now[1] + move[1];
        if (r < 0 || r >= rows || c < 0 || c >= columns) continue;
        int pushes = now[2] + (grid[r].charAt(c) == '#' ? 1 : 0);
        if (pushes > k || seen[r][c][pushes]) continue;
        seen[r][c][pushes] = true;
        queue.add(new int[] {r, c, pushes, now[3] + 1});
      }
    }
    return -1;`),
    answer("c", `  static bool seen[200][200][4];
  static struct { int row, column, pushes, steps; } queue[160001];
  int first = 0, last = 0;
  for (int row = 0; row < rows; row++)
    for (int column = 0; column < columns; column++)
      if (grid[row][column] == 'S') {
        queue[last].row = row;
        queue[last++].column = column;
      }
  const int down[] = {-1, 1, 0, 0}, right[] = {0, 0, -1, 1};
  for (; first < last; first++) {
    if (grid[queue[first].row][queue[first].column] == 'G') return queue[first].steps;
    for (int move = 0; move < 4; move++) {
      int r = queue[first].row + down[move], c = queue[first].column + right[move];
      if (r < 0 || r >= rows || c < 0 || c >= columns) continue;
      int pushes = queue[first].pushes + (grid[r][c] == '#');
      if (pushes > k || seen[r][c][pushes]) continue;
      seen[r][c][pushes] = true;
      queue[last].row = r;
      queue[last].column = c;
      queue[last].pushes = pushes;
      queue[last++].steps = queue[first].steps + 1;
    }
  }
  return -1;`),
    answer("cpp", `  struct Situation { int row, column, pushes, steps; };
  vector<char> seen(rows * columns * (k + 1));
  queue<Situation> open;
  for (int row = 0; row < rows; row++) {
    size_t column = grid[row].find('S');
    if (column != string::npos) open.push({row, (int)column, 0, 0});
  }
  while (!open.empty()) {
    auto [row, column, used, steps] = open.front();
    open.pop();
    if (grid[row][column] == 'G') return steps;
    const int next[4][2] = {{row - 1, column}, {row + 1, column}, {row, column - 1}, {row, column + 1}};
    for (auto [r, c] : next) {
      if (r < 0 || r >= rows || c < 0 || c >= columns) continue;
      int pushes = used + (grid[r][c] == '#');
      if (pushes > k || seen[(r * columns + c) * (k + 1) + pushes]) continue;
      seen[(r * columns + c) * (k + 1) + pushes] = 1;
      open.push({r, c, pushes, steps + 1});
    }
  }
  return -1;`),
  ],
  wrong: [
    { mistake: "never pushes a shelf", ...answer("python", python.replace("pushes <= k and", `grid[r][c] != "#" and`)) },
    { mistake: "marks fields and forgets how many pushes are left", ...answer("python", python.replace("{(*start, 0)}", "{start}").replace("(r, c, pushes) not in seen", "(r, c) not in seen").replace("seen.add((r, c, pushes))", "seen.add((r, c))")) },
    { mistake: "pushes one shelf too many", ...answer("python", python.replace("pushes <= k", "pushes <= k + 1")) },
    { mistake: "moves across the corners too", ...answer("javascript", javascript.replace("[row, column + 1]]", "[row, column + 1], [row + 1, column + 1], [row - 1, column - 1]]")) },
    { mistake: "takes the last way and not the shortest", ...answer("python", python.replace("queue.popleft()", "queue.pop()")) },
    { mistake: "counts a push as an extra step", ...answer("python", python.replace("steps + 1))", "steps + 1 + (pushes - used)))")) },
  ],
  slow: [
    answer("c", `  for (int row = 0; row < rows; row++)
    for (int column = 0; column < columns; column++)
      if (grid[row][column] == 'S') return walk(row, column, k);
  return -1;`, ["// Return the smallest", `${everyWayInC}\n\n// Return the smallest`]),
    answer("cpp", `  vector<vector<char>> visited(rows, vector<char>(columns));
  auto walk = [&](auto& self, int row, int column, int left) -> int {
    if (row < 0 || row >= rows || column < 0 || column >= columns || visited[row][column]) return -1;
    if (grid[row][column] == 'G') return 0;
    if (grid[row][column] == '#' && left-- == 0) return -1;
    visited[row][column] = 1;
    int best = -1;
    for (int way : {self(self, row + 1, column, left), self(self, row, column + 1, left), self(self, row - 1, column, left), self(self, row, column - 1, left)})
      if (way >= 0 && (best < 0 || way + 1 < best)) best = way + 1;
    visited[row][column] = 0;
    return best;
  };
  for (int row = 0; row < rows; row++)
    if (grid[row].find('S') != string::npos) return walk(walk, row, grid[row].find('S'), k);
  return -1;`),
    answer("java", `    Main.grid = grid;
    visited = new boolean[rows][columns];
    for (int row = 0; row < rows; row++) if (grid[row].contains("S")) return walk(row, grid[row].indexOf("S"), k);
    return -1;`, ["class Main {", `class Main {
  static String[] grid;
  static boolean[][] visited;

  static int walk(int row, int column, int left) {
    if (row < 0 || row >= grid.length || column < 0 || column >= grid[0].length() || visited[row][column]) return -1;
    if (grid[row].charAt(column) == 'G') return 0;
    if (grid[row].charAt(column) == '#' && left-- == 0) return -1;
    visited[row][column] = true;
    int best = -1;
    int[] ways = {walk(row + 1, column, left), walk(row, column + 1, left), walk(row - 1, column, left), walk(row, column - 1, left)};
    for (int way : ways) if (way >= 0 && (best < 0 || way + 1 < best)) best = way + 1;
    visited[row][column] = false;
    return best;
  }
`]),
    answer("javascript", everyWayInJavaScript),
    answer("python", `    visited = set()

    def walk(row, column, left):
        if not (0 <= row < rows and 0 <= column < columns) or (row, column) in visited:
            return 10**9
        if grid[row][column] == "G":
            return 0
        if grid[row][column] == "#":
            left -= 1
        if left < 0:
            return 10**9
        visited.add((row, column))
        best = 1 + min(walk(row + 1, column, left), walk(row, column + 1, left), walk(row - 1, column, left), walk(row, column - 1, left))
        visited.remove((row, column))
        return best

    row = next(row for row, line in enumerate(grid) if "S" in line)
    best = walk(row, grid[row].index("S"), k)
    return best if best < 10**9 else -1`),
  ],
};
