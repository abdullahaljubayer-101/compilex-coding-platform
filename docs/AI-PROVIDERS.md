# AI providers

Checked again on 29 December 2026 on the pages of each company. Most of them were read as a stored copy from the same week, and three older ones are marked below. Free limits change often, so look at them again before making the accounts.

**My rule:** a company is allowed only if its requests stop when the free part is used up. A card is fine where a free service needs one, but there must never be an automatic charge.

## Result

| Order | Company | Free part | Card | When it is used up | Confirmed? |
|---|---|---|---|---|---|
| 1 | Vercel AI Gateway | $5 of credit a month, only for models of the free tier | Yes, a payment method has to be added | Error 402. Topping up by itself is off by default | Yes |
| 2 | Groq | 100 requests and 200,000 tokens a day for each model | No. Adding one means the paid plan | Error 429 | Yes, on the limits page of my account |
| 3 | Cloudflare Workers AI | 10,000 "neurons" a day | No | "further operations will fail with an error" | Yes |
| 4 | OpenRouter, models with `:free` | 50 requests a day and 20 a minute, for all free models together | No | Error 429 | Yes, in a copy from 5 November |
| 5 | Google Gemini | Limits only in AI Studio | No | Error 429 | No numbers on the page |

**Why this order.** Vercel comes first: its limits are confirmed, its model is the best of the list, the companies behind it do not train with the text, and credit that nobody uses is lost at the end of the month. Groq has the same two models, so the answers stay alike, and it answered fastest in my test. Cloudflare has the largest confirmed free part, with a smaller model. OpenRouter comes after it, because free models can disappear any day and failed requests may count. Google is last, because it may use the text and people there may read it.

**Not allowed by the rule or not free any more:** Mistral ("no API usage" in the free mode), SambaNova (needs a payment method and bought credits), Cerebras ($5 once, for 30 days). I looked for another company that follows the rule and allows a public website, and found none.

## Are they enough for 200 questions a day?

200 is our own limit for all questions of a day: 120 for real accounts and 80 for the demo. Counted with confirmed numbers only, and without Google, for visitors who do not get it:

| Company | Longest questions | Ordinary questions |
|---|---|---|
| Vercel, our own limit | 50 | 50 |
| Cloudflare: a question with 3,200 tokens and an answer with 1,200 needs 62 neurons, an ordinary one about 30 | 160 | 330 |
| OpenRouter | 50 | 50 |
| **Together** | **260** | **430** |

So it is enough without Groq and Google, when Vercel, Cloudflare and OpenRouter have a key. Texts in Bangla need more tokens for each letter, so Cloudflare gives fewer answers to them. Without Cloudflare, only 100 are sure.

My own site runs without a key for Vercel for now. Groq answers first there, with 100 questions a day for each of its two models, and Cloudflare and Google take over.

## The models

This list is also in `backend/src/adapters/ai/free-models.ts`, and nothing else can be used. A test compares each request with it.

| Order | Company | Model | How it is told to think |
|---|---|---|---|
| 1 | Vercel | `openai/gpt-oss-120b`, run by Baseten or Amazon Bedrock | `reasoning: { effort: "low", exclude: true }` |
| 2 | Vercel | `openai/gpt-oss-20b`, run by Amazon Bedrock | the same |
| 3 | Groq | `openai/gpt-oss-120b` | `reasoning_effort: "low"` |
| 4 | Groq | `openai/gpt-oss-20b` | the same |
| 5 | Cloudflare | `@cf/google/gemma-4-26b-a4b-it` | `chat_template_kwargs: { enable_thinking: false }` |
| 6 | OpenRouter | `z-ai/glm-5.3:free` | `reasoning: { effort: "low", exclude: true }`. It cannot be switched off, and "max" would be the default |
| 7 | OpenRouter | `prime-intellect/intellect-4:free` | the same. It knows low, high and max |
| 8 | Google | `gemini-3.5-flash-lite` | `reasoning_effort: "low"` |

What a model thinks counts for the 1,200 tokens of an answer. Without these settings, an answer could be empty or stop in the middle. `npm run ask-ai --workspace backend` says when that happens.

## Details and links

**Vercel AI Gateway.** [Pricing](https://vercel.com/docs/ai-gateway/pricing), [errors](https://vercel.com/docs/ai-gateway/faq), [limits](https://vercel.com/docs/ai-gateway/rate-limits), [budgets](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets), [no training](https://vercel.com/docs/ai-gateway/security-and-compliance/disallow-prompt-training), [thinking](https://vercel.com/docs/ai-gateway/sdks-and-apis/openai-chat-completions/reasoning), [terms](https://vercel.com/legal/terms). Read as copies from 28 and 29 December 2026.

| What I had found before | What the pages say |
|---|---|
| $5 of free credit every month, after a payment method is added | Yes. Without one: error 403 with `customer_verification_required` |
| It works only with models of the free tier | Yes. Another model: error 403 that names the free tier |
| Without credit, requests fail with 402 | Yes. A budget that is used up gives 402 too |
| Topping up by itself is off | Yes, "disabled by default" |
| Buying credit ends the free monthly credit | Yes: "the monthly free credit no longer applies" |

- The pages of both models say that they are in the free tier: [gpt-oss-120b](https://vercel.com/ai-gateway/models/openai/gpt-oss-120b), [gpt-oss-20b](https://vercel.com/ai-gateway/models/openai/gpt-oss-20b).
- Every request names the companies that may run the model. [Baseten](https://www.baseten.co/terms-and-conditions/) (copy from 27 October) allows products for end users and does not train with the text. [Amazon Bedrock](https://aws.amazon.com/bedrock/faqs/) does not train with it and does not give it to others, but may keep it for a short time to find abuse. Parasail is left out, because its terms allow only "your own internal business purposes", and so is DeepInfra, which does not allow to make the service available to third parties.
- The largest question that this site can send costs less than $0.003: 14,500 tokens at $0.15 for a million, and 1,200 at $0.60. Our own limit is 50 a day, so a month with 31 days stays below $5. An ordinary question costs about a tenth of a cent.
- The free tier has a lower limit for each model and minute, and the page gives no number. After 429 the next model answers.
- **Two pages say different things about training.** The page of the gateway: "Vercel does not train on your prompts". The general terms: on the free Hobby plan Vercel may use content for training, unless it is switched off in the team settings. It has to be off for this site, and the notice names both.

**Groq.** [Limits](https://console.groq.com/docs/rate-limits), [billing](https://console.groq.com/docs/billing-faqs), [terms](https://console.groq.com/docs/legal/services-agreement).

- The limits page of my free account says 10 requests a minute, 100 a day, 8,000 tokens a minute and 200,000 a day for each of the two models (30 December 2026). When Groq says 429, the next company answers.
- A card means the Developer plan, which takes money automatically. Never add one.
- Groq may not train on the text.
- **Not fully clear:** the terms say that the service is "not for consumer use", but also that it may be offered to the users of your own app. If the sign-up asks for a card, leave Groq out. The assistant works without it.

**Cloudflare Workers AI.** [Prices](https://developers.cloudflare.com/workers-ai/platform/pricing/), [data use](https://developers.cloudflare.com/workers-ai/platform/data-usage/), [model](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/).

- A million tokens cost 9,091 neurons for the question and 27,273 for the answer. The day starts at midnight UTC.
- Cloudflare does not train on the text.
- The page of the model lists `chat_template_kwargs`, but not what can be in it. Google's [page about Gemma 4](https://ai.google.dev/gemma/docs/capabilities/thinking) says that it thinks only with `enable_thinking`. We send `false`, so a change of the default does not matter. `npm run ask-ai --workspace backend` shows whether Cloudflare takes it.

**OpenRouter.** [Prices](https://openrouter.ai/pricing), [limits](https://openrouter.ai/docs/api-reference/limits) and [thinking](https://openrouter.ai/docs/use-cases/reasoning-tokens) (copies from 5 November 2026), [choice of companies](https://openrouter.ai/docs/guides/routing/provider-selection), [terms](https://openrouter.ai/terms).

- Each request asks for a highest price of 0. GLM is only asked at companies that do not collect the text (`data_collection: "deny"`).
- It takes requests without a card and without credits. Never buy any.
- `prime-intellect/intellect-4:free` works only when free models may keep the text and train with it. I allowed that in the privacy settings of the account, but not that texts are published. The notice tells people about it before their first question.
- **It is only a small reserve.** One company runs the free GLM for everybody. On 30 December 2026 it was busy and answered 429 four times out of four, so there is a second model.

**Google Gemini.** [Prices](https://ai.google.dev/gemini-api/docs/pricing), [limits](https://ai.google.dev/gemini-api/docs/rate-limits), [billing](https://ai.google.dev/gemini-api/docs/billing), [terms](https://ai.google.dev/gemini-api/terms), [countries](https://ai.google.dev/gemini-api/docs/available-regions).

- The page about limits names no numbers any more. It says that they are in AI Studio, and that the count of a day starts again at midnight in California.
- On the free tier Google uses the text to improve its products, people may read it, and the terms say "Do not submit sensitive, confidential, or personal information".
- For visitors in the European Economic Area, Switzerland and the United Kingdom, only the paid service is allowed. Some other countries, like China and Russia, are not on Google's list of countries. The API skips Gemini for all of them, and also when the country is unknown. It comes from a header that Vercel writes.
- The terms forbid apps that are "likely to be accessed by individuals under the age of 18". I know this risk and decided to keep Google. If Google blocks the key, the others go on, and only the admin page shows it.

**Age.** The terms of Gemini, Groq and OpenRouter ask for an age of 18 or older, and Vercel asks for 16. The first message therefore asks for two things: that the notice was read, and that the person is 18 or older.

## Protection against cost

- A fixed list of free models in code. A test fails if a model outside the list is used.
- No paid fallback and no automatic top-up. The next part says for each account what must never be switched on.
- Answers of 1,200 tokens at most, together with what the model thinks before it answers. Input of 8,000 characters at most.
- Limits in the database:

| Who | Messages a day |
|---|---|
| One real person | 20 |
| One demo visitor | 10, and 50 for each IP address |
| All demo visitors | 80 |
| The whole site | 200 |
| To Vercel, from everybody together | 50 |

### What must never be switched on

- **Vercel:** never buy credits, because that ends the free $5 a month. Keep auto-reload off, and give the key a budget of $5 a month.
- **Groq, Cloudflare, OpenRouter:** never add a payment card or credits.
- **Google:** the key comes from a project without billing, and billing stays off.
- A company whose sign-up asks for a card, other than Vercel, is left out.

After a change of a key, `npm run ask-ai --workspace backend` asks every model one short question and shows which of them work.

## Switching

For each message the service goes through the list. It skips a provider that has no key, is not allowed for the country, or is resting. On "too many requests", "no credit", a server error or 20 seconds without an answer, it notes how long the provider should rest and tries the next one. A problem that all models of a company share, like a wrong key or no credit, lets all of them rest. When none is left, the page says "The free AI credit is used up for now" and when to try again.

## Safety

- Before the first message, a notice says which companies may receive the text and that Google may use it to improve its products.
- We send only the message, the code, the problem text and the last few messages. Never a name, an email or a CV. Email addresses, phone numbers and the own name inside the text are replaced first. `services/assistant/redact.ts` has the exact rules, and the notice says the same.
- Answers are shown as safe Markdown without HTML, images or automatic links. The assistant has no tools and sees no other person's data.
- On a problem page it is told to give hints only. The correct solution and the hidden tests are never in its text, so it cannot leak them. It can still work out a solution by itself, and no instruction prevents that fully.
