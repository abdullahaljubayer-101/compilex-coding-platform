import { createCipheriv, createHmac } from "node:crypto";

/** Makes the same numbers for the same secret and name each time, and numbers that nobody else can guess. */
export interface Random {
  /** A whole number from `min` to `max`, both included. */
  between(min: number, max: number): number;
  pick<T>(choices: readonly T[]): T;
  /** The same things in another order. */
  shuffle<T>(things: readonly T[]): T[];
}

const bytesAtOnce = 6 * 8_192;

export function createRandom(secret: string, name: string): Random {
  // The key stream of a cipher. Big tests need 100,000 numbers, and a hash for each of them would take too long.
  const key = createHmac("sha256", secret).update(name).digest();
  const stream = createCipheriv("aes-256-ctr", key, Buffer.alloc(16));
  const zeros = Buffer.alloc(bytesAtOnce);
  let bytes = Buffer.alloc(0);
  let position = 0;

  const next = () => {
    if (position === bytes.length) {
      bytes = stream.update(zeros);
      position = 0;
    }
    position += 6;
    return bytes.readUIntBE(position - 6, 6) / 2 ** 48;
  };
  const between = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));

  return {
    between,
    pick: (choices) => choices[between(0, choices.length - 1)]!,
    shuffle(things) {
      const mixed = [...things];
      for (let last = mixed.length - 1; last > 0; last--) {
        const other = between(0, last);
        [mixed[last], mixed[other]] = [mixed[other]!, mixed[last]!];
      }
      return mixed;
    },
  };
}
