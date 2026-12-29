import type { AiProvider } from "../../ports/ai-provider.ts";
import type { Clock } from "../../ports/clock.ts";
import { gatewayQuestionsPerDay } from "../../policies/ai-budgets.ts";
import { mayUseGemini } from "./countries.ts";
import { createOpenAiProvider, type Model } from "./openai-compatible.ts";

/** The keys are optional, and a company without a key is never asked. */
export interface AiKeys {
  AI_GATEWAY_API_KEY?: string | undefined;
  GEMINI_API_KEY?: string | undefined;
  GROQ_API_KEY?: string | undefined;
  OPENROUTER_API_KEY?: string | undefined;
  CLOUDFLARE_ACCOUNT_ID?: string | undefined;
  CLOUDFLARE_AI_TOKEN?: string | undefined;
}

/**
 * Every model that this site can use, in the order in which they are asked. A company is here only when its requests
 * stop as soon as the free part is used up. Never add another one without checking that: `docs/AI-PROVIDERS.md` says
 * what was checked and why the order is like this, and a test compares every request with a list of its own.
 */
export function createFreeModels(keys: AiKeys, clock: Clock, send: typeof fetch = fetch): AiProvider[] {
  const { AI_GATEWAY_API_KEY, GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_AI_TOKEN } = keys;
  const models: Model[] = [];

  if (AI_GATEWAY_API_KEY) {
    // Vercel only passes the text on. These are the companies that run the model, that do not train with the text, and
    // whose terms allow a website for others.
    const runBy = { "openai/gpt-oss-120b": ["baseten", "bedrock"], "openai/gpt-oss-20b": ["bedrock"] };
    for (const [model, only] of Object.entries(runBy)) {
      models.push({
        company: "Vercel",
        url: "https://ai-gateway.vercel.sh/v1/chat/completions",
        key: AI_GATEWAY_API_KEY,
        model,
        options: {
          max_tokens: maxAnswerTokens,
          reasoning: { effort: "low", exclude: true },
          providerOptions: { gateway: { only, disallowPromptTraining: true } },
        },
        questionsPerDay: gatewayQuestionsPerDay,
      });
    }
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
  if (CLOUDFLARE_ACCOUNT_ID && CLOUDFLARE_AI_TOKEN) {
    models.push({
      company: "Cloudflare",
      url: `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/ai/v1/chat/completions`,
      key: CLOUDFLARE_AI_TOKEN,
      model: "@cf/google/gemma-4-26b-a4b-it",
      // Gemma knows no "low". It thinks or it does not.
      options: { max_completion_tokens: maxAnswerTokens, chat_template_kwargs: { enable_thinking: false } },
    });
  }
  if (OPENROUTER_API_KEY) {
    // The company behind the second model may keep the text and train with it. The notice says so.
    for (const [model, data_collection] of [["z-ai/glm-5.3:free", "deny"], ["prime-intellect/intellect-4:free", "allow"]] as const) {
      models.push({
        company: "OpenRouter",
        url: "https://openrouter.ai/api/v1/chat/completions",
        key: OPENROUTER_API_KEY,
        model,
        options: {
          max_tokens: maxAnswerTokens,
          reasoning: { effort: "low", exclude: true },
          // Nothing that costs money, also if the model changes.
          provider: { data_collection, max_price: { prompt: 0, completion: 0 } },
        },
        sharesDay: true,
      });
    }
  }
  if (GEMINI_API_KEY) {
    // The last one, because Google may use the text of the free service, and people there may read it.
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
  return models.map((model) => createOpenAiProvider(model, clock, send));
}

/** Most of the models think before they answer, and that counts too. The answers themselves are asked to be much shorter. */
const maxAnswerTokens = 1_200;
