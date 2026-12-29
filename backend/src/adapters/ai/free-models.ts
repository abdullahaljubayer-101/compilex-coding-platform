import type { AiProvider } from "../../ports/ai-provider.ts";
import type { Clock } from "../../ports/clock.ts";
import { mayUseGemini } from "./countries.ts";
import { createOpenAiProvider, type Model } from "./openai-compatible.ts";

/** The keys are optional, and a company without a key is never asked. */
export interface AiKeys {
  GEMINI_API_KEY?: string | undefined;
  GROQ_API_KEY?: string | undefined;
  OPENROUTER_API_KEY?: string | undefined;
  CLOUDFLARE_ACCOUNT_ID?: string | undefined;
  CLOUDFLARE_AI_TOKEN?: string | undefined;
}

/**
 * Every model that this site can use, in the order in which they are asked. All of them are free without a payment
 * card. Never add a paid one here: `docs/AI-PROVIDERS.md` says what was checked, and a test compares every request
 * with a list of its own.
 */
export function createFreeModels(keys: AiKeys, clock: Clock, send: typeof fetch = fetch): AiProvider[] {
  const { GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_AI_TOKEN } = keys;
  const models: Model[] = [];

  if (GEMINI_API_KEY) {
    models.push({
      company: "Google",
      url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      key: GEMINI_API_KEY,
      model: "gemini-3.5-flash-lite",
      options: { max_tokens: maxAnswerTokens, reasoning_effort: "low" },
      dayEndsIn: "America/Los_Angeles",
      mayServe: mayUseGemini,
    });
  }
  if (GROQ_API_KEY) {
    // The limits count for each model, so the second one is a real reserve.
    for (const model of ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]) {
      models.push({
        company: "Groq",
        url: "https://api.groq.com/openai/v1/chat/completions",
        key: GROQ_API_KEY,
        model,
        options: { max_completion_tokens: maxAnswerTokens, reasoning_effort: "low", include_reasoning: false },
      });
    }
  }
  if (OPENROUTER_API_KEY) {
    for (const model of ["z-ai/glm-5.3:free", "prime-intellect/intellect-4:free"]) {
      models.push({
        company: "OpenRouter",
        url: "https://openrouter.ai/api/v1/chat/completions",
        key: OPENROUTER_API_KEY,
        model,
        options: {
          max_tokens: maxAnswerTokens,
          // Only companies that do not collect the text, and nothing that costs money, also if the model changes.
          provider: { data_collection: "deny", max_price: { prompt: 0, completion: 0 } },
        },
      });
    }
  }
  if (CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_AI_TOKEN) {
    models.push({
      company: "Cloudflare",
      url: `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`,
      key: CLOUDFLARE_AI_TOKEN,
      model: "@cf/google/gemma-4-26b-a4b-it",
      options: { max_completion_tokens: maxAnswerTokens },
    });
  }
  return models.map((model) => createOpenAiProvider(model, clock, send));
}

/** The models think before they answer, and that counts too. The answers themselves are asked to be much shorter. */
const maxAnswerTokens = 1_200;
