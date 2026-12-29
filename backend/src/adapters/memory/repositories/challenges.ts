import type { ChallengeRepository } from "../../../ports/challenge-repository.ts";
import { removeWhere, type RunStep } from "../store.ts";

export function createMemoryChallengeRepository(run: RunStep): ChallengeRepository {
  return {
    create: (challenge) =>
      run(({ challenges }) => {
        challenges.set(challenge.id, { ...challenge, tries: 0, usedAt: null });
      }),

    claimTry: (id, purpose, { now, maxTries }) =>
      run(({ challenges }) => {
        const challenge = challenges.get(id);
        const isOpen = challenge?.purpose === purpose && !challenge.usedAt && challenge.expiresAt > now;
        if (!isOpen || challenge.tries >= maxTries) return null;
        challenge.tries += 1;
        return { ...challenge };
      }),

    allowMoreTime: (id, expiresAt) =>
      run(({ challenges }) => {
        const challenge = challenges.get(id);
        if (challenge) Object.assign(challenge, { expiresAt, tries: 0 });
      }),

    use: (id, now) =>
      run(({ challenges }) => {
        const challenge = challenges.get(id);
        if (!challenge || challenge.usedAt || challenge.expiresAt <= now) return false;
        challenge.usedAt = now;
        return true;
      }),

    giveBack: (id, expiresAt) =>
      run(({ challenges }) => {
        const challenge = challenges.get(id);
        if (challenge) Object.assign(challenge, { expiresAt, tries: 0, usedAt: null });
      }),

    removeExpired: (now) => run(({ challenges }) => removeWhere(challenges, ({ expiresAt }) => expiresAt <= now)),
  };
}
