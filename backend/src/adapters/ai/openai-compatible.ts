import { z } from "zod";
import { AiProviderFailed, type AiAnswer, type AiProvider, type AiQuestion } from "../../ports/ai-provider.ts";
import type { Clock } from "../../ports/clock.ts";

/** One model behind an address that speaks the "chat completions" language of OpenAI. All our companies do. */
export interface Model {
  company: string;
  url: string;
  key: string;
  model: string;
  /** What this company needs besides the question. */
  options: Record<string, unknown>;
  /** The time zone in which the free part of the day starts again. */
  dayEndsIn?: string;
  /** All models of the company use up the same free part of the day. */
  sharesDay?: boolean;
  questionsPerDay?: number;
  mayServe?: (country: string | null) => boolean;
}

const maxWaitMs = 20_000;
const [minute, hour, day] = [60_000, 60 * 60_000, 24 * 60 * 60_000];

/** Unknown parts are ignored. A company can also answer with "200 OK" and an error in the text. */
const answerSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullish() }), finish_reason: z.string().nullish() })).min(1),
});
const errorSchema = z.object({ error: z.object({ code: z.union([z.string(), z.number()]).nullish() }) });

export function createOpenAiProvider(definition: Model, clock: Clock, send: typeof fetch, waitMs = maxWaitMs): AiProvider {
  const { company, url, key, model, options, dayEndsIn = "UTC", sharesDay = false, questionsPerDay = null, mayServe = () => true } = definition;

  async function request({ instructions, messages }: AiQuestion): Promise<{ status: number; headers: Headers; text: string }> {
    const conversation = [{ role: "system", text: instructions }, ...messages];
    try {
      const response = await send(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, ...options, messages: conversation.map(({ role, text }) => ({ role, content: text })) }),
        // The key must never follow to another address.
        redirect: "error",
        signal: AbortSignal.timeout(waitMs),
      });
      return { status: response.status, headers: response.headers, text: await response.text() };
    } catch (error) {
      const isSlow = error instanceof DOMException && error.name === "TimeoutError";
      throw isSlow
        ? new AiProviderFailed("slow", `No answer within ${waitMs / 1000} seconds`)
        : new AiProviderFailed("down", "It could not be reached");
    }
  }

  function explain(status: number, headers: Headers, text: string): AiProviderFailed {
    const detail = `It answered with the error ${status}`;
    const isForToday = status === 402 || /per.?day|daily/i.test(text);
    if (status === 429 || status === 402) {
      return new AiProviderFailed("used_up", detail, restAfter(isForToday, headers), status === 402 || (isForToday && sharesDay));
    }
    // One company also says 403 when it does not like a question, and another one says 400 when the key is wrong.
    const isAboutQuestion = status === 403 && /moderat|flagged/i.test(text);
    const isAboutKey = [401, 403, 404].includes(status) || (status === 400 && /api.key.(not.valid|invalid)/i.test(text));
    // The key counts for all models. A 403 or 404 can also mean only this model, unless Vercel asks for a payment method.
    const isForCompany = status === 400 || status === 401 || /customer_verification_required/.test(text);
    if (isAboutKey && !isAboutQuestion) return new AiProviderFailed("misconfigured", detail, null, isForCompany);
    if (status >= 400 && status < 500 && status !== 408 && status !== 498) return new AiProviderFailed("refused", detail);
    return new AiProviderFailed("down", detail);
  }

  /** "Try again in 30 seconds" is not true when the free part of the whole day is used up. */
  function restAfter(isForToday: boolean, headers: Headers): Date {
    const now = clock().getTime();
    const asked = secondsIn(headers.get("retry-after"), now);
    const until = Math.max(now + (asked === null ? minute : asked * 1000), isForToday && asked === null ? endOfDay(now, dayEndsIn) : 0);
    return new Date(Math.min(until, now + day));
  }

  return {
    id: `${company.toLowerCase()}/${model}`,
    company,
    questionsPerDay,
    mayServe,

    async ask(question): Promise<AiAnswer> {
      const { status, headers, text } = await request(question);
      if (status !== 200) throw explain(status, headers, text);

      const body = parse(text);
      const failure = errorSchema.safeParse(body);
      if (failure.success) throw explain(Number(failure.data.error.code) || 500, headers, text);
      const answer = answerSchema.safeParse(body);
      if (!answer.success) throw new AiProviderFailed("down", "Its answer could not be read");

      const { message, finish_reason } = answer.data.choices[0]!;
      const said = clean(message.content ?? "");
      const isCut = finish_reason === "length";
      if (!said) throw new AiProviderFailed("refused", isCut ? "It thought for too long and gave no answer" : "Its answer was empty");
      return { text: said, isCut };
    },
  };
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Some models write down what they think. Characters that nobody can see, or that turn a text around, go too. */
const clean = (text: string) =>
  text
    .toWellFormed()
    .replace(/^\s*<think>[\s\S]*?(<\/think>|$)/, "")
    .replaceAll(/\r\n?/g, "\n")
    .replaceAll(/[^\P{Cc}\n\t]|[\u202A-\u202E\u2066-\u2069]/gu, "")
    .trim();

/** The header holds a number of seconds or a date. */
function secondsIn(header: string | null, now: number): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(1, Math.ceil(seconds));
  const time = Date.parse(header);
  return Number.isNaN(time) ? null : Math.max(1, Math.ceil((time - now) / 1000));
}

/** The next midnight in that time zone. In the two nights when the clock changes, it can be an hour off. */
function endOfDay(now: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" }).formatToParts(now);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return now + day - read("hour") * hour - read("minute") * minute;
}
