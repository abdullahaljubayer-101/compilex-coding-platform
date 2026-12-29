import { z } from "zod";

/** The database refuses to look for anything else, and an address can hold any text. */
export const isId = (text: string): boolean => z.uuid().safeParse(text).success;
