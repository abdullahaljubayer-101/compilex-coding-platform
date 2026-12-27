# AI providers

Checked on 27 December 2026 on each provider's own pages. Free limits change often, so they are checked again before the assistant is built.

## Result

| Provider | Free use | Card needed | Can it charge? | Decision |
|---|---|---|---|---|
| Vercel AI Gateway | $5 of credit a month, chosen models only | **It can be.** The error list has "The team must add a valid payment method before using free credits" | Not without buying credits. Automatic top-up is off by default | **Left out** |
| Google Gemini API | Free models with limits shown only in AI Studio | Not for the free tier. A billing account is needed only to move up | No, while the project has no billing | **1st**, not for visitors in the EEA, Switzerland or the UK |
| Groq | 100 requests a day and 200,000 tokens a day for each model | The docs ask for a card only when upgrading | No, while on the free plan | **2nd** |
| OpenRouter `:free` models | 50 requests a day, 20 a minute | Not stated | No, while no credits are bought and top-up is off | **3rd** |
| Cloudflare Workers AI | 10,000 "neurons" a day | Not stated on the pages read | No, on Workers Free "further operations will fail with an error" | **4th**, a suggestion |
| Cerebras | $5 once, for 30 days | Yes | - | Left out |
| Mistral | Free limits not found on the official pages | Unknown | Pay as you go | Left out |

## Details and links

**Vercel AI Gateway.** [Pricing](https://vercel.com/docs/ai-gateway/pricing), [errors](https://vercel.com/docs/ai-gateway/faq). The page with the free models shows no clear list in the version read here, and one user reports that a model marked as free was refused ([thread](https://community.vercel.com/t/deepseek-1017-free-credits-marked-eligible-but-api-and-playground-return-403/50926)). Buying any credit ends the free monthly credit.

**Google Gemini.** [Prices](https://ai.google.dev/gemini-api/docs/pricing), [limits](https://ai.google.dev/gemini-api/docs/rate-limits), [terms](https://ai.google.dev/gemini-api/terms).

- On the free tier Google uses the text to improve its products, people may read it, and the terms say "Do not submit sensitive, confidential, or personal information".
- "You may use only Paid Services when making API Clients available to users in the European Economic Area, Switzerland, or the United Kingdom." So the API skips Gemini when the visitor's country (from Vercel's country header) is one of these, or is unknown.
- The price page read here is from June 2026. It lists `gemini-3.5-flash` and `gemini-3.1-flash-lite` as free. To be checked again.

**Groq.** [Limits](https://console.groq.com/docs/rate-limits), [billing](https://console.groq.com/docs/billing-faqs), [terms](https://console.groq.com/docs/legal/services-agreement). Models: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b`. Groq may not train on the text.

**OpenRouter.** [Limits](https://openrouter.ai/docs/api-reference/limits), [FAQ](https://openrouter.ai/docs/faq), [privacy](https://openrouter.ai/docs/guides/privacy/provider-logging). It says free models are usually not suitable for production, so it comes late. The account setting that blocks providers who train on text must be on. The list of free models changes, so they are chosen when the assistant is built.

**Cloudflare Workers AI.** [Prices](https://developers.cloudflare.com/workers-ai/platform/pricing/), [data use](https://developers.cloudflare.com/workers-ai/platform/data-usage/). One answer with `gpt-oss-20b` (about 1,500 tokens in, 500 out) costs about 41 neurons, so about 240 answers a day. Cloudflare does not train on the text.

**Age.** The terms of Gemini and Groq ask users of the API to be 18 or older, and Gemini's also forbid apps that are likely to be used by people under 18. The first message therefore asks for two things: that the notice was read, and that the person is 18 or older.

## Protection against cost

- A fixed list of free models in code. A test fails if a model outside the list is used.
- No paid fallback and no automatic top-up. The handover notes tell the person who deploys never to add a card or credits to these accounts.
- Answers of 600 tokens at most. Input of 8,000 characters at most.
- Limits in the database:

| Who | Messages a day |
|---|---|
| One real person | 20 |
| One demo visitor | 10, and 20 for each IP address |
| All demo visitors | 80 |
| The whole site | 200 |

## Switching

For each message the service goes through the list. It skips a provider that has no key, is not allowed for the country, or is resting. On "too many requests", "no credit", a server error or 20 seconds without an answer, it notes how long the provider should rest and tries the next one. When none is left, the page says "The free AI credit is used up for now" and when to try again.

## Safety

- Before the first message, a notice says which companies may receive the text and that Google may use it to improve its products.
- We send only the message, the code, the problem text and the last few messages. Never a name, an email or a CV. Email addresses and phone numbers inside the text are replaced first.
- Answers are shown as safe Markdown without HTML, images or automatic links. The assistant has no tools and sees no other person's data.
- On a problem page it is told to give hints only. The correct solution and the hidden tests are never in its text, so it cannot leak them. It can still work out a solution by itself, and no instruction prevents that fully.
