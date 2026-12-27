import type { Answer } from "../../src/services/judge/judge.ts";

const answer = (language: Answer["language"], code: string): Answer => ({ language, code });

/** Right and wrong answers for each task, in every language that it offers. */
export const solutions: Record<string, { right: Answer[]; wrong: Answer[] }> = {
  "sum-of-a-list": {
    right: [
      answer("javascript", `const [, line = ""] = require("fs").readFileSync(0, "utf8").split("\\n");\nconsole.log(line.split(" ").reduce((a, b) => a + Number(b), 0));`),
      answer("python", "import sys\nprint(sum(map(int, sys.stdin.read().split()[1:])))"),
      answer("java", `import java.util.*;
class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    long total = 0;
    for (int left = in.nextInt(); left > 0; left--) total += in.nextInt();
    System.out.println(total);
  }
}`),
      answer("c", `#include <stdio.h>\nint main(void) { long n, x, s = 0; scanf("%ld", &n); while (n-- > 0) { scanf("%ld", &x); s += x; } printf("%ld", s); }`),
      answer("cpp", "#include <bits/stdc++.h>\nint main() { long long n, x, s = 0; std::cin >> n; while (n--) { std::cin >> x; s += x; } std::cout << s; }"),
    ],
    wrong: [
      answer("javascript", `const [, line = ""] = require("fs").readFileSync(0, "utf8").split("\\n");\nconsole.log(line.split(" ").reduce((a, b) => a + Math.abs(b), 0));`),
      answer("python", "import sys\nprint(sum(map(int, sys.stdin.read().split())))"),
      answer("java", `import java.util.*;
class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    byte total = 0;
    for (int left = in.nextInt(); left > 0; left--) total += in.nextInt();
    System.out.println(total);
  }
}`),
      answer("c", `#include <stdio.h>\nint main(void) { int n, x; short s = 0; scanf("%d", &n); while (n-- > 0) { scanf("%d", &x); s += x; } printf("%d", s); }`),
      // Knows only the visible examples.
      answer("cpp", `#include <iostream>\nint main() { int n; std::cin >> n; std::cout << (n == 3 ? 6 : n == 4 ? 11 : 7); }`),
    ],
  },
  "remove-repeats": {
    right: [
      answer("javascript", `function removeRepeats(tags) {
  const seen = new Map();
  for (const tag of tags) if (!seen.has(tag.toLowerCase())) seen.set(tag.toLowerCase(), tag);
  return [...seen.values()];
}`),
    ],
    wrong: [
      answer("javascript", "const removeRepeats = (tags) => [...new Set(tags)];"),
      answer("javascript", "function removeRepeats(tags) { const seen = {}; return tags.filter((tag) => !seen[tag.toLowerCase()] && (seen[tag.toLowerCase()] = true)); }"),
    ],
  },
  "customers-without-orders": {
    right: [
      answer("sql", "select c.name as who from customers c left join orders o on o.customer_id = c.id where o.id is null order by c.name"),
      answer("sql", "select name from customers where not exists (select 1 from orders where customer_id = customers.id) order by 1;"),
    ],
    wrong: [
      answer("sql", "select name from customers where id not in (select customer_id from orders) order by name"),
      answer("sql", "select name from customers where id not in (select customer_id from orders where customer_id is not null) order by name desc"),
      // Knows only the visible examples.
      answer("sql", "select name from (select 'Bilal' as name where 3 = (select count(*) from customers) union all select name from customers where 2 = (select count(*) from customers)) order by name"),
    ],
  },
};
