import { AiProviderFailed, type AiFailure, type AiProvider, type AiQuestion } from "../../src/ports/ai-provider.ts";

/**
 * Plays AI companies. Each one answers with its name, until a test gives it a problem. "First" has one model, and
 * "First 2" is another model of the same company.
 */
export function createTestAi(companies = ["First", "Second"], perDay: Record<string, number> = {}) {
  const asked: { company: string; question: AiQuestion }[] = [];
  // By the name of the model, so one model of a company can fail alone.
  const problems = new Map<string, () => AiProviderFailed>();
  const servedCountries = new Map<string, string[]>();
  let answer = { text: "A loop repeats code.", isCut: false };

  const providers = companies.map(
    (model): AiProvider => ({
      id: `${model.toLowerCase()}/free`,
      company: model.split(" ")[0]!,
      questionsPerDay: perDay[model.split(" ")[0]!] ?? null,
      mayServe: (country) => servedCountries.get(model)?.includes(country ?? "") ?? true,
      async ask(question) {
        asked.push({ company: model, question });
        // So that other requests can come in between, like in real life.
        await new Promise((resolve) => setImmediate(resolve));
        const problem = problems.get(model);
        if (problem) throw problem();
        return answer;
      },
    }),
  );
  return {
    providers,
    asked,
    breakDown(model: string, reason: AiFailure, restUntil: Date | null = null, isForCompany = false) {
      problems.set(model, () => new AiProviderFailed(reason, "It answered with the error 429", restUntil, isForCompany));
    },
    repair: (model: string) => void problems.delete(model),
    serveOnly: (model: string, countries: string[]) => void servedCountries.set(model, countries),
    say(text: string, isCut = false) {
      answer = { text, isCut };
    },
  };
}
