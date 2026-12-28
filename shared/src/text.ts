import { z } from "zod";

/** Any text that is kept or searched. Our database cannot store the null character, and nobody can type it. */
export const storableTextSchema = z
  .string()
  .refine((text) => !text.includes("\0"), "This holds an invisible character that cannot be saved. Please remove it");

/** Characters that turn the direction of a text around, so a line can look like another one. */
const direction = "\\u202A-\\u202E\\u2066-\\u2069";
const strange = "This contains characters that cannot be shown";

/** One line, like a title. */
export const lineSchema = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, min === 1 ? "Please fill this in" : `Use at least ${min} characters`)
    .max(max, `Use at most ${max} characters`)
    .regex(new RegExp(`^[^\\p{Cc}\\p{Zl}\\p{Zp}${direction}]*$`, "u"), strange);

/** Text with paragraphs. */
export const textSchema = (min: number, max: number) =>
  z
    .string()
    .transform((text) => text.replaceAll(/\r\n?/g, "\n").trim())
    .pipe(
      z
        .string()
        .min(min, min === 1 ? "Please fill this in" : `Use at least ${min} characters`)
        .max(max, `Use at most ${max} characters`)
        .regex(new RegExp(`^(?:[^\\p{Cc}${direction}]|[\\n\\t])*$`, "u"), strange),
    );
