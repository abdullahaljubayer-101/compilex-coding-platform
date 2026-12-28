import { byName, type Graph } from "./graphs";

export const limits = { fewest: 2, most: 12, smallest: 1, biggest: 99, nodes: 10, edges: 20, letters: 300 };

/** What somebody wrote, as something to work with, or the reason why that is not possible. */
export type Parsed<Value> = { value: Value; problem?: never } | { problem: string; value?: never };

const range = `from ${limits.smallest} to ${limits.biggest}`;
const isNumber = (word: string) => /^\d+$/.test(word) && Number(word) >= limits.smallest && Number(word) <= limits.biggest;

const wordsOf = (text: string) => text.split(/[\s,;]+/).filter(Boolean);
/** Somebody can write anything here, and a message should stay short. */
const quote = (word: string) => `"${word.length > 12 ? `${word.slice(0, 12)}...` : word}"`;
const isTooLong = (text: string) => text.length > limits.letters;

export function parseNumbers(text: string): Parsed<number[]> {
  if (isTooLong(text)) return { problem: `This is too long. Use at most ${limits.most} numbers.` };
  const words = wordsOf(text);
  if (words.length === 0) return { problem: "Write some numbers first, for example 5, 2, 9." };
  const wrong = words.find((word) => !isNumber(word));
  if (wrong !== undefined) return { problem: `Use whole numbers ${range}. ${quote(wrong)} is not one of them.` };
  if (words.length < limits.fewest) return { problem: `One number alone is in order already. Write at least ${limits.fewest}.` };
  if (words.length > limits.most) return { problem: `These are ${words.length} numbers. Use at most ${limits.most}, so that they fit on the screen.` };
  return { value: words.map(Number) };
}

export const isInOrder = (values: number[]) => values.every((value, index) => index === 0 || values[index - 1]! <= value);
export const inOrder = (values: number[]) => values.toSorted((a, b) => a - b);

export function parseSortedNumbers(text: string): Parsed<number[]> {
  const parsed = parseNumbers(text);
  if (parsed.value && !isInOrder(parsed.value)) {
    return { problem: "Binary search works only when the numbers are in order, from small to big." };
  }
  return parsed;
}

export function parseWanted(text: string): Parsed<number> {
  const word = text.trim();
  if (word === "") return { problem: "Write the number that you want to find." };
  if (!isNumber(word)) return { problem: `Use one whole number ${range}.` };
  return { value: Number(word) };
}

export function parseGraph(text: string): Parsed<Graph> {
  if (isTooLong(text)) return { problem: `This is too long. Use at most ${limits.edges} connections.` };
  // "A - B" means the same as "A-B".
  const words = wordsOf(text.toUpperCase().replaceAll(/\s*-\s*/g, "-"));
  if (words.length === 0) return { problem: "Write some connections first, for example A-B, B-C." };

  const edges = new Map<string, [string, string]>();
  for (const word of words) {
    const [a = "", b = "", ...others] = word.split("-");
    if (others.length > 0 || ![a, b].every((name) => /^[A-Z\d]{1,2}$/.test(name))) {
      return { problem: `Write each connection like A-B, with names of one or two letters or digits. ${quote(word)} is something else.` };
    }
    if (a === b) return { problem: `${a} cannot be connected with itself.` };
    const edge = [a, b].toSorted(byName) as [string, string];
    edges.set(edge.join("-"), edge);
  }
  const nodes = [...new Set([...edges.values()].flat())].toSorted(byName);
  if (nodes.length > limits.nodes) return { problem: `These are ${nodes.length} points. Use at most ${limits.nodes}, so that they fit on the screen.` };
  if (edges.size > limits.edges) return { problem: `These are ${edges.size} connections. Use at most ${limits.edges}.` };
  return { value: { nodes, edges: [...edges.values()] } };
}

export function parseStart(text: string, graph: Graph | undefined): Parsed<string> {
  const name = text.trim().toUpperCase();
  if (name === "") return { problem: "Write the name of the point to begin at." };
  if (graph && !graph.nodes.includes(name)) return { problem: `There is no point ${quote(name)}. Use one of ${graph.nodes.join(", ")}.` };
  return { value: name };
}
