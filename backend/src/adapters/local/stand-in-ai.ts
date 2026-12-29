import type { AiProvider } from "../../ports/ai-provider.ts";

/** Answers on a computer without keys, so the page can be tried. It is no AI and says so. */
export function createStandInAi(): AiProvider {
  return {
    id: "stand-in/no-ai",
    company: "a test on this computer",
    questionsPerDay: null,
    mayServe: () => true,
    ask: ({ messages }) =>
      Promise.resolve({
        isCut: false,
        text: [
          "**This is a test answer.** No AI is connected on this computer, so it is always the same text.",
          "It shows how an answer looks:",
          `- You have sent ${messages.at(-1)!.text.length} characters.\n- Names like \`total\` are shown as code.\n- Longer code gets its own box.`,
          "```python\ntotal = 0\nfor number in [1, 2, 3]:\n    total += number\nprint(total)\n```",
          "Add one of the free keys from `backend/.env.example` to get real answers.",
        ].join("\n\n"),
      }),
  };
}
