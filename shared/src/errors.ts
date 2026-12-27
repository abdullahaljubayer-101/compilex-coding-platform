import { z } from "zod";

/** Every code that the API can answer with. The frontend decides by code, never by message. */
export const errorCodes = [
  "invalid_input",
  "not_found",
  "too_large",
  "unavailable",
  "internal_error",
] as const;

/** The one shape of every error answer. `fields` maps the name of an input to what is wrong with it. */
export const errorBodySchema = z.object({
  error: z.object({
    code: z.enum(errorCodes),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
    requestId: z.string(),
  }),
});

export type ErrorCode = (typeof errorCodes)[number];
export type ErrorBody = z.infer<typeof errorBodySchema>;
