import { wordSearchTree } from "../../../content/problems/word-search-tree.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

const javascript = (start: string, add: string, remove: string, count: string): Answer =>
  complete(wordSearchTree, "javascript", ...[start, add, remove].map((by): [string, string] => ["// Write your answer here", by]), ["// Write your answer here\n    return -1;", count]);

const python = (start: string, add: string, remove: string, count: string): Answer =>
  complete(wordSearchTree, "python", ...[start, add, remove].map((by): [string, string] => ["pass  # Write your answer here", by]), ["# Write your answer here\n        return -1", count]);

const java = (fields: string, add: string, remove: string, count: string): Answer =>
  complete(wordSearchTree, "java", ["class Names {", `class Names {\n${fields}`], ["// Write your answer here", add], ["// Write your answer here", remove], ["// Write your answer here\n    return -1;", count]);

const c = (before: string, add: string, remove: string, count: string): Answer =>
  complete(wordSearchTree, "c", ["void add(", `${before}\nvoid add(`], ["// Write your answer here", add], ["// Write your answer here", remove], ["// Write your answer here\n  return -1;", count]);

const cpp = (before: string, fields: string, add: string, remove: string, count: string): Answer =>
  complete(wordSearchTree, "cpp", ["struct Names {", `${before}\nstruct Names {\n${fields}`], ["// Write your answer here", add], ["// Write your answer here", remove], ["// Write your answer here\n    return -1;", count]);

const pythonTree = {
  start: "self.root = {\"names\": 0, \"ends\": False}",
  add: `if self.has(name):
            return
        place = self.root
        for letter in name:
            place = place.setdefault(letter, {"names": 0, "ends": False})
            place["names"] += 1
        place["ends"] = True`,
  remove: `if not self.has(name):
            return
        place = self.root
        for letter in name:
            place = place[letter]
            place["names"] -= 1
        place["ends"] = False`,
  count: `place = self.find(start)
        return place["names"] if place else 0

    def find(self, text):
        place = self.root
        for letter in text:
            place = place.get(letter)
            if place is None:
                return None
        return place

    def has(self, name):
        place = self.find(name)
        return place is not None and place["ends"]`,
};
const pythonWith = (change: Partial<typeof pythonTree>) => {
  const { start, add, remove, count } = { ...pythonTree, ...change };
  return python(start, add, remove, count);
};

const inOneList = {
  c: c(
    "static char names[70001][21];\nstatic int used;\n\nint find(const char *name) {\n  for (int i = 0; i < used; i++) {\n    if (strcmp(names[i], name) == 0) return i;\n  }\n  return -1;\n}\n",
    "if (find(name) < 0) strcpy(names[used++], name);",
    "int place = find(name);\n  if (place >= 0 && place != --used) strcpy(names[place], names[used]);",
    "int total = 0, length = strlen(start);\n  for (int i = 0; i < used; i++) total += strncmp(names[i], start, length) == 0;\n  return total;",
  ),
  // Finds a name fast, but still looks at all of them to count.
  cpp: cpp("#include <unordered_set>", "  unordered_set<string> names;\n", "names.insert(name);", "names.erase(name);", "int total = 0;\n    for (const string &name : names) total += name.compare(0, start.size(), start) == 0;\n    return total;"),
};

export const wordSearchTreeAnswers: Answers = {
  right: [
    javascript(
      "this.names = new Set();\n    this.counts = new Map();",
      "if (this.names.has(name)) return;\n    this.names.add(name);\n    this.change(name, 1);",
      "if (this.names.delete(name)) this.change(name, -1);",
      `return this.counts.get(start) ?? 0;
  }

  change(name, by) {
    for (let length = 1; length <= name.length; length++) {
      const start = name.slice(0, length);
      this.counts.set(start, (this.counts.get(start) ?? 0) + by);
    }`,
    ),
    pythonWith({}),
    java(
      "  static class Place {\n    final Place[] next = new Place[26];\n    int names;\n    boolean ends;\n  }\n\n  final Place root = new Place();\n",
      `if (has(name)) return;
    Place place = root;
    for (char letter : name.toCharArray()) {
      if (place.next[letter - 'a'] == null) place.next[letter - 'a'] = new Place();
      place = place.next[letter - 'a'];
      place.names++;
    }
    place.ends = true;`,
      `if (!has(name)) return;
    Place place = root;
    for (char letter : name.toCharArray()) {
      place = place.next[letter - 'a'];
      place.names--;
    }
    place.ends = false;`,
      `Place place = find(start);
    return place == null ? 0 : place.names;
  }

  Place find(String text) {
    Place place = root;
    for (int i = 0; i < text.length() && place != null; i++) place = place.next[text.charAt(i) - 'a'];
    return place;
  }

  boolean has(String name) {
    Place place = find(name);
    return place != null && place.ends;`,
    ),
    c(
      `// 70,000 names with 20 letters need at most 1,400,000 places and the root
static int next_place[1400001][26], names[1400001], used = 1;
static char ends[1400001];

int find(const char *text) {
  int place = 0;
  for (; *text; text++) {
    place = next_place[place][*text - 'a'];
    if (place == 0) return 0;
  }
  return place;
}
`,
      `if (ends[find(name)]) return;
  int place = 0;
  for (; *name; name++) {
    int *next = &next_place[place][*name - 'a'];
    if (*next == 0) *next = used++;
    place = *next;
    names[place]++;
  }
  ends[place] = 1;`,
      `if (!ends[find(name)]) return;
  int place = 0;
  for (; *name; name++) {
    place = next_place[place][*name - 'a'];
    names[place]--;
  }
  ends[place] = 0;`,
      "return names[find(start)];",
    ),
    // A map that holds a count for each start, without a tree.
    cpp(
      "#include <unordered_map>\n#include <unordered_set>",
      `  unordered_set<string> names;
  unordered_map<string, int> counts;

  void change(const string &name, int by) {
    for (size_t length = 1; length <= name.size(); length++) counts[name.substr(0, length)] += by;
  }

`,
      "if (names.insert(name).second) change(name, 1);",
      "if (names.erase(name)) change(name, -1);",
      "auto place = counts.find(start);\n    return place == counts.end() ? 0 : place->second;",
    ),
  ],
  wrong: [
    { mistake: "counts a name again when it is there already", ...pythonWith({ add: pythonTree.add.replace("if self.has(name):\n            return\n        ", "") }) },
    { mistake: "removes a name that only longer names go through", ...pythonWith({ remove: pythonTree.remove.replace("not self.has(name)", "not self.find(name)") }) },
    { mistake: "takes the longer names away too", ...javascript("this.names = new Set();", "this.names.add(name);", "for (const other of this.names) if (other.startsWith(name)) this.names.delete(other);", "return [...this.names].filter((name) => name.startsWith(start)).length;") },
    { mistake: "does not count the name itself", ...javascript("this.names = new Set();", "this.names.add(name);", "this.names.delete(name);", "return [...this.names].filter((name) => name.startsWith(start) && name !== start).length;") },
    { mistake: "looks for the letters anywhere in the name", ...javascript("this.names = new Set();", "this.names.add(name);", "this.names.delete(name);", "return [...this.names].filter((name) => name.includes(start)).length;") },
  ],
  slow: [
    inOneList.c,
    inOneList.cpp,
    // Finds the first name fast, but walks over all that fit.
    cpp("#include <iterator>\n#include <set>", "  set<string> names;\n", "names.insert(name);", "names.erase(name);", "return distance(names.lower_bound(start), names.lower_bound(start + \"~\"));"),
    java("  final Set<String> names = new HashSet<>();\n", "names.add(name);", "names.remove(name);", "int total = 0;\n    for (String name : names) if (name.startsWith(start)) total++;\n    return total;"),
    javascript("this.names = new Set();", "this.names.add(name);", "this.names.delete(name);", "let total = 0;\n    for (const name of this.names) if (name.startsWith(start)) total++;\n    return total;"),
    python("self.names = set()", "self.names.add(name)", "self.names.discard(name)", "return sum(name.startswith(start) for name in self.names)"),
  ],
};
