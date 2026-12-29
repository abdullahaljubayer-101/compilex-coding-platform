import { commonWords } from "./common-words.ts";
import { errorHeading } from "./error-heading.ts";

/**
 * Takes out what could tell who somebody is, before a text goes to an AI company: email addresses, phone numbers and
 * the own name of the person who asks. It cannot know the names of others, so the notice asks people not to write any.
 *
 * The notice (`Agreement.tsx`) promises exactly this, so change both together.
 */
export function redact(text: string, ownName: string): string {
  const name = readName(ownName);
  return splitAtCode(withoutAddresses(text.normalize("NFC")))
    .map(({ isCode, content }) => (isCode ? withoutFullName(content, name) : withoutName(content, name)))
    .join("");
}

/**
 * Phone numbers need a "+", the form of a mobile number in Bangladesh or lines in between, because code is full of
 * numbers.
 */
const withoutAddresses = (text: string) =>
  text
    .replaceAll(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu, "[email address]")
    .replaceAll(/(?<![\w+])\+\d(?:[ ().-]{0,2}\d){7,14}(?!\d)/g, "[phone number]")
    .replaceAll(/(?<!\d)(?:88)?01[3-9]\d{2}[ -]?\d{6}(?!\d)/g, "[phone number]")
    .replaceAll(/(?<![\d-])(?:\(\d{3}\) ?|\d{3}[-.])\d{3}[-.]\d{4}(?![\d-])/g, "[phone number]");

interface Name {
  /** As in the profile, like ["Abdullah", "Al", "Jubayer"]. */
  parts: string[];
  /** The same in small letters, also without accents, because many people write "Jose" for "José". */
  known: Set<string>;
}

function readName(ownName: string): Name {
  const parts = ownName.normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return { parts, known: new Set(parts.flatMap((part) => [part, withoutAccents(part)]).map((part) => part.toLowerCase())) };
}

const withoutAccents = (word: string) => word.normalize("NFD").replaceAll(/(?<=\p{Script=Latin})\p{M}+/gu, "").normalize("NFC");
const lettersIn = (word: string) => word.match(/[\p{L}\p{M}]/gu)?.length ?? 0;
const escape = (word: string) => word.replaceAll(/[^\p{L}\p{M}\p{N}]/gu, "\\$&");
const either = (words: Iterable<string>) => [...words].toSorted((a, b) => b.length - a.length).map(escape).join("|");

/** These scripts have no spaces between words, so a name can stand anywhere in a line. */
const unspaced = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** In Bangla, endings like "of" and "to" are written together with the name. */
const ending = "(?:\u09af\u09bc\u09c7\u09b0|\u09c7\u09b0|\u09a6\u09c7\u09b0|\u09b0|\u0995\u09c7|\u09b0\u09c7|\u09b0\u09be|\u0993|\u0987)?";

/** In code, only the full name goes, because a part of it can be the name of a variable. */
function withoutFullName(code: string, { parts }: Name): string {
  if (parts.length === 0) return code;
  const variants = new Set([parts, parts.map(withoutAccents)].map((words) => words.map(escape).join("[\\s._'-]*")));
  const isLoose = parts.some((part) => unspaced.test(part));
  const pattern = `(?:${[...variants].join("|")})`;
  const whole = new RegExp(isLoose ? pattern : `(?<![\\p{L}\\p{M}\\p{N}_])${pattern}(?![\\p{L}\\p{M}\\p{N}_])`, "giu");
  // "AnNa" can be the name, and "anna" in a list of words is not.
  const isName = (found: string) => (parts.length > 1 ? /[^\p{L}\p{M}\p{N}]/u.test(found) || found.length >= 8 : isClear(found));
  return code.replaceAll(whole, (found) => (isName(found) ? "[name]" : found));
}

/** In normal text, every part with 3 letters or more goes, in any order and however the parts are joined. */
function withoutName(text: string, { parts, known }: Name): string {
  if (parts.length === 0) return text;
  const isOneWord = parts.length === 1;
  let safe = text;
  for (const part of parts) {
    if (unspaced.test(part) && (isOneWord || lettersIn(part) >= 3)) safe = safe.replaceAll(new RegExp(escape(part), "giu"), "[name]");
  }

  const part = either(known);
  const chain = new RegExp(`(?<![\\p{L}\\p{M}])(?:${part})(?:(?:\\s{1,3}|[._'-]?)(?:${part}))*(?=${ending}(?![\\p{L}\\p{M}]))`, "giu");
  const single = new RegExp(part, "giu");
  return safe.replaceAll(chain, (found) => {
    const words = [...found.matchAll(single)];
    const isWhole = !isOneWord && parts.every((part) => words.some(([word]) => withoutAccents(word).toLowerCase() === withoutAccents(part).toLowerCase()));
    if (isWhole) return "[name]";
    const goes = words.filter(([word]) => (isOneWord || lettersIn(word) >= 3) && isClear(word));
    if (goes.length === 0) return found;
    // Short parts in between go too, like the "Al" of "Jubayer Al Abdullah".
    const [first, last] = [goes[0]!, goes.at(-1)!];
    return `${found.slice(0, first.index)}[name]${found.slice(last.index + last[0].length)}`;
  });
}

/** Whether the word can only be the name here. "Max" is, and "max" can be a function. */
const isClear = (word: string) => !commonWords.has(word.toLowerCase()) || /^\p{Lu}/u.test(word);

interface Piece {
  isCode: boolean;
  content: string;
}

/**
 * Finds the code between lines like "```", by the rules of Markdown. A block that is not closed goes on until the end.
 * An error message is no code: it holds paths like "/Users/nadia/work", and nothing breaks without the name.
 */
function splitAtCode(text: string): Piece[] {
  const pieces: Piece[] = [];
  let fence: string | null = null;
  let isError = false;
  let before = "";
  for (const line of text.split(/(?<=\n)/)) {
    const marks: string | undefined = /^ {0,3}(`{3,}(?!.*`)|~{3,})/.exec(line)?.[1];
    if (fence === null && marks) {
      fence = marks;
      isError = before === errorHeading;
    } else if (fence !== null && marks?.startsWith(fence) && line.trim() === marks) {
      fence = null;
      isError = false;
    }
    const isCode = fence !== null && !isError;
    const last = pieces.at(-1);
    if (last?.isCode === isCode) last.content += line;
    else pieces.push({ isCode, content: line });
    if (line.trim()) before = line.trim();
  }
  return pieces;
}
