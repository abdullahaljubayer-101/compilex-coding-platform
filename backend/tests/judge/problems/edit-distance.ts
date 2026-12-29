import { editDistance } from "../../../content/problems/edit-distance.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

const answer = (language: Answer["language"], body: string, ...more: [string, string][]) => {
  const [indent, comment, end] = language === "python" ? ["    ", "#", ""] : [language === "java" ? "    " : "  ", "//", ";"];
  return complete(editDistance, language, [`${indent}${comment} Write your answer here\n${indent}return -1${end}`, body], ...more);
};

const python = `    row = [count * add for count in range(len(new) + 1)]
    for letter in old:
        above = row
        row = [above[0] + remove]
        for j, wanted in enumerate(new):
            if letter == wanted:
                row.append(above[j])
            else:
                row.append(min(above[j] + replace, above[j + 1] + remove, row[j] + add))
    return row[-1]`;

const javascript = `  const table = Array.from({ length: from.length + 1 }, () => new Array(to.length + 1).fill(0));
  for (let i = 0; i <= from.length; i++) {
    for (let j = 0; j <= to.length; j++) {
      if (i === 0) table[i][j] = j * add;
      else if (j === 0) table[i][j] = i * remove;
      else if (from[i - 1] === to[j - 1]) table[i][j] = table[i - 1][j - 1];
      else table[i][j] = Math.min(table[i - 1][j] + remove, table[i][j - 1] + add, table[i - 1][j - 1] + replace);
    }
  }
  return table[from.length][to.length];`;

export const editDistanceAnswers: Answers = {
  right: [
    answer("javascript", javascript),
    answer("python", python),
    answer("java", `    int[][] table = new int[from.length() + 1][to.length() + 1];
    for (int i = 0; i <= from.length(); i++) {
      for (int j = 0; j <= to.length(); j++) {
        if (i == 0) table[i][j] = j * add;
        else if (j == 0) table[i][j] = i * remove;
        else if (from.charAt(i - 1) == to.charAt(j - 1)) table[i][j] = table[i - 1][j - 1];
        else table[i][j] = Math.min(table[i - 1][j - 1] + replace, Math.min(table[i - 1][j] + remove, table[i][j - 1] + add));
      }
    }
    return table[from.length()][to.length()];`),
    answer("c", `  static int table[1001][1001];
  int n = strlen(from), m = strlen(to);
  for (int i = 0; i <= n; i++) {
    for (int j = 0; j <= m; j++) {
      if (i == 0 || j == 0) {
        table[i][j] = i * remove + j * add;
        continue;
      }
      int best = table[i - 1][j - 1] + (from[i - 1] == to[j - 1] ? 0 : replace);
      if (table[i - 1][j] + remove < best) best = table[i - 1][j] + remove;
      if (table[i][j - 1] + add < best) best = table[i][j - 1] + add;
      table[i][j] = best;
    }
  }
  return table[n][m];`),
    answer("cpp", `  vector<int> row(to.size() + 1);
  for (size_t j = 0; j <= to.size(); j++) row[j] = j * add;
  for (char old : from) {
    int corner = row[0];
    row[0] += remove;
    for (size_t j = 1; j <= to.size(); j++) {
      int best = min({corner + (old == to[j - 1] ? 0 : replace), row[j] + remove, row[j - 1] + add});
      corner = row[j];
      row[j] = best;
    }
  }
  return row.back();`),
  ],
  wrong: [
    { mistake: "compares the words place by place", ...answer("python", `    same = min(len(old), len(new))
    price = sum(replace for a, b in zip(old, new) if a != b)
    return price + (len(old) - same) * remove + (len(new) - same) * add`) },
    { mistake: "mixes up adding and removing", ...answer("python", python.replace("above[j + 1] + remove, row[j] + add", "above[j + 1] + add, row[j] + remove").replace("count * add", "count * remove").replace("above[0] + remove", "above[0] + add")) },
    { mistake: "counts the changes and forgets their prices", ...answer("javascript", `  add = remove = replace = 1;\n${javascript}`) },
    { mistake: "always replaces when letters are different", ...answer("javascript", javascript.replace("Math.min(table[i - 1][j] + remove, table[i][j - 1] + add, table[i - 1][j - 1] + replace)", "table[i - 1][j - 1] + replace")) },
    { mistake: "never replaces", ...answer("python", python.replace("above[j] + replace, ", "")) },
    { mistake: "fills the edges of the table with 0", ...answer("javascript", javascript.replace("j * add", "0").replace("i * remove", "0")) },
  ],
  slow: [
    answer("python", `    if not old:
        return len(new) * add
    if not new:
        return len(old) * remove
    if old[-1] == new[-1]:
        return lowest_price(old[:-1], new[:-1], add, remove, replace)
    return min(
        lowest_price(old[:-1], new, add, remove, replace) + remove,
        lowest_price(old, new[:-1], add, remove, replace) + add,
        lowest_price(old[:-1], new[:-1], add, remove, replace) + replace,
    )`),
    answer("javascript", `  if (from === "") return to.length * add;
  if (to === "") return from.length * remove;
  const [a, b] = [from.slice(0, -1), to.slice(0, -1)];
  if (from.at(-1) === to.at(-1)) return lowestPrice(a, b, add, remove, replace);
  return Math.min(
    lowestPrice(a, to, add, remove, replace) + remove,
    lowestPrice(from, b, add, remove, replace) + add,
    lowestPrice(a, b, add, remove, replace) + replace,
  );`),
    answer("java", `    if (from.isEmpty()) return to.length() * add;
    if (to.isEmpty()) return from.length() * remove;
    String a = from.substring(1), b = to.substring(1);
    int best = lowestPrice(a, b, add, remove, replace);
    if (from.charAt(0) == to.charAt(0)) return best;
    best = Math.min(best + replace, lowestPrice(a, to, add, remove, replace) + remove);
    return Math.min(best, lowestPrice(from, b, add, remove, replace) + add);`),
    ...(["c", "cpp"] as const).map((language) => {
      const [name, end] = language === "c" ? ["lowest_price", "*from == '\\0'"] : ["lowest", "*from == '\\0'"];
      const body = `  if (${end}) return strlen(to) * add;
  if (*to == '\\0') return strlen(from) * remove;
  int best = ${name}(from + 1, to + 1, add, remove, replace);
  if (*from == *to) return best;
  int other = ${name}(from + 1, to, add, remove, replace) + remove;
  best = best + replace < other ? best + replace : other;
  other = ${name}(from, to + 1, add, remove, replace) + add;
  return best < other ? best : other;`;
      if (language === "c") return answer("c", body);
      return answer("cpp", "  return lowest(from.c_str(), to.c_str(), add, remove, replace);", [
        "int lowestPrice(",
        `#include <cstring>\n\nint lowest(const char* from, const char* to, int add, int remove, int replace) {\n${body}\n}\n\nint lowestPrice(`,
      ]);
    }),
  ],
};
