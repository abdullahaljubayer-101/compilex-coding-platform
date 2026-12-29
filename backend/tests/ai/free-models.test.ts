import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { assistantCompanies } from "@compilex/shared";
import { describe, expect, it, onTestFinished } from "vitest";
import { mayUseGemini } from "../../src/adapters/ai/countries.ts";
import { createFreeModels, type AiKeys } from "../../src/adapters/ai/free-models.ts";
import { createOpenAiProvider } from "../../src/adapters/ai/openai-compatible.ts";
import type { AiProviderFailed } from "../../src/ports/ai-provider.ts";

/** Written down a second time on purpose. A model may be added only after somebody has checked that it is free. */
const freeModels: Record<string, string[]> = {
  "https://ai-gateway.vercel.sh/v1/chat/completions": ["openai/gpt-oss-120b", "openai/gpt-oss-20b"],
  "https://api.groq.com/openai/v1/chat/completions": ["openai/gpt-oss-120b", "openai/gpt-oss-20b"],
  [`https://api.cloudflare.com/client/v4/accounts/${"a".repeat(32)}/ai/v1/chat/completions`]: ["@cf/google/gemma-4-26b-a4b-it"],
  "https://openrouter.ai/api/v1/chat/completions": ["z-ai/glm-5.3:free", "prime-intellect/intellect-4:free"],
  "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions": ["gemini-3.5-flash-lite"],
};
const allKeys = {
  AI_GATEWAY_API_KEY: "key-of-vercel",
  GEMINI_API_KEY: "key-of-google",
  GROQ_API_KEY: "key-of-groq",
  OPENROUTER_API_KEY: "key-of-openrouter",
  CLOUDFLARE_ACCOUNT_ID: "a".repeat(32),
  CLOUDFLARE_AI_TOKEN: "key-of-cloudflare",
} satisfies AiKeys;

const now = new Date("2027-01-10T12:00:00.000Z");
const question = { instructions: "Be short.", messages: [{ role: "user" as const, text: "What is a loop?" }] };
const saying = (content: string, finish_reason = "stop") => ({ choices: [{ message: { role: "assistant", content }, finish_reason }] });

interface Sent {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

/** Plays the companies and remembers what they were asked. */
function playCompanies(answer: () => Response = () => Response.json(saying("Hello"))) {
  const sent: Sent[] = [];
  const send: typeof fetch = (url, init) => {
    sent.push({ url: url as string, headers: init!.headers as Record<string, string>, body: JSON.parse(init!.body as string) });
    expect(init!.redirect).toBe("error");
    return Promise.resolve(answer());
  };
  return { sent, models: (keys: AiKeys = allKeys) => createFreeModels(keys, () => now, send) };
}

/** Where the first model of each company stands. */
const [vercel, groq, cloudflare, openRouter, google] = [0, 2, 4, 5, 7];

const failureOf = async (status: number, body: object | string, headers: Record<string, string> = {}, index = groq) => {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  const { models } = playCompanies(() => new Response(text, { status, headers }));
  return models()[index]!.ask(question).then(
    () => expect.unreachable(),
    (error: AiProviderFailed) => error,
  );
};
const minutesFromNow = ({ restUntil }: AiProviderFailed) => restUntil && (restUntil.getTime() - now.getTime()) / 60_000;

describe("the free models", () => {
  it("are the only ones that are ever asked", async () => {
    const { sent, models } = playCompanies();
    for (const model of models()) await model.ask(question);
    const asked = Object.entries(Object.groupBy(sent, ({ url }) => url)).map(([url, all]) => [url, all!.map(({ body }) => body["model"])]);
    expect(Object.fromEntries(asked)).toEqual(freeModels);
    expect(sent.map(({ url }) => url)).toEqual(Object.entries(freeModels).flatMap(([url, models]) => models.map(() => url)));
    // The notice names them in the same order, and none is missing there.
    expect([...new Set(models().map(({ company }) => company))]).toEqual(assistantCompanies);
  });

  it("get only the question and a longest length, and the key goes only to its own company", async () => {
    const { sent, models } = playCompanies();
    for (const model of models()) await model.ask(question);
    for (const { url, headers, body } of sent) {
      expect(body["messages"]).toEqual([{ role: "system", content: "Be short." }, { role: "user", content: "What is a loop?" }]);
      expect(body["max_tokens"] ?? body["max_completion_tokens"]).toBe(1_200);
      const company = ["vercel", "google", "groq", "openrouter", "cloudflare"].find((name) => url.includes(name));
      expect(headers).toEqual({ "Content-Type": "application/json", Authorization: `Bearer key-of-${company}` });
    }
    expect(sent.filter(({ url }) => url.includes("vercel")).map(({ body }) => body["providerOptions"])).toEqual([
      { gateway: { only: ["baseten", "bedrock"], disallowPromptTraining: true } },
      { gateway: { only: ["bedrock"], disallowPromptTraining: true } },
    ]);
    const max_price = { prompt: 0, completion: 0 };
    expect(sent.filter(({ url }) => url.includes("openrouter")).map(({ body }) => body["provider"])).toEqual([
      { data_collection: "deny", max_price },
      { data_collection: "allow", max_price },
    ]);
  });

  it("think only for a short time, or an answer would stop in the middle", async () => {
    const { sent, models } = playCompanies();
    for (const model of models()) await model.ask(question);
    const thinking = sent.map(({ body }) => body["reasoning"] ?? body["reasoning_effort"] ?? body["chat_template_kwargs"]);
    const low = { effort: "low", exclude: true };
    expect(thinking).toEqual([low, low, "low", "low", { enable_thinking: false }, low, low, "low"]);
  });

  it("cost less than the free credit of Vercel in every month", () => {
    const [first, second, ...others] = playCompanies().models();
    expect([first!.questionsPerDay, second!.questionsPerDay]).toEqual([50, 50]);
    for (const other of others) expect(other.questionsPerDay).toBeNull();
    // The highest prices for one token of the companies that may run the models, on 29 December 2026.
    const [input, output] = [0.15 / 1_000_000, 0.6 / 1_000_000];
    // Our instructions, the exercise and the question. One token is never less than one letter.
    const longest = 2_500 + 4_000 + 8_000;
    expect(31 * 50 * (longest * input + 1_200 * output)).toBeLessThan(5);
  });

  it("leave out every company without a key", () => {
    const { models } = playCompanies();
    expect(models({})).toEqual([]);
    expect(models({ GROQ_API_KEY: "x" }).map(({ company }) => company)).toEqual(["Groq", "Groq"]);
    expect(models({ CLOUDFLARE_AI_TOKEN: "x" })).toEqual([]);
  });

  it("ask Google only for visitors from countries where the free service is allowed", () => {
    const models = playCompanies().models();
    const others = models.filter(({ company }) => company !== "Google");
    const google = models.at(-1);
    for (const country of ["BD", "US", "IN", "JP"]) expect(google!.mayServe(country)).toBe(true);
    for (const country of [null, "", "XX", "DE", "FR", "NO", "IS", "LI", "CH", "GB", "RE", "GF", "CN", "RU"]) {
      expect(google!.mayServe(country), String(country)).toBe(false);
    }
    for (const other of others) expect(other.mayServe(null)).toBe(true);
    const europe = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH GB".split(" ");
    expect(europe.filter(mayUseGemini)).toEqual([]);
  });
});

describe("an answer", () => {
  const read = (content: string, finish?: string) => playCompanies(() => Response.json(saying(content, finish))).models()[groq]!.ask(question);

  it("comes without the thoughts of the model and without characters that nobody can see", async () => {
    expect(await read("<think>Hm, a loop.</think>\n\nA loop\r\nrepeats \u202Ecode\0.\n")).toEqual({ text: "A loop\nrepeats code.", isCut: false });
    expect(await read("Half a sen", "length")).toEqual({ text: "Half a sen", isCut: true });
  });

  it("that is empty or cannot be read is a failure", async () => {
    await expect(read(" ")).rejects.toMatchObject({ reason: "refused", message: "Its answer was empty" });
    const tooLong = { reason: "refused", message: "It thought for too long and gave no answer" };
    await expect(read("<think>I am still thinking", "length")).rejects.toMatchObject(tooLong);
    await expect(read("", "length")).rejects.toMatchObject(tooLong);
    expect(await failureOf(200, "<html>")).toMatchObject({ reason: "down" });
    expect(await failureOf(200, { choices: [] })).toMatchObject({ reason: "down" });
  });
});

describe("a failure", () => {
  it("says how long the company needs", async () => {
    expect(minutesFromNow(await failureOf(429, "", { "retry-after": "120" }))).toBe(2);
    expect(minutesFromNow(await failureOf(429, "", { "retry-after": "Sun, 10 Jan 2027 12:30:00 GMT" }))).toBe(30);
    expect(minutesFromNow(await failureOf(429, "slow down"))).toBe(1);
    expect(minutesFromNow(await failureOf(429, "", { "retry-after": "9999999" }))).toBe(24 * 60);
  });

  it("lasts until the next day of the company when the free part of the day is used up", async () => {
    expect(minutesFromNow(await failureOf(429, { error: { message: "Rate limit exceeded: free-models-per-day" } }, {}, openRouter))).toBe(12 * 60);
    expect(minutesFromNow(await failureOf(429, "you have used up your daily free allocation of 10,000 neurons", {}, cloudflare))).toBe(12 * 60);
    // Noon in London is four in the morning in California, where the day of Google starts.
    expect(minutesFromNow(await failureOf(429, "GenerateRequestsPerDayPerProjectPerModel-FreeTier", {}, google))).toBe(20 * 60);
    expect(minutesFromNow(await failureOf(402, "no credit", {}, openRouter))).toBe(12 * 60);
  });

  it("tells a problem with the settings from a problem with the question or the company", async () => {
    for (const status of [401, 403, 404]) expect(await failureOf(status, "")).toMatchObject({ reason: "misconfigured" });
    expect(await failureOf(400, "API key not valid. Please pass a valid API key.")).toMatchObject({ reason: "misconfigured" });
    for (const status of [400, 413, 422]) expect(await failureOf(status, "")).toMatchObject({ reason: "refused" });
    expect(await failureOf(403, "Your input was flagged by moderation")).toMatchObject({ reason: "refused" });
    for (const status of [408, 498, 500, 502, 503]) expect(await failureOf(status, "")).toMatchObject({ reason: "down" });
  });

  it("says whether the other models of the company have the same problem", async () => {
    const isShared = async (...given: Parameters<typeof failureOf>) => (await failureOf(...given)).isForCompany;
    // The credit and the budget of Vercel are for all models, and its limit for each minute is for one of them.
    expect(await isShared(402, { error: { type: "quota_for_entity_exceeded" } }, {}, vercel)).toBe(true);
    expect(await isShared(429, { error: { type: "rate_limit_exceeded" } }, {}, vercel)).toBe(false);
    expect(await isShared(403, { error: { type: "customer_verification_required" } }, {}, vercel)).toBe(true);
    expect(await isShared(403, "This model is not in the free tier", {}, vercel)).toBe(false);
    // Groq counts a day for each model, and OpenRouter for all free ones together.
    expect(await isShared(429, "tokens per day (TPD)", {}, groq)).toBe(false);
    expect(await isShared(429, "free-models-per-day", {}, openRouter)).toBe(true);
    expect(await isShared(429, "free-models-per-min", {}, openRouter)).toBe(false);
    expect(await isShared(401, "", {}, groq)).toBe(true);
    expect(await isShared(404, "", {}, groq)).toBe(false);
    expect(await isShared(503, "", {}, groq)).toBe(false);
  });

  it("is also found inside of an answer that looks fine", async () => {
    expect(await failureOf(200, { error: { code: 429, message: "free-models-per-day" } }, {}, openRouter)).toMatchObject({ reason: "used_up" });
    expect(await failureOf(200, { error: { code: "server_error", message: "Oops" } })).toMatchObject({ reason: "down" });
  });

  it("never repeats the question, the key or what the company wrote", async () => {
    const failure = await failureOf(400, "What is a loop? key-of-groq org_123");
    expect(failure.message).toBe("It answered with the error 400");
    expect(failure.cause).toBeUndefined();
  });

  it("comes in time from a company that never answers, and the key does not follow to another address", async () => {
    let visits = 0;
    const server = createServer((request, response) => {
      visits += 1;
      if (request.url === "/moved") response.writeHead(307, { Location: "/other" }).end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    onTestFinished(() => void server.close().closeAllConnections());
    const { port } = server.address() as AddressInfo;
    const at = (path: string) =>
      createOpenAiProvider({ company: "Test", url: `http://127.0.0.1:${port}${path}`, key: "k", model: "m", options: {} }, () => now, fetch, 200);

    await expect(at("/quiet").ask(question)).rejects.toMatchObject({ reason: "slow" });
    await expect(at("/moved").ask(question)).rejects.toMatchObject({ reason: "down" });
    expect(visits).toBe(2);
  });
});
