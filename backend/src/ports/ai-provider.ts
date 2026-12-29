/** One free model of a company that answers questions. */
export interface AiProvider {
  /** Names the company and the model, like "groq/openai/gpt-oss-120b". */
  readonly id: string;
  /** Like "Groq". People see it under the answer. */
  readonly company: string;
  /**
   * Our own limit of questions a day for all models of the company together, so free credit for a month lasts for the
   * whole month. Null when the company itself starts again every day.
   */
  readonly questionsPerDay: number | null;
  /** Some companies may not be used for visitors from everywhere. Null when the country is unknown. */
  mayServe(country: string | null): boolean;
  /** Throws `AiProviderFailed` when there is no answer, whatever the reason is. */
  ask(question: AiQuestion): Promise<AiAnswer>;
}

/** All that a company gets to see. There is no place for who asks. */
export interface AiQuestion {
  /** What we want from the model. It comes from our own code only. */
  instructions: string;
  /** The conversation, oldest first. The last one waits for an answer. */
  messages: { role: "user" | "assistant"; text: string }[];
}

export interface AiAnswer {
  text: string;
  /** The answer reached the longest length and stops in the middle. */
  isCut: boolean;
}

export type AiFailure =
  /** Too many questions, or the free part of the day is used up. */
  | "used_up"
  /** The key is wrong, or the model is gone. Somebody has to look at the settings. */
  | "misconfigured"
  /** This question got no answer, but another one can. */
  | "refused"
  /** No answer in time. */
  | "slow"
  /** The company has a problem, or cannot be reached. */
  | "down";

export class AiProviderFailed extends Error {
  override readonly name = "AiProviderFailed";
  readonly reason: AiFailure;
  /** Until when it makes no sense to ask again, when the company says so. */
  readonly restUntil: Date | null;
  /** The other models of this company have the same problem, like a wrong key or no credit. */
  readonly isForCompany: boolean;

  /** `detail` is for the admin page. It must hold nothing of the question and nothing of the key. */
  constructor(reason: AiFailure, detail: string, restUntil: Date | null = null, isForCompany = false) {
    super(detail);
    this.reason = reason;
    this.restUntil = restUntil;
    this.isForCompany = isForCompany;
  }
}
