import type { Payer, Pool } from "./run-budgets.ts";

/**
 * Questions to the assistant in one day. All companies together give more free answers than that, so these limits are
 * usually reached first. The demo and the real accounts have a part of their own, so one can never use up the other.
 */
export const questionsPerDay: Record<Pool, Record<Payer, number>> = {
  live: { each: 20, address: 60, everyone: 120 },
  demo: { each: 10, address: 50, everyone: 80 },
};

/**
 * Vercel gives $5 of credit a month, and not a new part every day. The largest question that this site can send costs
 * less than $0.003, so 50 a day stay below $5 also in a month with 31 days.
 */
export const gatewayQuestionsPerDay = 50;

/** How long a company is left alone after a problem, when it does not say it itself. */
export const restSeconds = { used_up: 60, slow: 120, down: 120, misconfigured: 3_600, refused: 0 };

/** After this time no other company is asked, because the person waits already. */
export const longestSearchMs = 45_000;

/** What goes along from the chat, so the assistant knows what it is about. */
export const maxEarlierMessages = 6;
