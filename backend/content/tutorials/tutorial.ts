import type { ExampleLanguage } from "@compilex/shared";
import type { Picture } from "../courses/course.ts";

/**
 * A guide from an empty folder to something that works. A test follows every one of them: it writes the files, runs the
 * commands in their order and compares what they print.
 */
export interface Tutorial {
  /** Part of the address of the page. It never changes, because people save it. */
  slug: string;
  title: string;
  /** One or two sentences for the card. */
  summary: string;
  tags: string[];
  /** What the reader has at the end, in one or two sentences. */
  result: string;
  writtenIn: string;
  versions: { name: string; version: string }[];
  /** What has to be there before the first step. */
  needs: string[];
  sections: { title: string; content: Step[] }[];
  /** The slugs of problems that fit. */
  practice?: string[];
}

/** Texts have the same marks as in the lessons. */
export type Step = string | File | Commands | Program | { pictures: Picture[] };

/** The whole file, as it is after this step. */
export interface File {
  file: string;
  language: ExampleLanguage;
  code: string;
}

/** What the reader types into the terminal. */
export interface Commands {
  language: "shell";
  code: string;
  /** What is printed, or the part of it that matters. Parts that differ on each computer stay out of it. */
  prints?: string;
  /** The program does not end by itself, so the next commands need a second terminal. */
  keepsRunning?: true;
}

/** A small program that only explains something. It belongs to no file. */
export interface Program {
  language: "javascript";
  code: string;
  prints: string;
}
