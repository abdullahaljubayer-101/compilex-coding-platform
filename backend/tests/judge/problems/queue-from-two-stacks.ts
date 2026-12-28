import { queueFromTwoStacks } from "../../../content/problems/queue-from-two-stacks.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

/** Fills the three places in the order in which the starter code has them. */
function answer(language: Answer["language"], add: string, look: string, take: string) {
  if (language === "python") return complete(queueFromTwoStacks, language, ...[add, look, take].map((body): [string, string] => ["pass  # Write your answer here", body]));
  const nothing = language === "javascript" || language === "java" ? "null" : "0";
  const indent = language === "c" ? "  " : "    ";
  const start = `// Write your answer here\n${indent}return ${nothing};`;
  return complete(queueFromTwoStacks, language, ["// Write your answer here", add], [start, look], [start, take]);
}

const javascript = [
  "this.arriving.push(number);",
  `if (this.leaving.length === 0) while (this.arriving.length > 0) this.leaving.push(this.arriving.pop());
    return this.leaving.at(-1) ?? null;`,
  `const person = this.look();
    if (person !== null) this.leaving.pop();
    return person;`,
] as const;

const python = [
  "self.arriving.append(number)",
  `if not self.leaving:
            while self.arriving:
                self.leaving.append(self.arriving.pop())
        return self.leaving[-1] if self.leaving else None`,
  `person = self.look()
        if person is not None:
            self.leaving.pop()
        return person`,
] as const;

export const queueFromTwoStacksAnswers: Answers = {
  right: [
    answer("javascript", ...javascript),
    answer("python", ...python),
    answer("java", "arriving.push(number);", `if (leaving.isEmpty()) while (!arriving.isEmpty()) leaving.push(arriving.pop());
    return leaving.isEmpty() ? null : leaving.peek();`, `Integer person = look();
    if (person != null) leaving.pop();
    return person;`),
    answer("c", "push(&arriving, number);", `if (is_empty(&leaving)) while (!is_empty(&arriving)) push(&leaving, pop(&arriving));
  return is_empty(&leaving) ? 0 : top(&leaving);`, `int person = look();
  if (person != 0) pop(&leaving);
  return person;`),
    answer("cpp", "arriving.push(number);", `if (leaving.empty()) {
      while (!arriving.empty()) {
        leaving.push(arriving.top());
        arriving.pop();
      }
    }
    return leaving.empty() ? 0 : leaving.top();`, `int person = look();
    if (person != 0) leaving.pop();
    return person;`),
  ],
  wrong: [
    { mistake: "moves the cards although the second stack is not empty", ...answer("javascript", javascript[0], javascript[1].replace("if (this.leaving.length === 0) ", ""), javascript[2]) },
    { mistake: "is a stack and not a queue", ...answer("python", python[0], "return self.arriving[-1] if self.arriving else None", "return self.arriving.pop() if self.arriving else None") },
    { mistake: "lets people leave who are only looked at", ...answer("python", python[0], `${python[1].split("\n        return")[0]}
        return self.leaving.pop() if self.leaving else None`, "return self.look()") },
    { mistake: "moves only one card", ...answer("java", "arriving.push(number);", `if (leaving.isEmpty() && !arriving.isEmpty()) leaving.push(arriving.pop());
    return leaving.isEmpty() ? null : leaving.peek();`, `Integer person = look();
    if (person != null) leaving.pop();
    return person;`) },
  ],
};
