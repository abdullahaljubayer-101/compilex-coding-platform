/**
 * Asks every free AI model with a key in backend/.env one question like those of visitors, and says how it went:
 * npm run ask-ai. It uses one free question of each model and needs no database.
 */
import { createFreeModels } from "../src/adapters/ai/free-models.ts";
import { readEnvironment } from "../src/config/environment.ts";
import { AiProviderFailed } from "../src/ports/ai-provider.ts";

const models = createFreeModels(readEnvironment(process.env), () => new Date());
if (models.length === 0) console.log("There is no key for the assistant in backend/.env.");

// Long enough that a model which thinks for too long is found out here.
const question = [
  "Please review this Python code, and show a faster version. Use at most 200 words besides code.",
  "```python\ndef pairs(numbers, target):\n    found = []\n    for i in range(len(numbers)):\n        for j in range(i + 1, len(numbers)):\n            if numbers[i] + numbers[j] == target:\n                found.append((i, j))\n    return found\n```",
].join("\n\n");

for (const model of models) {
  const startedAt = performance.now();
  const seconds = () => `${((performance.now() - startedAt) / 1000).toFixed(1)} s`;
  try {
    const { text, isCut } = await model.ask({ instructions: "You help people who learn to write code.", messages: [{ role: "user", text: question }] });
    const beginning = text.replaceAll(/\s+/g, " ").slice(0, 120);
    console.log(`${isCut ? "cut     " : "works   "} ${model.id} (${seconds()}, ${text.length} letters): ${beginning}`);
    if (isCut) console.log("         The answer was too long and stops in the middle. Once is fine, but not every time.");
  } catch (error) {
    if (!(error instanceof AiProviderFailed)) throw error;
    console.log(`problem  ${model.id} (${seconds()}): ${error.reason}. ${error.message}`);
    process.exitCode = 1;
  }
}
