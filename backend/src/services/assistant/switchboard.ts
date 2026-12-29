import { longestSearchMs, restSeconds } from "../../policies/ai-budgets.ts";
import { AiProviderFailed, type AiAnswer, type AiProvider, type AiQuestion } from "../../ports/ai-provider.ts";
import type { AiRest } from "../../ports/ai-rest-repository.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database } from "../../ports/database.ts";
import { dayOf, daysLater, startOf } from "../days.ts";

/** Asks one AI company after the other until one of them answers. */
export interface Switchboard {
  ask(question: AiQuestion, country: string | null): Promise<Found | NotFound>;
  look(country: string | null): Promise<"ready" | "off" | Resting>;
}

export interface Found {
  answer: AiAnswer;
  company: string;
}

export interface NotFound {
  /** Whether a company has seen the question. */
  wasAsked: boolean;
  /** Null when the companies work, but did not answer this question. "off" when there is none. */
  why: "off" | Resting | null;
}

/** Nobody can answer before `backAt`. */
export interface Resting {
  isUsedUp: boolean;
  backAt: Date;
}

/** The counter of all questions of a day to one company. */
export const questionsTo = (company: string) => `ai:company:${company.toLowerCase()}`;

export function createSwitchboard(providers: AiProvider[], database: Database, clock: Clock): Switchboard {
  const { aiRests } = database.repositories;

  /** The companies for this visitor, and which of them rest. */
  async function lookUp(country: string | null) {
    const allowed = providers.filter((provider) => provider.mayServe(country));
    const resting = (await aiRests.list()).filter(({ until }) => until > clock());
    const restOf = ({ id }: AiProvider): AiRest | undefined => resting.find(({ provider }) => provider === id);
    return { allowed, awake: allowed.filter((provider) => !restOf(provider)), rests: allowed.flatMap((provider) => restOf(provider) ?? []) };
  }

  async function look(country: string | null): Promise<"ready" | "off" | Resting> {
    const { allowed, awake, rests } = await lookUp(country);
    if (allowed.length === 0) return "off";
    if (awake.length > 0) return "ready";
    // Without this, a wrong key in the settings would look like a break of an hour, again and again.
    const comingBack = rests.filter(({ reason }) => reason !== "misconfigured");
    if (comingBack.length === 0) return "off";
    return {
      isUsedUp: comingBack.some(({ reason }) => reason === "used_up"),
      backAt: new Date(Math.min(...comingBack.map(({ until }) => until.getTime()))),
    };
  }

  /** Counts a question to a company with a limit of our own. False when nothing is left for today. */
  async function mayAsk({ company, questionsPerDay }: AiProvider): Promise<boolean> {
    if (questionsPerDay === null) return true;
    const bucket = questionsTo(company);
    return database.transaction(async ({ usage }) => {
      await usage.lock();
      const today = dayOf(clock());
      const used = (await usage.read([bucket], today)).find(({ day }) => day === today)?.runs ?? 0;
      if (used >= questionsPerDay) return false;
      await usage.add([bucket], today, { runs: 1, cpuMs: 0 });
      return true;
    });
  }

  function dayIsOver({ questionsPerDay }: AiProvider): AiProviderFailed {
    const tomorrow = startOf(daysLater(dayOf(clock()), 1));
    return new AiProviderFailed("used_up", `Our own limit of ${questionsPerDay} questions a day is reached`, tomorrow, true);
  }

  /** Lets the model rest, or all models of the company when they share the problem. Says which ones. */
  async function rest(provider: AiProvider, { reason, message, restUntil, isForCompany }: AiProviderFailed): Promise<string[]> {
    const until = restUntil ?? new Date(clock().getTime() + restSeconds[reason] * 1000);
    if (until <= clock()) return [];
    const ids = providers.filter(({ id, company }) => id === provider.id || (isForCompany && company === provider.company)).map(({ id }) => id);
    for (const id of ids) await aiRests.save({ provider: id, until, reason, detail: message });
    return ids;
  }

  return {
    look,

    async ask(question, country) {
      const startedAt = performance.now();
      const { awake } = await lookUp(country);
      let wasAsked = false;
      const resting = new Set<string>();
      for (const provider of awake) {
        if (resting.has(provider.id)) continue;
        if (performance.now() - startedAt > longestSearchMs) break;
        try {
          if (!(await mayAsk(provider))) throw dayIsOver(provider);
          wasAsked = true;
          return { answer: await provider.ask(question), company: provider.company };
        } catch (error) {
          if (!(error instanceof AiProviderFailed)) throw error;
          for (const id of await rest(provider, error)) resting.add(id);
        }
      }
      const why = await look(country);
      return { wasAsked, why: why === "ready" ? null : why };
    },
  };
}
