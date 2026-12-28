import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

type Command = `add ${number}` | "take" | "look";

const raw = String.raw;

export const queueFromTwoStacks = defineProblem<Command[]>({
  slug: "queue-from-two-stacks",
  title: "Queue from Two Stacks",
  category: "data_structures",
  difficulty: "easy",
  minutes: 25,
  tags: ["stacks", "queues"],
  summary: "Let people wait in line, although you only have two piles.",
  statement: [
    "At a counter, each person gets a card with a number. Who comes first is served first. But the cards lie in a pile, and there you can only reach the one on top.",
    "In a stack, the last card that you put on it is the first that you take off. In a queue, the first one leaves first. With two stacks you can build a queue.",
    "Nobody is waiting at the start. Follow these commands:",
    "- `add 7` lets the person with the number 7 wait at the end.",
    "- `take` serves the person who waits the longest, and prints the number of the card. That person leaves.",
    "- `look` prints the same number, but nobody leaves.",
    "If nobody is waiting, `take` and `look` print `nobody`.",
    "The code to begin with has two stacks already. Use only the end of each: put a card on top, take the top card off, look at it, and ask whether the stack is empty.",
  ],
  given: ["The first line holds `n`, the number of commands.", "Each of the next `n` lines holds one command."],
  wanted: ["Print one line for each `take` and each `look`.", "At the end, print one more line with the number of people who are still waiting."],
  limits: ["There are 1 to 2,000 commands.", "Each number is between 1 and 1,000,000.", "Two people can have the same number."],
  hints: [
    "Put three cards on a pile, one after the other. Then move them to a second pile, one after the other. Which one is on top now?",
    "Use one stack for people who arrive and the other one for people who leave.",
    "When the second stack is empty, move all cards from the first one to it. Now the person who waits the longest is on top.",
    "Only move cards when the second stack is empty. Otherwise a new person would come before the ones who are there already.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`class Queue {
  arriving = [];
  leaving = [];

  add(number) {
    // Write your answer here
  }

  // Return the number, or null when nobody is waiting
  look() {
    // Write your answer here
    return null;
  }

  // Return the number, or null when nobody is waiting
  take() {
    // Write your answer here
    return null;
  }
}

const [, ...lines] = require("fs").readFileSync(0, "utf8").trim().split("\n");
const queue = new Queue();
for (const line of lines) {
  const [command, number] = line.split(" ");
  if (command === "add") queue.add(Number(number));
  if (command === "look") console.log(queue.look() ?? "nobody");
  if (command === "take") console.log(queue.take() ?? "nobody");
}
console.log(queue.arriving.length + queue.leaving.length);
`,
    python: raw`class Queue:
    def __init__(self):
        self.arriving = []
        self.leaving = []

    def add(self, number):
        pass  # Write your answer here

    # Return the number, or None when nobody is waiting
    def look(self):
        pass  # Write your answer here

    # Return the number, or None when nobody is waiting
    def take(self):
        pass  # Write your answer here


queue = Queue()
for _ in range(int(input())):
    command, *number = input().split()
    if command == "add":
        queue.add(int(number[0]))
    else:
        person = queue.look() if command == "look" else queue.take()
        print("nobody" if person is None else person)
print(len(queue.arriving) + len(queue.leaving))
`,
    java: raw`import java.util.*;

class Queue {
  // Use only push, pop, peek and isEmpty
  Stack<Integer> arriving = new Stack<>();
  Stack<Integer> leaving = new Stack<>();

  void add(int number) {
    // Write your answer here
  }

  // Return the number, or null when nobody is waiting
  Integer look() {
    // Write your answer here
    return null;
  }

  // Return the number, or null when nobody is waiting
  Integer take() {
    // Write your answer here
    return null;
  }
}

class Main {
  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    Queue queue = new Queue();
    for (int left = in.nextInt(); left > 0; left--) {
      String command = in.next();
      if (command.equals("add")) {
        queue.add(in.nextInt());
        continue;
      }
      Integer person = command.equals("look") ? queue.look() : queue.take();
      System.out.println(person == null ? "nobody" : "" + person);
    }
    System.out.println(queue.arriving.size() + queue.leaving.size());
  }
}
`,
    c: raw`#include <stdbool.h>
#include <stdio.h>
#include <string.h>

typedef struct {
  int cards[2000];
  int count;
} Stack;

// Use the stacks only through these four functions
void push(Stack *stack, int number) { stack->cards[stack->count++] = number; }
int pop(Stack *stack) { return stack->cards[--stack->count]; }
int top(const Stack *stack) { return stack->cards[stack->count - 1]; }
bool is_empty(const Stack *stack) { return stack->count == 0; }

Stack arriving, leaving;

void add(int number) {
  // Write your answer here
}

// Return the number, or 0 when nobody is waiting
int look(void) {
  // Write your answer here
  return 0;
}

// Return the number, or 0 when nobody is waiting
int take(void) {
  // Write your answer here
  return 0;
}

int main(void) {
  int left, number;
  char command[10];
  scanf("%d", &left);
  while (left-- > 0) {
    scanf("%9s", command);
    if (strcmp(command, "add") == 0) {
      scanf("%d", &number);
      add(number);
      continue;
    }
    number = strcmp(command, "look") == 0 ? look() : take();
    if (number == 0) printf("nobody\n");
    else printf("%d\n", number);
  }
  printf("%d\n", arriving.count + leaving.count);
}
`,
    cpp: raw`#include <iostream>
#include <stack>
#include <string>
using namespace std;

struct Queue {
  // Use only push, pop, top and empty
  stack<int> arriving, leaving;

  void add(int number) {
    // Write your answer here
  }

  // Return the number, or 0 when nobody is waiting
  int look() {
    // Write your answer here
    return 0;
  }

  // Return the number, or 0 when nobody is waiting
  int take() {
    // Write your answer here
    return 0;
  }
};

int main() {
  int left, number;
  string command;
  Queue queue;
  cin >> left;
  while (left-- > 0) {
    cin >> command;
    if (command == "add") {
      cin >> number;
      queue.add(number);
      continue;
    }
    number = command == "look" ? queue.look() : queue.take();
    if (number == 0) cout << "nobody\n";
    else cout << number << "\n";
  }
  cout << queue.arriving.size() + queue.leaving.size() << endl;
}
`,
  },
  examples: [
    { case: ["add 4", "add 9", "take", "look", "add 2"], explanation: "4 came first and leaves first. Then 9 waits the longest and stays. At the end, 9 and 2 are waiting." },
    { case: ["take", "add 5", "take", "look"], explanation: "Nobody is waiting at the start, and again after 5 has left." },
    { case: ["add 1", "add 2", "take", "add 3", "take", "take"], explanation: "3 arrives while 2 is still waiting, so 2 is served before 3." },
  ],
  hidden: (random) => [
    ["look"],
    ["add 8", "look", "look", "look"],
    ["add 6", "add 6", "add 7", "take", "take", "take", "take"],
    ["add 31", "add 32", "add 33", "take", "add 34", "add 35", "look", "take", "take", "take", "add 36", "take", "take"],
    commands(random, 40, 5),
    commands(random, 200, 4),
    commands(random, 700, 6),
    commands(random, 2_000, 5),
    [...Array.from({ length: 1_000 }, (_, index): Command => `add ${index + 101}`), ...Array.from({ length: 1_000 }, (): Command => "take")],
  ],
  write: (all) => `${all.length}\n${all.join("\n")}\n`,
  solve(all) {
    const waiting: string[] = [];
    const lines: (string | number)[] = [];
    for (const command of all) {
      if (command === "look") lines.push(waiting[0] ?? "nobody");
      else if (command === "take") lines.push(waiting.shift() ?? "nobody");
      else waiting.push(command.slice(4));
    }
    return `${[...lines, waiting.length].join("\n")}\n`;
  },
});

/** Of ten commands, this many add somebody. */
const commands = (random: Random, count: number, adds: number): Command[] =>
  Array.from({ length: count }, (): Command => {
    if (random.between(1, 10) <= adds) return `add ${random.between(1, 1_000_000)}`;
    return random.between(1, 4) === 1 ? "look" : "take";
  });
