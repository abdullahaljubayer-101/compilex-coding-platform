import { compileFunction } from "node:vm";
import * as testing from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { PlayStep } from "@compilex/shared";
import * as react from "react";
import * as jsx from "react/jsx-runtime";
import ts from "typescript";
import { vi } from "vitest";

const modules: Record<string, unknown> = { react, "react/jsx-runtime": jsx };

/** Runs the component `App` of a program in a pretended browser, does the steps, and tells what the page shows after each. */
export async function play(code: string, steps: (string | undefined)[]): Promise<PlayStep[]> {
  const { outputText } = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2024, jsx: ts.JsxEmit.ReactJSX },
  });
  const program: { default?: react.ComponentType } = {};
  const console = { log: vi.fn<(...values: unknown[]) => void>() };
  // React also reports an error that an error boundary has caught.
  const silence = vi.spyOn(globalThis.console, "error").mockImplementation(() => {});
  type Start = (exports: object, require: (name: string) => unknown, log: object) => void;
  const start = compileFunction(outputText, ["exports", "require", "console"]) as Start;
  start(program, (name) => modules[name], console);
  if (!program.default) throw new Error("The program exports no component");

  const seen: PlayStep[] = [];
  try {
    const container = document.createElement("div");
    document.body.append(container);
    // Waiting for it lets components that load something begin.
    const app = react.createElement(program.default);
    await testing.act(() => Promise.resolve(testing.render(app, { container })));
    for (const after of steps) {
      if (after) await act(after);
      const prints = console.log.mock.calls.map((values) => values.join(" ")).join("\n");
      console.log.mockClear();
      seen.push({ ...(after && { after }), page: draw(container), ...(prints && { prints }) });
    }
  } finally {
    testing.cleanup();
    silence.mockRestore();
  }
  return seen;
}

async function act(step: string) {
  const user = userEvent.setup();
  const [, clicked] = /^Click "(.+)"$/.exec(step) ?? [];
  if (clicked) return user.click(testing.screen.getByRole("button", { name: clicked }));
  const [, text, field] = /^Type "(.+)" into "(.+)"$/.exec(step) ?? [];
  if (text && field) return user.type(testing.screen.getByLabelText(field), text);
  if (step === "Wait a moment") return testing.act(() => new Promise((resolve) => setTimeout(resolve, 700)));
  throw new Error(`Nobody knows how to do this: ${step}`);
}

const lines = new Set(["DIV", "P", "H1", "H2", "H3", "UL", "LI", "SECTION", "HEADER", "FOOTER", "FORM", "MAIN", "ARTICLE"]);

/** The page as text, with one line for each block. Buttons and fields stand in square brackets. */
function draw(root: Element): string {
  const drawNode = (node: Node): string => {
    if (!(node instanceof HTMLElement)) return node.textContent ?? "";
    if (node instanceof HTMLInputElement) return ` [${node.type === "checkbox" ? (node.checked ? "x" : " ") : node.value}] `;
    const inside = [...node.childNodes].map(drawNode).join("");
    if (node instanceof HTMLButtonElement) return ` [${inside}] `;
    if (node.tagName === "LI") return `\n- ${inside}\n`;
    return lines.has(node.tagName) ? `\n${inside}\n` : inside;
  };
  return drawNode(root)
    .split("\n")
    .map((line) => line.replaceAll(/ {2,}/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}
