# AI providers

Checked again on 29 December 2026 on each provider's own pages. Some of these pages were read as a stored copy that was a few days or weeks old. Free limits change often, so look at them again before you make the accounts.

## Result

| Provider | Free use | Card needed | Can it charge? | Decision |
|---|---|---|---|---|
| Google Gemini API | Free models. The limits show only in AI Studio | Not for the free tier. A billing account is needed only to move up | No, while the project has no billing account | **1st**, but not in every country, see below |
| Groq | 100 requests a day and 200,000 tokens a day for each model | The docs ask for a payment method only for the upgrade | No, while on the free plan | **2nd** |
| OpenRouter `:free` models | 50 requests a day, 20 a minute | The price page says that the free plan has no payment | No, while no credits are bought | **3rd** |
| Cloudflare Workers AI | 10,000 "neurons" a day | "no credit card required" | No, on Workers Free "further operations will fail with an error" | **4th** |
| Vercel AI Gateway | $5 of credit a month, chosen models only | **It can be.** The error list has "The team must add a valid payment method before using free credits" | Not without buying credits | **Left out** |
| Cerebras | $5 once, for 30 days | Yes | - | Left out |
| Mistral | Free limits not found on the official pages | Unknown | Pay as you go | Left out |

## The models

This list is also in `backend/src/adapters/ai/free-models.ts`, and nothing else can be used. A test compares each request with it.

| Order | Provider | Model |
|---|---|---|
| 1 | Google Gemini | `gemini-3.5-flash-lite` |
| 2 | Groq | `openai/gpt-oss-120b` |
| 3 | Groq | `openai/gpt-oss-20b` |
| 4 | OpenRouter | `z-ai/glm-5.3:free` |
| 5 | OpenRouter | `prime-intellect/intellect-4:free` |
| 6 | Cloudflare | `@cf/google/gemma-4-26b-a4b-it` |

The limits of Groq count for each model, so its second model is a real reserve.

## Details and links

**Google Gemini.** [Prices](https://ai.google.dev/gemini-api/docs/pricing), [limits](https://ai.google.dev/gemini-api/docs/rate-limits), [billing](https://ai.google.dev/gemini-api/docs/billing), [terms](https://ai.google.dev/gemini-api/terms), [countries](https://ai.google.dev/gemini-api/docs/available-regions).

- The page about limits names no numbers any more. It says that they are in AI Studio, and that the count of a day starts again at midnight in California. Other websites report about 500 requests a day for `gemini-3.5-flash-lite` and only about 20 for the larger `gemini-3.8-flash`, which is why the small one is used.
- On the free tier Google uses the text to improve its products, people may read it, and the terms say "Do not submit sensitive, confidential, or personal information".
- For visitors in the European Economic Area, Switzerland and the United Kingdom, only the paid service is allowed. Some other countries, like China and Russia, are not on Google's list of countries. The API skips Gemini for all of them, and also when the country is unknown. It comes from a header that Vercel writes.

**Groq.** [Limits](https://console.groq.com/docs/rate-limits), [billing](https://console.groq.com/docs/billing-faqs), [terms](https://console.groq.com/docs/legal/services-agreement).

- Groq may not train on the text.
- **Not fully clear:** the terms say that the service is "not for consumer use", but also that it may be offered to the users of your own app. Its pages also do not say in one sentence that the free plan needs no card. If the sign-up asks for one, leave Groq out. The assistant works without it.

**OpenRouter.** [Prices](https://openrouter.ai/pricing), [limits](https://openrouter.ai/docs/api-reference/limits), [choice of providers](https://openrouter.ai/docs/guides/routing/provider-selection), [terms](https://openrouter.ai/terms).

- Each request asks only for companies that do not collect the text (`data_collection: "deny"`) and for a highest price of 0.
- Failed requests count too. Free models can disappear at any time, and then the next provider answers.
- **Not fully clear:** one part of the terms says that credits must be bought before the first request, while the price page has a free plan without payment. Do not buy credits. If it does not work without them, leave OpenRouter out.

**Cloudflare Workers AI.** [Prices](https://developers.cloudflare.com/workers-ai/platform/pricing/), [data use](https://developers.cloudflare.com/workers-ai/platform/data-usage/), [model](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/). One answer (about 1,500 tokens in, 500 out) costs about 27 neurons, so there are about 360 answers a day. The day starts at midnight UTC. Cloudflare does not train on the text.

**Vercel AI Gateway.** [Pricing](https://vercel.com/docs/ai-gateway/pricing), [errors](https://vercel.com/docs/ai-gateway/faq). It stays out because it can ask for a card.

**Age.** The terms of Gemini, Groq and OpenRouter ask for an age of 18 or older, and those of Gemini also forbid apps that are likely to be used by people under 18. The first message therefore asks for two things: that the notice was read, and that the person is 18 or older.

## Protection against cost

- A fixed list of free models in code. A test fails if a model outside the list is used.
- No paid fallback and no automatic top-up. The handover notes tell the person who deploys never to add a card or credits to these accounts.
- Answers of 1,200 tokens at most, together with what the model thinks before it answers. Input of 8,000 characters at most.
- Limits in the database:

| Who | Messages a day |
|---|---|
| One real person | 20 |
| One demo visitor | 10, and 50 for each IP address |
| All demo visitors | 80 |
| The whole site | 200 |

## Switching

For each message the service goes through the list. It skips a provider that has no key, is not allowed for the country, or is resting. On "too many requests", "no credit", a server error or 20 seconds without an answer, it notes how long the provider should rest and tries the next one. When none is left, the page says "The free AI credit is used up for now" and when to try again.

## Safety

- Before the first message, a notice says which companies may receive the text and that Google may use it to improve its products.
- We send only the message, the code, the problem text and the last few messages. Never a name, an email or a CV. Email addresses, phone numbers and the own name inside the text are replaced first. `services/assistant/redact.ts` has the exact rules, and the notice says the same.
- Answers are shown as safe Markdown without HTML, images or automatic links. The assistant has no tools and sees no other person's data.
- On a problem page it is told to give hints only. The correct solution and the hidden tests are never in its text, so it cannot leak them. It can still work out a solution by itself, and no instruction prevents that fully.
