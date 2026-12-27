import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem, everyLanguage } from "./problem.ts";

type Command = `${"insert" | "delete" | "find"} ${number}`;

interface Node {
  number: number;
  left: Node | null;
  right: Node | null;
}

const raw = String.raw;

export const binarySearchTree = defineProblem<Command[]>({
  slug: "binary-search-tree",
  title: "Binary Search Tree",
  category: "data_structures",
  difficulty: "medium",
  minutes: 45,
  tags: ["trees", "pointers", "searching"],
  summary: "Insert, find and delete numbers in a tree, and keep its order.",
  statement: [
    "In a binary search tree, each number has at most two branches. All numbers in its left branch are smaller, and all in its right branch are bigger. So a search can skip a whole branch with each step.",
    "Your tree is empty at the start. Follow these commands:",
    "- `insert 7` adds the number 7 as a new end of a branch. Start at the top, and go left or right until there is a free place. If 7 is in the tree already, nothing happens.",
    "- `find 7` prints `yes` when 7 is in the tree, and `no` when it is not.",
    "- `delete 7` takes 7 out. If it is not in the tree, nothing happens.",
    "There are three cases when you delete a number. Without a branch, it just disappears. With one branch, that branch moves up to its place. With two branches, take the smallest number of its right branch: it moves to the free place and leaves its old one.",
  ],
  given: ["The first line holds `n`, the number of commands.", "Each of the next `n` lines holds one command."],
  wanted: [
    "Print one line with `yes` or `no` for each `find`.",
    "At the end, print one line with all numbers: first the one at the top, then its whole left branch in the same way, then its whole right branch. Print `empty` when the tree is empty.",
  ],
  limits: [
    "There are 1 to 1,000 commands.",
    "Each number is between 1 and 1,000,000.",
    "The tree is never higher than 500 numbers. Do not balance it, because the last line shows its shape.",
  ],
  hints: [
    "Write `find` first. Compare with the number at the top, and then do the same with the left or the right branch. This is a good place for a function that calls itself.",
    "`insert` walks the same way as `find`. It ends where `find` would say no, and puts the new number there.",
    "Let the function for `delete` give back the branch as it looks afterwards. Then the caller can write `branch.left = remove(branch.left, number)`, and the case with one branch solves itself.",
    "With two branches: go right once and then left as often as possible. Copy that number to the free place, and then delete it from the right branch. It has no left branch, so this is one of the easy cases.",
  ],
  kind: everyLanguage,
  checker: "text",
  starters: {
    javascript: raw`class Node {
  constructor(number) {
    this.number = number;
    this.left = null;
    this.right = null;
  }
}

// Each function gets the top of a branch, or null when the branch is empty.

function insert(node, number) {
  // Write your answer here. Return the top of the branch afterwards.
  return node;
}

function find(node, number) {
  // Write your answer here. Return true or false.
  return false;
}

function remove(node, number) {
  // Write your answer here. Return the top of the branch afterwards.
  return node;
}

const [, ...lines] = require("fs").readFileSync(0, "utf8").trim().split("\n");
let tree = null;
for (const line of lines) {
  const [command, text] = line.split(" ");
  const number = Number(text);
  if (command === "insert") tree = insert(tree, number);
  if (command === "delete") tree = remove(tree, number);
  if (command === "find") console.log(find(tree, number) ? "yes" : "no");
}

const list = (node) => (node === null ? [] : [node.number, ...list(node.left), ...list(node.right)]);
console.log(list(tree).join(" ") || "empty");
`,
    python: raw`class Node:
    def __init__(self, number):
        self.number = number
        self.left = None
        self.right = None


# Each function gets the top of a branch, or None when the branch is empty.


def insert(node, number):
    # Write your answer here. Return the top of the branch afterwards.
    return node


def find(node, number):
    # Write your answer here. Return True or False.
    return False


def remove(node, number):
    # Write your answer here. Return the top of the branch afterwards.
    return node


def list_all(node):
    if node is None:
        return []
    return [node.number, *list_all(node.left), *list_all(node.right)]


tree = None
for _ in range(int(input())):
    command, text = input().split()
    number = int(text)
    if command == "insert":
        tree = insert(tree, number)
    elif command == "delete":
        tree = remove(tree, number)
    else:
        print("yes" if find(tree, number) else "no")

print(*(list_all(tree) or ["empty"]))
`,
    java: raw`import java.util.*;

class Node {
  int number;
  Node left, right;

  Node(int number) {
    this.number = number;
  }
}

class Main {
  // Each method gets the top of a branch, or null when the branch is empty.

  static Node insert(Node node, int number) {
    // Write your answer here. Return the top of the branch afterwards.
    return node;
  }

  static boolean find(Node node, int number) {
    // Write your answer here
    return false;
  }

  static Node remove(Node node, int number) {
    // Write your answer here. Return the top of the branch afterwards.
    return node;
  }

  static void list(Node node, StringJoiner numbers) {
    if (node == null) return;
    numbers.add("" + node.number);
    list(node.left, numbers);
    list(node.right, numbers);
  }

  public static void main(String[] args) {
    Scanner in = new Scanner(System.in);
    Node tree = null;
    for (int left = in.nextInt(); left > 0; left--) {
      String command = in.next();
      int number = in.nextInt();
      if (command.equals("insert")) tree = insert(tree, number);
      if (command.equals("delete")) tree = remove(tree, number);
      if (command.equals("find")) System.out.println(find(tree, number) ? "yes" : "no");
    }
    StringJoiner numbers = new StringJoiner(" ");
    numbers.setEmptyValue("empty");
    list(tree, numbers);
    System.out.println(numbers);
  }
}
`,
    c: raw`#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct Node {
  int number;
  struct Node *left, *right;
} Node;

Node *new_node(int number) {
  Node *node = calloc(1, sizeof(Node));
  node->number = number;
  return node;
}

// Each function gets the top of a branch, or NULL when the branch is empty.

Node *insert(Node *node, int number) {
  // Write your answer here. Return the top of the branch afterwards.
  return node;
}

bool find(Node *node, int number) {
  // Write your answer here
  return false;
}

Node *delete(Node *node, int number) {
  // Write your answer here. Return the top of the branch afterwards.
  return node;
}

void list(Node *node) {
  if (node == NULL) return;
  printf("%d ", node->number);
  list(node->left);
  list(node->right);
}

int main(void) {
  int left, number;
  char command[10];
  Node *tree = NULL;
  scanf("%d", &left);
  while (left-- > 0) {
    scanf("%9s %d", command, &number);
    if (strcmp(command, "insert") == 0) tree = insert(tree, number);
    if (strcmp(command, "delete") == 0) tree = delete(tree, number);
    if (strcmp(command, "find") == 0) puts(find(tree, number) ? "yes" : "no");
  }
  if (tree == NULL) printf("empty");
  list(tree);
  printf("\n");
}
`,
    cpp: raw`#include <iostream>
#include <string>
using namespace std;

struct Node {
  int number;
  Node* left = nullptr;
  Node* right = nullptr;
};

// Each function gets the top of a branch, or nullptr when the branch is empty.

Node* insert(Node* node, int number) {
  // Write your answer here. Return the top of the branch afterwards.
  return node;
}

bool find(Node* node, int number) {
  // Write your answer here
  return false;
}

Node* remove(Node* node, int number) {
  // Write your answer here. Return the top of the branch afterwards.
  return node;
}

void list(Node* node) {
  if (node == nullptr) return;
  cout << node->number << " ";
  list(node->left);
  list(node->right);
}

int main() {
  int left, number;
  string command;
  Node* tree = nullptr;
  cin >> left;
  while (left-- > 0) {
    cin >> command >> number;
    if (command == "insert") tree = insert(tree, number);
    if (command == "delete") tree = remove(tree, number);
    if (command == "find") cout << (find(tree, number) ? "yes" : "no") << "\n";
  }
  if (tree == nullptr) cout << "empty";
  list(tree);
  cout << endl;
}
`,
  },
  examples: [
    { case: ["insert 5", "insert 2", "insert 8", "find 2", "find 7"], explanation: "5 is at the top, with 2 on its left and 8 on its right. 2 is there, 7 is not." },
    {
      case: ["insert 5", "insert 2", "insert 8", "insert 6", "insert 9", "delete 5"],
      explanation: "5 has two branches. The smallest number of its right branch is 6, so 6 moves to the top.",
    },
    { case: ["insert 4", "delete 9", "delete 4", "find 4"], explanation: "9 is not in the tree, so nothing happens. After 4 is deleted, the tree is empty." },
  ],
  hidden: (random) => [
    ["find 1"],
    ["insert 3", "insert 3", "insert 1", "insert 3"],
    // One branch, on the left and on the right.
    ["insert 9", "insert 5", "insert 3", "insert 4", "delete 5", "find 4", "delete 9"],
    ["insert 1", "insert 5", "insert 7", "delete 1", "delete 5"],
    // The smallest number of the right branch has a branch of its own.
    ["insert 10", "insert 5", "insert 20", "insert 15", "insert 17", "insert 16", "delete 10", "find 15", "find 10"],
    // Numbers in their order make one long branch.
    [...Array.from({ length: 400 }, (_, index): Command => `insert ${index * 3 + 1}`), "find 1198", "delete 1", "find 1"],
    commands(random, 40, 20),
    commands(random, 300, 120),
    commands(random, 1_000, 1_000_000),
  ],
  write: (all) => `${all.length}\n${all.join("\n")}\n`,
  solve(all) {
    let tree: Node | null = null;
    const lines: string[] = [];
    for (const line of all) {
      const [command, text] = line.split(" ");
      const number = Number(text);
      if (command === "insert") tree = insert(tree, number);
      else if (command === "delete") tree = remove(tree, number);
      else lines.push(list(tree).includes(number) ? "yes" : "no");
    }
    return `${[...lines, list(tree).join(" ") || "empty"].join("\n")}\n`;
  },
});

function insert(node: Node | null, number: number): Node {
  if (!node) return { number, left: null, right: null };
  if (number < node.number) node.left = insert(node.left, number);
  if (number > node.number) node.right = insert(node.right, number);
  return node;
}

function remove(node: Node | null, number: number): Node | null {
  if (!node) return null;
  if (number < node.number) node.left = remove(node.left, number);
  else if (number > node.number) node.right = remove(node.right, number);
  else if (!node.left || !node.right) return node.left ?? node.right;
  else {
    let next = node.right;
    while (next.left) next = next.left;
    node.number = next.number;
    node.right = remove(node.right, next.number);
  }
  return node;
}

function list(node: Node | null): number[] {
  return node ? [node.number, ...list(node.left), ...list(node.right)] : [];
}

function commands(random: Random, count: number, most: number): Command[] {
  const used: number[] = [1];
  return Array.from({ length: count }, (): Command => {
    const kind = random.between(1, 10);
    if (kind <= 2) return `delete ${random.pick(used)}`;
    if (kind <= 4) return `find ${random.between(1, 2) === 1 ? random.pick(used) : random.between(1, most)}`;
    const number = random.between(1, most);
    used.push(number);
    return `insert ${number}`;
  });
}
