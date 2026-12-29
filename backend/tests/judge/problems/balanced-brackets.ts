import { balancedBrackets } from "../../../content/problems/balanced-brackets.ts";
import type { Answer } from "../../../src/services/judge/judge.ts";
import { complete, type Answers } from "./answers.ts";

const answer = (language: Answer["language"], body: string) => {
  const start = language === "python" ? "    # Write your answer here\n    return 0" : language === "java" ? "    // Write your answer here\n    return 0;" : "  // Write your answer here\n  return 0;";
  return complete(balancedBrackets, language, [start, body]);
};

const python = `    pairs = {")": "(", "]": "[", "}": "{"}
    opened = []
    for position, sign in enumerate(line, 1):
        if sign in "([{":
            opened.append((sign, position))
        elif sign in pairs:
            if not opened or opened[-1][0] != pairs[sign]:
                return position
            opened.pop()
    return opened[-1][1] if opened else 0`;

const javascript = `  const pairs = { ")": "(", "]": "[", "}": "{" };
  const open = [];
  for (let i = 0; i < line.length; i++) {
    if ("([{".includes(line[i])) open.push(i);
    else if (line[i] in pairs) {
      if (open.length === 0 || line[open.pop()] !== pairs[line[i]]) return i + 1;
    }
  }
  return open.length > 0 ? open.pop() + 1 : 0;`;

export const balancedBracketsAnswers: Answers = {
  right: [
    answer("javascript", javascript),
    answer("python", python),
    answer("java", `    Deque<Integer> open = new ArrayDeque<>();
    for (int i = 0; i < line.length(); i++) {
      char sign = line.charAt(i);
      if ("([{".indexOf(sign) >= 0) open.push(i);
      int kind = ")]}".indexOf(sign);
      if (kind >= 0 && (open.isEmpty() || line.charAt(open.pop()) != "([{".charAt(kind))) return i + 1;
    }
    return open.isEmpty() ? 0 : open.pop() + 1;`),
    answer("c", `  static int open[10001];
  int count = 0;
  for (int i = 0; line[i] != '\\0'; i++) {
    if (strchr("([{", line[i])) open[count++] = i;
    const char *closing = strchr(")]}", line[i]);
    if (closing == NULL) continue;
    if (count == 0 || line[open[--count]] != "([{"[closing - strchr(")]}", ')')]) return i + 1;
  }
  return count > 0 ? open[count - 1] + 1 : 0;`),
    answer("cpp", `  const string opening = "([{", closing = ")]}";
  vector<int> open;
  for (int i = 0; i < (int)line.size(); i++) {
    if (opening.find(line[i]) != string::npos) open.push_back(i);
    size_t kind = closing.find(line[i]);
    if (kind == string::npos) continue;
    if (open.empty() || line[open.back()] != opening[kind]) return i + 1;
    open.pop_back();
  }
  return open.empty() ? 0 : open.back() + 1;`),
  ],
  wrong: [
    { mistake: "only counts the brackets", ...answer("python", `    for opening, closing in ("()", "[]", "{}"):
        if line.count(opening) != line.count(closing):
            return len(line)
    return 0`) },
    { mistake: "does not look at the kind", ...answer("javascript", javascript.replace("line[open.pop()] !== pairs[line[i]]", "open.pop() < 0")) },
    { mistake: "forgets brackets that stay open", ...answer("python", python.replace("return opened[-1][1] if opened else 0", "return 0")) },
    { mistake: "gives the first bracket that stays open, not the last", ...answer("python", python.replace("return opened[-1][1]", "return opened[0][1]")) },
    { mistake: "counts from 0", ...answer("python", python.replace("enumerate(line, 1)", "enumerate(line)")) },
  ],
};
