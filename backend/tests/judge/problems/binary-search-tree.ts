import { binarySearchTree } from "../../../content/problems/binary-search-tree.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

const starts: Record<string, [insert: string, find: string, remove: string]> = {
  javascript: [
    "  // Write your answer here. Return the top of the branch afterwards.\n  return node;",
    "  // Write your answer here. Return true or false.\n  return false;",
    "  // Write your answer here. Return the top of the branch afterwards.\n  return node;",
  ],
  python: [
    "    # Write your answer here. Return the top of the branch afterwards.\n    return node",
    "    # Write your answer here. Return True or False.\n    return False",
    "    # Write your answer here. Return the top of the branch afterwards.\n    return node",
  ],
  java: [
    "    // Write your answer here. Return the top of the branch afterwards.\n    return node;",
    "    // Write your answer here\n    return false;",
    "    // Write your answer here. Return the top of the branch afterwards.\n    return node;",
  ],
  c: [
    "  // Write your answer here. Return the top of the branch afterwards.\n  return node;",
    "  // Write your answer here\n  return false;",
    "  // Write your answer here. Return the top of the branch afterwards.\n  return node;",
  ],
};
starts["cpp"] = starts["c"]!;

const answer = (language: Answer["language"], bodies: string[]) =>
  complete(binarySearchTree, language, ...bodies.map((body, index): [string, string] => [starts[language]![index]!, body]));

const python = [
  `    if node is None:
        return Node(number)
    if number < node.number:
        node.left = insert(node.left, number)
    elif number > node.number:
        node.right = insert(node.right, number)
    return node`,
  `    while node is not None and node.number != number:
        node = node.left if number < node.number else node.right
    return node is not None`,
  `    if node is None:
        return None
    if number < node.number:
        node.left = remove(node.left, number)
    elif number > node.number:
        node.right = remove(node.right, number)
    elif node.left is None:
        return node.right
    elif node.right is None:
        return node.left
    else:
        smallest = node.right
        while smallest.left is not None:
            smallest = smallest.left
        node.number = smallest.number
        node.right = remove(node.right, smallest.number)
    return node`,
];

const javascript = [
  `  if (node === null) return new Node(number);
  if (number < node.number) node.left = insert(node.left, number);
  if (number > node.number) node.right = insert(node.right, number);
  return node;`,
  `  if (node === null) return false;
  if (number === node.number) return true;
  return find(number < node.number ? node.left : node.right, number);`,
  `  if (node === null) return null;
  if (number < node.number) node.left = remove(node.left, number);
  else if (number > node.number) node.right = remove(node.right, number);
  else if (node.left === null) return node.right;
  else if (node.right === null) return node.left;
  else {
    let smallest = node.right;
    while (smallest.left !== null) smallest = smallest.left;
    node.number = smallest.number;
    node.right = remove(node.right, smallest.number);
  }
  return node;`,
];

const java = javascript.map((body) => body.replaceAll("===", "==").replaceAll("!==", "!=").replaceAll("let ", "Node "));
const c = java.map((body) =>
  body
    .replaceAll("null", "NULL")
    .replaceAll("new Node(", "new_node(")
    .replaceAll("remove(", "delete(")
    .replaceAll("Node smallest", "Node *smallest")
    .replaceAll(/(node|smallest)\.(number|left|right)/g, "$1->$2"),
);
const cpp = c.map((body) => body.replaceAll("NULL", "nullptr").replaceAll("new_node(number)", "new Node{number}").replaceAll("delete(", "remove("));

export const binarySearchTreeAnswers: Answers = {
  right: [answer("javascript", javascript), answer("python", python), answer("java", java), answer("c", c), answer("cpp", cpp)],
  wrong: [
    { mistake: "adds a number again that is there already", ...answer("python", python.with(0, python[0]!.replace("elif number > node.number", "else"))) },
    { mistake: "takes the biggest number of the left branch instead", ...answer("javascript", javascript.with(2, javascript[2]!
      .replace("let smallest = node.right", "let smallest = node.left")
      .replace("while (smallest.left !== null) smallest = smallest.left", "while (smallest.right !== null) smallest = smallest.right")
      .replace("node.right = remove(node.right, smallest.number)", "node.left = remove(node.left, smallest.number)"))) },
    { mistake: "loses the branch below the number that moves up", ...answer("java", java.with(2, java[2]!
      .replace("while (smallest.left != null) smallest = smallest.left;", "Node above = node;\n    while (smallest.left != null) { above = smallest; smallest = smallest.left; }")
      .replace("node.right = remove(node.right, smallest.number);", "if (above == node) node.right = null; else above.left = null;"))) },
    { mistake: "never deletes", ...answer("c", c.slice(0, 2)) },
  ],
};
