import type { Random } from "../../src/services/judge/random.ts";
import { defineProblem } from "./problem.ts";

type Action = { type: "write"; text: string } | { type: "undo" } | { type: "redo" };
interface Session {
  actions: Action[];
  most: number;
}

const write = (text: string): Action => ({ type: "write", text });
const undo: Action = { type: "undo" };
const redo: Action = { type: "redo" };

export const undoAndRedo = defineProblem<Session>({
  slug: "undo-and-redo-state",
  title: "Undo and Redo State",
  category: "frontend",
  difficulty: "medium",
  minutes: 30,
  tags: ["stacks", "state"],
  summary: "Remember what a note looked like, and decide when both arrows work.",
  statement: [
    "An app for notes has one text field and two arrows, for undo and redo. Your function remembers the older texts and says after each action what the page must show.",
    "Write the function `editorStates`. At the start the text is empty, and there is nothing to undo or to redo. An action is one of these:",
    "- `{ type: \"write\", text: \"Milk\" }` replaces the whole text. If the new text is the same as the current one, nothing happens at all.",
    "- `{ type: \"undo\" }` goes back to the text before the last change.",
    "- `{ type: \"redo\" }` takes back the last undo.",
    "Three more rules:",
    "- Undo and redo do nothing when there is nothing to go to.",
    "- When the text changes by writing, everything that could be redone is forgotten.",
    "- To save memory, at most `most` steps can be undone. When one more comes, the oldest step is forgotten.",
  ],
  given: ["`actions`, the list of actions in their order.", "`most`, the highest number of steps that can be undone."],
  wanted: [
    "Return a list with one object for each action, like `{ text: \"Milk\", canUndo: true, canRedo: false }`. It describes the page after this action.",
  ],
  limits: ["There are 0 to 300 actions.", "`most` is between 1 and 50.", "Each text has at most 40 characters. It can be empty."],
  hints: [
    "Keep three things: the current text, a list of the texts before it, and a list of the texts that can be redone.",
    "Undo moves the current text to the list for redo and takes the last one of the older texts. Redo is the same in the other direction.",
    "Writing puts the current text to the older ones and empties the list for redo. Check first whether the text is really a new one.",
    "Only writing can make the list of older texts too long. Then `shift()` removes the oldest one. A redo only brings back a step that was there before.",
  ],
  kind: { type: "function", name: "editorStates" },
  checker: "json",
  starters: {
    javascript: `function editorStates(actions, most) {
  let text = "";
  // Write your answer here
  return actions.map((action) => ({ text, canUndo: false, canRedo: false }));
}
`,
  },
  examples: [
    {
      case: { actions: [write("Milk"), write("Milk, tea"), undo, redo], most: 10 },
      explanation: "After the undo, both arrows work: one goes to the empty text and one to the longer list. After the redo there is nothing left to redo.",
    },
    {
      case: { actions: [write("A"), undo, write("B"), redo], most: 10 },
      explanation: "Writing B forgets A. So the redo at the end does nothing.",
    },
    {
      case: { actions: [write("A"), write("B"), write("C"), undo, undo, undo], most: 2 },
      explanation: "Only two steps are kept, so the way back ends at A and not at the empty text.",
    },
  ],
  hidden: (random) => [
    { actions: [], most: 5 },
    { actions: [undo, redo, write(""), undo], most: 1 },
    // The same text again keeps what can be redone.
    { actions: [write("A"), write("B"), undo, write("A"), redo, write("B"), undo, undo], most: 9 },
    { actions: [write("A"), write(""), write("A"), undo, undo, undo, redo, redo, redo, redo], most: 9 },
    { actions: [write("A"), write("B"), undo, undo, redo, redo, undo], most: 1 },
    { actions: [write("A"), write("B"), write("C"), undo, undo, redo, redo, undo, undo, undo], most: 2 },
    session(random, 30, 3, 3),
    session(random, 120, 10, 20),
    session(random, 300, 5, 4),
    session(random, 300, 50, 30),
  ],
  write: ({ actions, most }) => JSON.stringify([actions, most]),
  solve({ actions, most }) {
    // All texts in a row, and the place of the current one. That is another way than in the hints.
    let texts = [""];
    let current = 0;
    const states = actions.map((action) => {
      if (action.type === "undo") current = Math.max(0, current - 1);
      else if (action.type === "redo") current = Math.min(texts.length - 1, current + 1);
      else if (action.text !== texts[current]) {
        texts = [...texts.slice(0, current + 1), action.text].slice(-most - 1);
        current = texts.length - 1;
      }
      return { text: texts[current], canUndo: current > 0, canRedo: current < texts.length - 1 };
    });
    return JSON.stringify(states);
  },
});

/** With only a few different texts, the same one often comes twice in a row. */
function session(random: Random, count: number, most: number, texts: number): Session {
  const actions = Array.from({ length: count }, (): Action => {
    const kind = random.between(1, 10);
    if (kind <= 5) return write(`Note ${random.between(1, texts)}`);
    return kind <= 8 ? undo : redo;
  });
  return { actions, most };
}
