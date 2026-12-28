import { recentItemsCache } from "../../../content/problems/recent-items-cache.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

const complete3 = (language: Answer["language"], start: string, get: string, put: string) =>
  complete(recentItemsCache, language, ...changesFor(language, start, get, put));

/** The places in the starter code: what belongs to the cache, `get` and `put`. */
function changesFor(language: Answer["language"], start: string, get: string, put: string): [string, string][] {
  switch (language) {
    case "python":
      return [["# Write your answer here", start], ["pass  # Write your answer here", get], ["pass  # Write your answer here", put]];
    case "javascript":
      return [["// Write your answer here", start], ["// Write your answer here\n    return null;", get], ["// Write your answer here", put]];
    case "java":
      return [["  final int room;", `  final int room;\n${start}`], ["\n    // Write your answer here\n", "\n"], ["// Write your answer here\n    return null;", get], ["// Write your answer here", put]];
    case "c":
      return [["int room;", `int room;\n${start}`], ["// Write your answer here\n  return 0;", get], ["// Write your answer here", put]];
    default:
      return [["  size_t room;", `  size_t room;\n${start}`], ["// Write your answer here\n    return 0;", get], ["// Write your answer here", put]];
  }
}

const python = [
  "self.items = OrderedDict()",
  `if key not in self.items:
            return None
        self.items.move_to_end(key)
        return self.items[key]`,
  `if key not in self.items and len(self.items) == self.room:
            self.items.popitem(last=False)
        self.items[key] = value
        self.items.move_to_end(key)`,
] as const;

const inPython = (...[start, get, put]: readonly [string, string, string]): Answer => {
  const { language, code } = complete3("python", start, get, put);
  return { language, code: code.replace("import sys\n", "import sys\nfrom collections import OrderedDict\n") };
};

const javascript = [
  "this.items = new Map();",
  `const value = this.items.get(key);
    if (value === undefined) return null;
    this.items.delete(key);
    this.items.set(key, value);
    return value;`,
  `if (!this.items.delete(key) && this.items.size === this.room) this.items.delete(this.items.keys().next().value);
    this.items.set(key, value);`,
] as const;

/** A list in which the last used key is the first one. Finding and moving a key takes longer the more keys there are. */
const slowInC = `int keys[70000], values[70000], count = 0;

int find(int key) {
  for (int i = 0; i < count; i++) if (keys[i] == key) return i;
  return -1;
}

void use(int place) {
  int key = keys[place], value = values[place];
  for (int i = place; i > 0; i--) {
    keys[i] = keys[i - 1];
    values[i] = values[i - 1];
  }
  keys[0] = key;
  values[0] = value;
}`;

export const recentItemsCacheAnswers: Answers = {
  right: [
    complete3("javascript", ...javascript),
    inPython(...python),
    complete3("java", `  final LinkedHashMap<Integer, Integer> items = new LinkedHashMap<>(16, 0.75f, true) {
    protected boolean removeEldestEntry(Map.Entry<Integer, Integer> eldest) {
      return size() > room;
    }
  };`, "return items.get(key);", "items.put(key, value);"),
    complete3("c", `int values[100001], before[100001], after[100001], count = 0;

// The key 0 does not exist, so it can be the start and the end of the ring.
void take_out(int key) {
  after[before[key]] = after[key];
  before[after[key]] = before[key];
}

void add_last(int key) {
  before[key] = before[0];
  after[key] = 0;
  after[before[0]] = key;
  before[0] = key;
}`, `if (values[key] == 0) return 0;
  take_out(key);
  add_last(key);
  return values[key];`, `if (values[key] != 0) {
    take_out(key);
  } else if (count == room) {
    values[after[0]] = 0;
    take_out(after[0]);
  } else {
    count++;
  }
  add_last(key);
  values[key] = value;`),
    complete3("cpp", `  list<pair<int, int>> items;
  unordered_map<int, list<pair<int, int>>::iterator> places;`, `auto place = places.find(key);
    if (place == places.end()) return 0;
    items.splice(items.end(), items, place->second);
    return place->second->second;`, `if (get(key) != 0) {
      places[key]->second = value;
      return;
    }
    if (items.size() == room) {
      places.erase(items.front().first);
      items.pop_front();
    }
    items.push_back({key, value});
    places[key] = prev(items.end());`),
  ],
  wrong: [
    { mistake: "forgets that get uses a key", ...inPython(python[0], "return self.items.get(key)", python[2]) },
    { mistake: "forgets that put uses a key that is there already", ...inPython(python[0], python[1], python[2].replace(/\n.*move_to_end\(key\)$/, "")) },
    { mistake: "removes a key although nothing new comes", ...inPython(python[0], python[1], python[2].replace("key not in self.items and ", "")) },
    { mistake: "removes the newest key", ...inPython(python[0], python[1], python[2].replace("last=False", "last=True")) },
    { mistake: "keeps one key too many", ...complete3("javascript", javascript[0], javascript[1], javascript[2].replace("=== this.room", "> this.room")) },
    { mistake: "never removes anything", ...complete3("javascript", javascript[0], javascript[1], "this.items.set(key, value);") },
  ],
  slow: [
    complete3("c", slowInC, `int place = find(key);
  if (place < 0) return 0;
  use(place);
  return values[0];`, `int place = find(key);
  if (place < 0) {
    if (count < room) count++;
    place = count - 1;
    keys[place] = key;
  }
  use(place);
  values[0] = value;`),
    complete3("cpp", "  list<pair<int, int>> items;", `for (auto item = items.begin(); item != items.end(); item++) {
      if (item->first != key) continue;
      items.splice(items.begin(), items, item);
      return items.front().second;
    }
    return 0;`, `if (get(key) == 0) {
      if (items.size() == room) items.pop_back();
      items.push_front({key, value});
    }
    items.front().second = value;`),
    complete3("java", "  final LinkedList<int[]> items = new LinkedList<>();", `for (Iterator<int[]> all = items.iterator(); all.hasNext(); ) {
      int[] item = all.next();
      if (item[0] != key) continue;
      all.remove();
      items.addFirst(item);
      return item[1];
    }
    return null;`, `if (get(key) == null) {
      if (items.size() == room) items.removeLast();
      items.addFirst(new int[] {key, value});
    }
    items.getFirst()[1] = value;`),
    complete3("javascript", "this.items = [];", `const place = this.items.findIndex((item) => item.key === key);
    if (place < 0) return null;
    const [item] = this.items.splice(place, 1);
    this.items.push(item);
    return item.value;`, `if (this.get(key) === null) {
      if (this.items.length === this.room) this.items.shift();
      this.items.push({ key });
    }
    this.items.at(-1).value = value;`),
    complete3("python", "self.items = {}\n        self.order = []", `if key not in self.items:
            return None
        self.order.remove(key)
        self.order.append(key)
        return self.items[key]`, `if key in self.items:
            self.order.remove(key)
        elif len(self.items) == self.room:
            del self.items[self.order.pop(0)]
        self.order.append(key)
        self.items[key] = value`),
  ],
};
