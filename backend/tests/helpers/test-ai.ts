import { AiProviderFailed, type AiFailure, type AiProvider, type AiQuestion } from "../../src/ports/ai-provider.ts";

/** Plays AI companies. Each one answers with its name, until a test gives it a problem. */
export function createTestAi(companies = ["First", "Second"]) {
  const asked: { company: string; question: AiQuestion }[] = [];
  const problems = new Map<string, () => AiProviderFailed>();
  const servedCountries = new Map<string, string[]>();
  let answer = { text: "A loop repeats code.", isCut: false };

  const providers = companies.map(
    (company): AiProvider => ({
      id: `${company.toLowerCase()}/free`,
      company,
      mayServe: (country) => servedCountries.get(company)?.includes(country ?? "") ?? true,
      async ask(question) {
        asked.push({ company, question });
        // So that other requests can come in between, like in real life.
        await new Promise((resolve) => setImmediate(resolve));
        const problem = problems.get(company);
        if (problem) throw problem();
        return answer;
      },
    }),
  );
  return {
    providers,
    asked,
    breakDown(company: string, reason: AiFailure, restUntil: Date | null = null) {
      problems.set(company, () => new AiProviderFailed(reason, "It answered with the error 429", restUntil));
    },
    repair: (company: string) => void problems.delete(company),
    serveOnly: (company: string, countries: string[]) => void servedCountries.set(company, countries),
    say(text: string, isCut = false) {
      answer = { text, isCut };
    },
  };
}
