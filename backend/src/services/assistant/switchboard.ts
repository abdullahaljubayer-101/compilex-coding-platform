import { longestSearchMs, restSeconds } from "../../policies/ai-budgets.ts";
import { AiProviderFailed, type AiAnswer, type AiProvider, type AiQuestion } from "../../ports/ai-provider.ts";
import type { AiRest, AiRestRepository } from "../../ports/ai-rest-repository.ts";
import type { Clock } from "../../ports/clock.ts";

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

export function createSwitchboard(providers: AiProvider[], rests: AiRestRepository, clock: Clock): Switchboard {
  /** The companies for this visitor, and which of them rest. */
  async function lookUp(country: string | null) {
    const allowed = providers.filter((provider) => provider.mayServe(country));
    const resting = (await rests.list()).filter(({ until }) => until > clock());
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

  return {
    look,

    async ask(question, country) {
      const startedAt = performance.now();
      const { awake } = await lookUp(country);
      let wasAsked = false;
      for (const provider of awake) {
        if (performance.now() - startedAt > longestSearchMs) break;
        try {
          wasAsked = true;
          return { answer: await provider.ask(question), company: provider.company };
        } catch (error) {
          if (!(error instanceof AiProviderFailed)) throw error;
          const { reason, message, restUntil } = error;
          const until = restUntil ?? new Date(clock().getTime() + restSeconds[reason] * 1000);
          if (until > clock()) await rests.save({ provider: provider.id, until, reason, detail: message });
        }
      }
      const why = await look(country);
      return { wasAsked, why: why === "ready" ? null : why };
    },
  };
}
