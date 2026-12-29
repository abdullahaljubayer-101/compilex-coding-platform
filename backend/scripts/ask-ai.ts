/**
 * Asks every free AI model with a key in backend/.env one short question, and says how it went: npm run ask-ai
 * It uses one free question of each model and needs no database.
 */
import { createFreeModels } from "../src/adapters/ai/free-models.ts";
import { readEnvironment } from "../src/config/environment.ts";
import { AiProviderFailed } from "../src/ports/ai-provider.ts";

const models = createFreeModels(readEnvironment(process.env), () => new Date());
if (models.length === 0) console.log("There is no key for the assistant in backend/.env.");

for (const model of models) {
  const startedAt = performance.now();
  const seconds = () => `${((performance.now() - startedAt) / 1000).toFixed(1)} s`;
  try {
    const question = "What does len([1, 2, 3]) give in Python? Answer in one short sentence.";
    const { text } = await model.ask({ instructions: "You help people who learn to write code.", messages: [{ role: "user", text: question }] });
    console.log(`works    ${model.id} (${seconds()}): ${text.replaceAll("\n", " ").slice(0, 120)}`);
  } catch (error) {
    if (!(error instanceof AiProviderFailed)) throw error;
    console.log(`problem  ${model.id} (${seconds()}): ${error.reason}. ${error.message}`);
    process.exitCode = 1;
  }
}
