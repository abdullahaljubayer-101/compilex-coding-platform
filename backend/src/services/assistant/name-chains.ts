import { commonWords, otherWordsWithS } from "./common-words.ts";

/** A part of the name inside of a chain. */
export interface FoundPart {
  word: string;
  start: number;
  end: number;
}

/** Whether the word can only be the name here. "Max" is, and "max" can be a function. */
export const isClear = (word: string) => !commonWords.has(word.toLowerCase()) || /^\p{Lu}/u.test(word);

/** "Abdullahs" is the name with an "s". But "this" is not the plural of the name "Thi", and "marks" can be a verb. */
export function mayHaveS(word: string): boolean {
  const withS = `${small(withoutAccents(word))}s`;
  return isClear(word) && !commonWords.has(withS) && !otherWordsWithS.has(withS);
}

export const withoutAccents = (word: string) => word.normalize("NFD").replaceAll(/(?<=\p{Script=Latin})\p{M}+/gu, "").normalize("NFC");

/** Every sign stays one sign, so a place in the result is the same place in the text. */
export const small = (text: string) => Array.from(text, smallSign).join("");

function smallSign(sign: string): string {
  const lower = sign.toLowerCase();
  if (lower.length !== sign.length) return sign;
  // Some letters have two small forms, like the "σ" and "ς" of Greek.
  const same = sign.toUpperCase().toLowerCase();
  return same.length === sign.length && sign !== "ı" ? same : lower;
}

const isLetter = (sign: string | undefined) => sign !== undefined && /[\p{L}\p{M}]/u.test(sign);
const isSpace = (sign: string | undefined) => sign !== undefined && /\s/u.test(sign);

/** In Bangla, endings like "of" and "to" are written together with the name. */
const endings = ["\u09af\u09bc\u09c7\u09b0", "\u09c7\u09b0", "\u09a6\u09c7\u09b0", "\u09b0", "\u0995\u09c7", "\u09b0\u09c7", "\u09b0\u09be", "\u0993", "\u0987"].map((ending) => [...ending]);

/**
 * Finds each place where parts of the name follow each other, like "Al-Jubayer Abdullah", and puts something else there.
 *
 * One pattern for this can freeze the server: with the name "Jo Jojo", a text like "jojojojo" can be split in very many
 * ways, and a pattern tries all of them. So this reads the text once from its end, and notes for each place how far a
 * chain that begins there can go. The time grows with the length of the text only.
 */
export function replaceChains(text: string, parts: string[], replace: (words: FoundPart[], chain: string) => string): string {
  const signs = Array.from(text);
  const letters = signs.map(smallSign);
  const partsBySign = Map.groupBy(
    parts.map((part) => [...part]).toSorted((a, b) => b.length - a.length),
    ([first]) => first,
  );
  const partsAt = (place: number) => (partsBySign.get(letters[place]) ?? []).filter((part) => part.every((sign, index) => letters[place + index] === sign));

  /** Whether a word may end before this place. */
  const isEnd = (place: number, word: () => string) =>
    !isLetter(signs[place]) ||
    (letters[place] === "s" && !isLetter(signs[place + 1]) && mayHaveS(word())) ||
    endings.some((ending) => ending.every((sign, index) => signs[place + index] === sign) && !isLetter(signs[place + ending.length]));

  /** Where the longest chain ends that begins at each place. 0 means that none begins there. */
  const chainEnds = new Array<number>(signs.length + 4).fill(0);
  for (let place = signs.length - 1; place >= 0; place -= 1) {
    for (const part of partsAt(place)) {
      const next = place + part.length;
      // Between two parts stands nothing, one of these signs, or up to three spaces.
      const ends = [chainEnds[next]!];
      if (/[._'-]/.test(signs[next] ?? "")) ends.push(chainEnds[next + 1]!);
      for (let spaces = 1; spaces <= 3 && isSpace(signs[next + spaces - 1]); spaces += 1) ends.push(chainEnds[next + spaces]!);
      if (isEnd(next, () => signs.slice(place, next).join(""))) ends.push(next);
      chainEnds[place] = Math.max(chainEnds[place]!, ...ends);
    }
  }

  let result = "";
  let done = 0;
  for (let place = 0; place < signs.length; place += 1) {
    const end = chainEnds[place]!;
    if (end === 0 || isLetter(signs[place - 1])) continue;
    result += signs.slice(done, place).join("");
    const chain = signs.slice(place, end).join("");
    result += replace(wordsIn(place, end), chain);
    done = end;
    place = end - 1;
  }
  return result + signs.slice(done).join("");

  /** The parts in a chain, the longest one first at each place. Their places count from the start of the chain. */
  function wordsIn(from: number, to: number): FoundPart[] {
    const words: FoundPart[] = [];
    let start = 0;
    for (let place = from; place < to; ) {
      const length = partsAt(place).find((part) => place + part.length <= to)?.length;
      const word = signs.slice(place, place + (length ?? 1)).join("");
      if (length) words.push({ word, start, end: start + word.length });
      start += word.length;
      place += length ?? 1;
    }
    return words;
  }
}
