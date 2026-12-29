import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

type Command = `front ${number}` | `back ${number}` | `remove ${number}` | "reverse";

const raw = String.raw;

export const linkedList = defineProblem<Command[]>({
  slug: "linked-list",
  title: "Linked List",
  category: "data_structures",
  difficulty: "easy",
  minutes: 25,
  tags: ["linked lists", "pointers"],
  summary: "Build a train from wagons that only know the next one.",
  statement: [
    "A train is a good picture of a linked list: each wagon knows only the wagon behind it. The train itself knows only its first wagon.",
    "Your train is empty at the start. Follow these commands:",
    "- `front 7` puts a new wagon with the number 7 before all others.",
    "- `back 7` puts a new wagon with the number 7 behind all others.",
    "- `remove 7` takes out the first wagon with the number 7. If there is none, nothing happens.",
    "- `reverse` turns the order of all wagons around.",
    "The code to begin with has a wagon and a train already. A normal list would give the same result, but with the wagons you learn how a list works inside.",
  ],
  given: ["The first line holds `n`, the number of commands.", "Each of the next `n` lines holds one command."],
  wanted: ["Print the numbers of the wagons from the first to the last, with spaces between them. Print `empty` when there is no wagon left."],
  limits: ["There are 1 to 1,000 commands.", "Each number is between 1 and 1,000,000.", "Several wagons can have the same number."],
  hints: [
    "Draw the train on paper, with an arrow from each wagon to the next one. Every command only changes one or two arrows.",
    "For `back` and `remove`, walk from wagon to wagon until you reach the place. An empty train and the first wagon need extra care.",
    "For `remove`, stop one wagon earlier: its arrow must jump over the wagon that leaves.",
    "For `reverse`, walk along the train and turn each arrow around. Remember the next wagon before you change an arrow, or you lose the rest of the train.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`class Wagon {
  constructor(number, next = null) {
    this.number = number;
    this.next = next;
  }
}

class Train {
  first = null;

  front(number) {
    // Write your answer here
  }

  back(number) {
    // Write your answer here
  }

  remove(number) {
    // Write your answer here
  }

  reverse() {
    // Write your answer here
  }
}

const [, ...lines] = require("fs").readFileSync(0, "utf8").trim().split("\n");
const train = new Train();
for (const line of lines) {
  const [command, number] = line.split(" ");
  train[command](Number(number));
}

const numbers = [];
for (let wagon = train.first; wagon !== null; wagon = wagon.next) numbers.push(wagon.number);
console.log(numbers.join(" ") || "empty");
`,
    python: raw`class Wagon:
    def __init__(self, number, next=None):
        self.number = number
        self.next = next


class Train:
    def __init__(self):
        self.first = None

    def front(self, number):
        pass  # Write your answer here

    def back(self, number):
        pass  # Write your answer here

    def remove(self, number):
        pass  # Write your answer here

    def reverse(self):
        pass  # Write your answer here


train = Train()
for _ in range(int(input())):
    command, *number = input().split()
    getattr(train, command)(*map(int, number))

numbers = []
wagon = train.first
while wagon is not None:
    numbers.append(wagon.number)
    wagon = wagon.next
print(*numbers) if numbers else print("empty")
`,
    java: raw`import java.util.*;

class Wagon {
  int number;
  Wagon next;

  Wagon(int number, Wagon next) {
    this.number = number;
    this.next = next;
  }
}

class Train {
  Wagon first = null;

  void front(int number) {
    // Write your answer here
  }

  void back(int number) {
    // Write your answer here
  }

  void remove(int number) {
    // Write your answer here
  }

  void reverse() {
    // Write your answer here
  }
}

class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    Train train = new Train();
    for (int left = in.nextInt(); left > 0; left--) {
      switch (in.next()) {
        case "front" -> train.front(in.nextInt());
        case "back" -> train.back(in.nextInt());
        case "remove" -> train.remove(in.nextInt());
        default -> train.reverse();
      }
    }
    StringJoiner numbers = new StringJoiner(" ");
    numbers.setEmptyValue("empty");
    for (Wagon wagon = train.first; wagon != null; wagon = wagon.next) numbers.add("" + wagon.number);
    System.out.println(numbers);
  }
}
`,
    c: raw`#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct Wagon {
  int number;
  struct Wagon *next;
} Wagon;

Wagon *first = NULL;

Wagon *new_wagon(int number, Wagon *next) {
  Wagon *wagon = malloc(sizeof(Wagon));
  wagon->number = number;
  wagon->next = next;
  return wagon;
}

void add_front(int number) {
  // Write your answer here
}

void add_back(int number) {
  // Write your answer here
}

void remove_first(int number) {
  // Write your answer here
}

void reverse(void) {
  // Write your answer here
}

int main(void) {
  int left, number;
  char command[10];
  scanf("%d", &left);
  while (left-- > 0) {
    scanf("%9s", command);
    if (strcmp(command, "reverse") == 0) {
      reverse();
      continue;
    }
    scanf("%d", &number);
    if (strcmp(command, "front") == 0) add_front(number);
    if (strcmp(command, "back") == 0) add_back(number);
    if (strcmp(command, "remove") == 0) remove_first(number);
  }
  if (first == NULL) printf("empty");
  for (Wagon *wagon = first; wagon != NULL; wagon = wagon->next) printf("%d ", wagon->number);
  printf("\n");
}
`,
    cpp: raw`#include <iostream>
#include <string>
using namespace std;

struct Wagon {
  int number;
  Wagon* next;
};

struct Train {
  Wagon* first = nullptr;

  void front(int number) {
    // Write your answer here
  }

  void back(int number) {
    // Write your answer here
  }

  void remove(int number) {
    // Write your answer here
  }

  void reverse() {
    // Write your answer here
  }
};

int main() {
  int left, number;
  string command;
  Train train;
  cin >> left;
  while (left-- > 0) {
    cin >> command;
    if (command == "reverse") {
      train.reverse();
      continue;
    }
    cin >> number;
    if (command == "front") train.front(number);
    if (command == "back") train.back(number);
    if (command == "remove") train.remove(number);
  }
  if (train.first == nullptr) cout << "empty";
  for (Wagon* wagon = train.first; wagon != nullptr; wagon = wagon->next) cout << wagon->number << " ";
  cout << endl;
}
`,
  },
  examples: [
    { case: ["back 4", "back 9", "front 2"], explanation: "4 and 9 are added at the end. Then 2 comes before both." },
    { case: ["back 5", "back 8", "back 5", "remove 5", "reverse"], explanation: "Only the first 5 leaves, so 8 and 5 are left. Turned around, that is 5 and 8." },
    { case: ["front 3", "remove 6", "remove 3"], explanation: "There is no wagon 6, so nothing happens. Then the only wagon leaves." },
  ],
  hidden: (random) => [
    ["reverse"],
    ["remove 1", "back 1"],
    ["front 1", "reverse", "back 2", "reverse", "back 3"],
    // The last wagon leaves, and the train must still have a right end.
    ["back 1", "back 2", "back 3", "remove 3", "back 4", "remove 1", "front 5"],
    ["back 7", "front 7", "back 7", "remove 7", "remove 7", "remove 7", "remove 7"],
    commands(random, 30, 5),
    commands(random, 120, 12),
    commands(random, 400, 1_000_000),
    commands(random, 1_000, 60),
  ],
  write: (all) => `${all.length}\n${all.join("\n")}\n`,
  solve(all) {
    let train: number[] = [];
    for (const line of all) {
      const [command, text] = line.split(" ");
      const number = Number(text);
      if (command === "front") train.unshift(number);
      else if (command === "back") train.push(number);
      else if (command === "reverse") train = train.toReversed();
      else if (train.includes(number)) train.splice(train.indexOf(number), 1);
    }
    return `${train.join(" ") || "empty"}\n`;
  },
});

function commands(random: Random, count: number, most: number): Command[] {
  const used: number[] = [1];
  return Array.from({ length: count }, (): Command => {
    const kind = random.between(1, 20);
    if (kind === 1) return "reverse";
    if (kind <= 7) return `remove ${random.pick(used)}`;
    const number = random.between(1, most);
    used.push(number);
    return kind <= 13 ? `front ${number}` : `back ${number}`;
  });
}
