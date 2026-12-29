import { longestCommonStart } from "../../../content/problems/longest-common-start.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

const start: Partial<Record<Answer["language"], string>> = {
  javascript: `  // Write your answer here\n  return "";`,
  python: `    # Write your answer here\n    return ""`,
  java: `    // Write your answer here\n    return "";`,
  c: "  // Write your answer here\n  return 0;",
  cpp: `  // Write your answer here\n  return "";`,
};
const answer = (language: Answer["language"], body: string) => complete(longestCommonStart, language, [start[language]!, body]);

const python = `    guess = names[0]
    for name in names:
        while not name.startswith(guess):
            guess = guess[:-1]
    return guess`;

export const longestCommonStartAnswers: Answers = {
  right: [
    answer("javascript", `  let length = 0;
  while (length < names[0].length && names.every((name) => name[length] === names[0][length])) length++;
  return names[0].slice(0, length);`),
    answer("python", python),
    answer("java", `    String guess = names[0];
    for (String name : names) while (!name.startsWith(guess)) guess = guess.substring(0, guess.length() - 1);
    return guess;`),
    answer("c", `  int length = strlen(names[0]);
  for (int i = 1; i < n; i++) {
    int same = 0;
    while (same < length && names[i][same] == names[0][same]) same++;
    length = same;
  }
  return length;`),
    answer("cpp", `  string guess = names[0];
  for (const string& name : names) while (name.rfind(guess, 0) != 0) guess.pop_back();
  return guess;`),
  ],
  wrong: [
    { mistake: "compares only the first two", ...answer("python", python.replace("for name in names:", "for name in names[:2]:")) },
    { mistake: "goes on after the first difference", ...answer("javascript", `  return [...names[0]].filter((sign, index) => names.every((name) => name[index] === sign)).join("");`) },
    { mistake: "forgets that a name can be the start of another one", ...answer("python", `    for index, sign in enumerate(names[0]):
        for name in names:
            if index < len(name) and name[index] != sign:
                return names[0][:index]
    return names[0]`) },
    { mistake: "forgets that a single name is its own start", ...answer("java", `    String guess = "";
    for (int i = 1; i < names.length; i++) {
      guess = names[0];
      for (String name : names) while (!name.startsWith(guess)) guess = guess.substring(0, guess.length() - 1);
    }
    return guess;`) },
  ],
};
