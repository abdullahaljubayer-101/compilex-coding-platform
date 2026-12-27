import { linkedList } from "../../../content/problems/linked-list.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

const todo = "// Write your answer here";

const javascript: string[] = [
  "this.first = new Wagon(number, this.first);",
  `if (this.first === null) return this.front(number);
    let last = this.first;
    while (last.next !== null) last = last.next;
    last.next = new Wagon(number);`,
  `const before = new Wagon(0, this.first);
    let wagon = before;
    while (wagon.next !== null && wagon.next.number !== number) wagon = wagon.next;
    if (wagon.next !== null) wagon.next = wagon.next.next;
    this.first = before.next;`,
  `let turned = null;
    for (let wagon = this.first; wagon !== null; ) {
      const next = wagon.next;
      wagon.next = turned;
      turned = wagon;
      wagon = next;
    }
    this.first = turned;`,
];

const python: string[] = [
  "self.first = Wagon(number, self.first)",
  `if self.first is None:
            return self.front(number)
        last = self.first
        while last.next is not None:
            last = last.next
        last.next = Wagon(number)`,
  `before = Wagon(0, self.first)
        wagon = before
        while wagon.next is not None and wagon.next.number != number:
            wagon = wagon.next
        if wagon.next is not None:
            wagon.next = wagon.next.next
        self.first = before.next`,
  `turned, wagon = None, self.first
        while wagon is not None:
            wagon.next, turned, wagon = turned, wagon, wagon.next
        self.first = turned`,
];

const java: string[] = [
  "first = new Wagon(number, first);",
  `if (first == null) { front(number); return; }
    Wagon last = first;
    while (last.next != null) last = last.next;
    last.next = new Wagon(number, null);`,
  `Wagon before = new Wagon(0, first);
    Wagon wagon = before;
    while (wagon.next != null && wagon.next.number != number) wagon = wagon.next;
    if (wagon.next != null) wagon.next = wagon.next.next;
    first = before.next;`,
  `Wagon turned = null;
    while (first != null) {
      Wagon next = first.next;
      first.next = turned;
      turned = first;
      first = next;
    }
    first = turned;`,
];

const c: string[] = [
  "first = new_wagon(number, first);",
  `Wagon **place = &first;
  while (*place != NULL) place = &(*place)->next;
  *place = new_wagon(number, NULL);`,
  `Wagon **place = &first;
  while (*place != NULL && (*place)->number != number) place = &(*place)->next;
  if (*place == NULL) return;
  Wagon *gone = *place;
  *place = gone->next;
  free(gone);`,
  `Wagon *turned = NULL;
  while (first != NULL) {
    Wagon *next = first->next;
    first->next = turned;
    turned = first;
    first = next;
  }
  first = turned;`,
];

const cpp: string[] = [
  "first = new Wagon{number, first};",
  ...c.slice(1).map((body) => body.replaceAll("NULL", "nullptr").replace("new_wagon(number, nullptr)", "new Wagon{number, nullptr}").replace("free(gone)", "delete gone")),
];

/** Fills the four places in their order: front, back, remove, reverse. */
const answer = (language: Answer["language"], bodies: string[]) =>
  complete(linkedList, language, ...bodies.map((body): [string, string] => [language === "python" ? "pass  # Write your answer here" : todo, body]));

const changed = (bodies: string[], index: number, body: string) => bodies.with(index, body);

export const linkedListAnswers: Answers = {
  right: [answer("javascript", javascript), answer("python", python), answer("java", java), answer("c", c), answer("cpp", cpp)],
  wrong: [
    { mistake: "forgets that the first wagon can leave", ...answer("python", changed(python, 2, `wagon = self.first
        while wagon is not None and wagon.next is not None:
            if wagon.next.number == number:
                wagon.next = wagon.next.next
                return
            wagon = wagon.next`)) },
    { mistake: "removes every wagon with the number", ...answer("javascript", changed(javascript, 2, `const before = new Wagon(0, this.first);
    for (let wagon = before; wagon.next !== null; ) {
      if (wagon.next.number === number) wagon.next = wagon.next.next;
      else wagon = wagon.next;
    }
    this.first = before.next;`)) },
    { mistake: "loses the rest of the train when it turns around", ...answer("c", changed(c, 3, "if (first != NULL) first->next = NULL;")) },
    { mistake: "adds at the wrong end", ...answer("java", changed(java, 1, java[0]!)) },
  ],
};
