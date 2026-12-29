import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

type Command = `put ${number} ${number}` | `get ${number}`;
interface Session {
  room: number;
  commands: Command[];
}

const raw = String.raw;

export const recentItemsCache = defineProblem<Session>({
  slug: "recent-items-cache",
  title: "Recent Items Cache",
  category: "data_structures",
  difficulty: "medium",
  minutes: 45,
  tags: ["linked lists", "maps", "speed"],
  summary: "Keep what was used last, and forget what nobody needs any more.",
  statement: [
    "Loading a page from the internet is slow. So a browser keeps some pages in its memory. This memory is small, and when it is full, the page that was not used for the longest time has to go. Such a memory is called a cache.",
    "Each page has a number, its key, and a size, its value. The cache is empty at the start and has room for a certain number of pages. Follow these commands:",
    "- `get 7` prints the value of the key 7. If the key is not in the cache, it prints `missing`.",
    "- `put 7 25` saves the value 25 for the key 7. If the key is there already, its value is replaced, and nothing has to go. If the key is new and the cache is full, the key that was not used for the longest time is removed first.",
    "A key is used by each `put`, and by each `get` that finds it.",
  ],
  given: [
    "The first line holds two whole numbers: `n`, the number of commands, and `room`, the number of keys that fit into the cache.",
    "Each of the next `n` lines holds one command.",
  ],
  wanted: ["Print one line for each `get`."],
  limits: [
    "There are 1 to 230,000 commands. 1 to 8,000 of them are `get`.",
    "`room` is between 1 and 90,000.",
    "Each key is between 1 and 100,000, and each value is between 1 and 99.",
    "Looking through the whole cache for each command is too slow for the longest lists.",
  ],
  hints: [
    "Two questions must be fast: where is this key? And which key was not used for the longest time?",
    "A map answers the first one. The second one needs an order: a used key moves to the end, so the oldest one is always at the front.",
    "In a normal list, moving a key means moving many others too. In a linked list in which each item knows the one before and the one after it, only a few arrows change.",
    "Some languages have this ready: `OrderedDict` in Python, `LinkedHashMap` in Java, and a `Map` in JavaScript remembers the order in which keys were added.",
    "In C, keys are small enough to use them as positions in an array. Then `before[key]` and `after[key]` are your linked list, and you need neither pointers nor a map.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`class Cache {
  constructor(room) {
    this.room = room;
    // Write your answer here
  }

  // Return the value, or null when the key is missing
  get(key) {
    // Write your answer here
    return null;
  }

  put(key, value) {
    // Write your answer here
  }
}

const [first, ...lines] = require("fs").readFileSync(0, "utf8").trim().split("\n");
const cache = new Cache(Number(first.split(" ")[1]));
const output = [];
for (const line of lines) {
  const [command, key, value] = line.split(" ");
  if (command === "put") cache.put(Number(key), Number(value));
  else output.push(cache.get(Number(key)) ?? "missing");
}
console.log(output.join("\n"));
`,
    python: raw`import sys


class Cache:
    def __init__(self, room):
        self.room = room
        # Write your answer here

    # Return the value, or None when the key is missing
    def get(self, key):
        pass  # Write your answer here

    def put(self, key, value):
        pass  # Write your answer here


# Faster than input() when the list is long
first, *lines = sys.stdin.read().splitlines()
cache = Cache(int(first.split()[1]))
for line in lines:
    command, *numbers = line.split()
    if command == "put":
        cache.put(int(numbers[0]), int(numbers[1]))
    else:
        value = cache.get(int(numbers[0]))
        print("missing" if value is None else value)
`,
    java: raw`import java.io.*;
import java.util.*;

class Cache {
  final int room;

  Cache(int room) {
    this.room = room;
    // Write your answer here
  }

  // Return the value, or null when the key is missing
  Integer get(int key) {
    // Write your answer here
    return null;
  }

  void put(int key, int value) {
    // Write your answer here
  }
}

class Main {
  public static void main(String[] args) throws IOException {
    // Faster than a Scanner when the list is long
    BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
    String[] first = in.readLine().split(" ");
    Cache cache = new Cache(Integer.parseInt(first[1]));
    StringBuilder output = new StringBuilder();
    for (int left = Integer.parseInt(first[0]); left > 0; left--) {
      String[] parts = in.readLine().split(" ");
      int key = Integer.parseInt(parts[1]);
      if (parts[0].equals("put")) {
        cache.put(key, Integer.parseInt(parts[2]));
        continue;
      }
      Integer value = cache.get(key);
      output.append(value == null ? "missing" : value).append("\n");
    }
    System.out.print(output);
  }
}
`,
    c: raw`#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// How many keys fit into the cache
int room;

// Return the value, or 0 when the key is missing
int get(int key) {
  // Write your answer here
  return 0;
}

void put(int key, int value) {
  // Write your answer here
}

int main(void) {
  int left, key, value;
  char command[4];
  scanf("%d %d", &left, &room);
  while (left-- > 0) {
    scanf("%3s %d", command, &key);
    if (strcmp(command, "put") == 0) {
      scanf("%d", &value);
      put(key, value);
      continue;
    }
    value = get(key);
    if (value == 0) printf("missing\n");
    else printf("%d\n", value);
  }
}
`,
    cpp: raw`#include <iostream>
#include <list>
#include <string>
#include <unordered_map>
using namespace std;

struct Cache {
  size_t room;

  // Return the value, or 0 when the key is missing
  int get(int key) {
    // Write your answer here
    return 0;
  }

  void put(int key, int value) {
    // Write your answer here
  }
};

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);
  int left, key, value;
  string command;
  Cache cache;
  cin >> left >> cache.room;
  while (left-- > 0) {
    cin >> command >> key;
    if (command == "put") {
      cin >> value;
      cache.put(key, value);
      continue;
    }
    value = cache.get(key);
    if (value == 0) cout << "missing\n";
    else cout << value << "\n";
  }
}
`,
  },
  examples: [
    {
      case: { room: 2, commands: ["put 1 10", "put 2 20", "get 1", "put 3 30", "get 2", "get 1"] },
      explanation: "Key 1 was used by the first `get`, so key 2 has to go when key 3 comes.",
    },
    {
      case: { room: 2, commands: ["put 1 10", "put 2 20", "put 1 11", "put 3 30", "get 1", "get 2"] },
      explanation: "The second `put` for key 1 replaces its value and uses the key. So again key 2 has to go.",
    },
    { case: { room: 1, commands: ["get 5", "put 5 50", "get 5"] }, explanation: "The first `get` finds nothing. It does not add the key either." },
  ],
  hidden: (random) => [
    { room: 1, commands: ["put 8 1", "put 9 2", "get 8", "get 9", "put 9 3", "get 9"] },
    { room: 3, commands: ["put 1 1", "put 2 2", "put 3 3", "get 9", "get 1", "get 2", "put 4 4", "get 3", "get 1", "put 5 5", "get 2", "get 4", "get 1"] },
    { room: 2, commands: ["put 4 40", "put 6 60", "put 6 61", "put 4 41", "put 7 70", "get 6", "get 4", "get 7"] },
    session(random, 60, 4, 8, 2),
    session(random, 600, 25, 40, 2),
    session(random, 5_000, 300, 500, 3),
    session(random, 5_000, 90_000, 5_000, 4),
    fullCache(random, 230_000, 90_000),
  ],
  write: ({ room, commands }) => `${commands.length} ${room}\n${commands.join("\n")}\n`,
  solve({ room, commands }) {
    // A map gives its keys in the order in which they were added.
    const cache = new Map<string, string>();
    const lines: string[] = [];
    for (const command of commands) {
      const [kind, key = "", value] = command.split(" ");
      const known = cache.get(key);
      cache.delete(key);
      if (kind === "get") {
        lines.push(known ?? "missing");
        if (known !== undefined) cache.set(key, known);
        continue;
      }
      if (cache.size === room) cache.delete(cache.keys().next().value!);
      cache.set(key, value!);
    }
    return `${lines.join("\n")}\n`;
  },
});

/**
 * Fills the cache first. Then it mostly uses the key that was not used for the longest time, and sometimes a new one.
 * One in three commands uses one of the newest keys instead, because some slow answers look at the oldest ones first.
 */
function fullCache(random: Random, count: number, room: number): Session {
  const keys = random.shuffle(Array.from({ length: 100_000 }, (_, index) => index + 1));
  const [inside, fresh] = [keys.slice(0, room), keys.slice(room)];
  const commands: Command[] = inside.map((key): Command => `put ${key} ${random.between(1, 9)}`);
  for (let oldest = 0; commands.length < count; oldest = (oldest + 1) % room) {
    if (random.between(1, 2) === 1) commands.push(`put ${inside.at(oldest - random.between(1, 100))!} ${random.between(1, 9)}`);
    const kind = random.between(1, 40);
    // The new key takes the place of the oldest one, which is gone from then on.
    if (kind === 1) {
      commands.push(`put ${fresh.at(-1)!} ${random.between(1, 9)}`, `get ${inside[oldest]!}`);
      inside[oldest] = fresh.pop()!;
    } else commands.push(kind <= 3 ? `get ${inside[oldest]!}` : `put ${inside[oldest]!} ${random.between(1, 9)}`);
  }
  return { room, commands: [...commands.slice(0, count - 1), `get ${inside[0]!}`] };
}

/** One of so many commands is a `get`, and the last one too. */
function session(random: Random, count: number, room: number, keys: number, oneIn: number): Session {
  const commands = Array.from({ length: count }, (_, index): Command => {
    const key = random.between(1, keys);
    return random.between(1, oneIn) === 1 || index === count - 1 ? `get ${key}` : `put ${key} ${random.between(1, 99)}`;
  });
  return { room, commands };
}
