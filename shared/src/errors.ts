import { z } from "zod";

/** Every code that the API can answer with. The frontend decides by code, never by message. */
export const errorCodes = [
  "invalid_input",
  "sign_in_needed",
  "second_step_needed",
  "wrong_credentials",
  "wrong_code",
  "not_allowed",
  "demo_limited",
  "two_step_needed",
  "not_found",
  "too_large",
  "too_many_requests",
  "demo_full",
  "unavailable",
  /** All machines are taken right now. */
  "judge_busy",
  /** The free computing time of everyone is used up. */
  "judge_used_up",
  /** Code cannot run here at the moment. */
  "judge_unavailable",
  /** The assistant has no free answers left for now. */
  "assistant_used_up",
  /** No AI company answers, or none is set up. */
  "assistant_unavailable",
  /** The person has to read the notice about the assistant first. */
  "agreement_needed",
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
