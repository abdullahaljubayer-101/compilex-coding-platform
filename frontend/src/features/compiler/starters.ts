import type { Language } from "@compilex/shared";

/** Small programs that read one line, so that the box for the input explains itself. */
export const starters: Record<Language, string> = {
  javascript: `const name = require("fs").readFileSync(0, "utf8").trim();
console.log(\`Hello, \${name}!\`);
`,
  python: `name = input()
print(f"Hello, {name}!")
`,
  java: `import java.util.*;

class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    System.out.println("Hello, " + in.nextLine() + "!");
  }
}
`,
  c: `#include <stdio.h>

int main(void) {
  char name[100];
  scanf("%99[^\\n]", name);
  printf("Hello, %s!\\n", name);
}
`,
  cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
  string name;
  getline(cin, name);
  cout << "Hello, " << name << "!" << endl;
}
`,
};

export const starterInput = "CompileX";
