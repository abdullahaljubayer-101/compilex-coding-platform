import type { Language } from "@compilex/shared";

interface Examples {
  /** Adds two numbers. */
  right: string;
  /** Subtracts them. */
  wrong: string;
  compileError: { code: string; says: RegExp };
  crash: { code: string; says: RegExp };
  endless: string;
  /** Asks for more and more memory and uses it. */
  hungry: string;
  /** Prints without an end. */
  loud: string;
}

/** The same small programs in every language, for the tests of every runner. */
export const examples: Record<Language, Examples> = {
  javascript: {
    right: `const [a, b] = require("fs").readFileSync(0, "utf8").split(" ").map(Number);\nconsole.log(a + b);`,
    wrong: `const [a, b] = require("fs").readFileSync(0, "utf8").split(" ").map(Number);\nconsole.log(a - b);`,
    compileError: { code: "const total = ;", says: /main\.js:1[\s\S]*SyntaxError/ },
    crash: { code: "null.name;", says: /TypeError: Cannot read properties of null/ },
    endless: "while (true) {}",
    hungry: "const all = []; while (true) all.push(new Array(100000).fill(1.5));",
    loud: `while (true) require("fs").writeSync(1, "a".repeat(1000));`,
  },
  python: {
    right: "a, b = map(int, input().split())\nprint(a + b)",
    wrong: "a, b = map(int, input().split())\nprint(a - b)",
    compileError: { code: "def add(a, b)\n    return a + b", says: /main\.py", line 1[\s\S]*SyntaxError/ },
    crash: { code: "print([1, 2][5])", says: /IndexError: list index out of range/ },
    endless: "while True: pass",
    hungry: "all = []\nwhile True: all.append(bytearray(b'x' * 1_000_000))",
    loud: "while True: print('a' * 1000)",
  },
  java: {
    right: `import java.util.*;
public class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    System.out.println(in.nextInt() + in.nextInt());
  }
}`,
    wrong: `import java.util.*;
class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    System.out.println(in.nextInt() - in.nextInt());
  }
}`,
    compileError: {
      code: `class Main { public static void main(String[] args) { int total = "text"; } }`,
      says: /Main\.java:1: error: incompatible types/,
    },
    crash: {
      code: `class Main { public static void main(String[] args) { throw new IllegalStateException("stop"); } }`,
      says: /IllegalStateException: stop/,
    },
    endless: "class Main { public static void main(String[] args) { while (true) {} } }",
    hungry: `import java.util.*;
class Main { public static void main(String[] args) { var all = new ArrayList<long[]>(); while (true) all.add(new long[100_000]); } }`,
    loud: `class Main { public static void main(String[] args) { while (true) System.out.println("a".repeat(1000)); } }`,
  },
  c: {
    right: `#include <stdio.h>\nint main(void) { int a, b; scanf("%d %d", &a, &b); printf("%d\\n", a + b); }`,
    wrong: `#include <stdio.h>\nint main(void) { int a, b; scanf("%d %d", &a, &b); printf("%d\\n", a - b); }`,
    compileError: { code: "int main(void) { return total; }", says: /main\.c:1:25: error: .total. undeclared/ },
    crash: { code: "int main(void) { int *nothing = 0; *(volatile int *)nothing = 1; }", says: /^$/ },
    endless: "int main(void) { for (volatile int i = 0;; i++); }",
    hungry: `#include <stdlib.h>\n#include <string.h>\nint main(void) { for (;;) { char *part = malloc(1000000); if (part) memset(part, 1, 1000000); } }`,
    loud: `#include <stdio.h>\nint main(void) { for (;;) puts("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"); }`,
  },
  cpp: {
    right: "#include <bits/stdc++.h>\nusing namespace std;\nint main() { int a, b; cin >> a >> b; cout << a + b << endl; }",
    wrong: "#include <iostream>\nint main() { int a, b; std::cin >> a >> b; std::cout << a - b << std::endl; }",
    compileError: { code: "int main() { return total; }", says: /main\.cpp:1:21: error: .total. was not declared/ },
    crash: {
      code: `#include <stdexcept>\nint main() { throw std::runtime_error("stop"); }`,
      says: /terminate called[\s\S]*stop/,
    },
    endless: "int main() { for (volatile int i = 0;; i = i + 1); }",
    hungry: "#include <vector>\nint main() { std::vector<std::vector<char>> all; for (;;) all.emplace_back(1000000, 'x'); }",
    loud: `#include <iostream>\nint main() { for (;;) std::cout << "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" << std::endl; }`,
  },
};
