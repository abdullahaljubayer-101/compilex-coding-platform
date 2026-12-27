import type { TwoFactorRepository } from "../../../ports/two-factor-repository.ts";
import { keyOf, removeWhere, type RunStep } from "../store.ts";

export function createMemoryTwoFactorRepository(run: RunStep): TwoFactorRepository {
  return {
    find: (userId) =>
      run(({ twoFactor }) => {
        const found = twoFactor.get(userId);
        return found ? { ...found } : null;
      }),

    start: (userId, secretEncrypted) =>
      run(({ twoFactor }) => {
        if (twoFactor.get(userId)?.enabledAt) return false;
        twoFactor.set(userId, { secretEncrypted, enabledAt: null, lastUsedStep: null });
        return true;
      }),

    enable: (userId, { enabledAt, step, recoveryCodeHashes }) =>
      run(({ twoFactor, recoveryCodes }) => {
        const found = twoFactor.get(userId);
        if (!found || found.enabledAt) return false;
        Object.assign(found, { enabledAt, lastUsedStep: step });
        for (const codeHash of recoveryCodeHashes) {
          recoveryCodes.set(keyOf(userId, codeHash), { userId, codeHash, usedAt: null });
        }
        return true;
      }),

    claimStep: (userId, step) =>
      run(({ twoFactor }) => {
        const found = twoFactor.get(userId);
        if (!found || step <= (found.lastUsedStep ?? -1)) return false;
        found.lastUsedStep = step;
        return true;
      }),

    useRecoveryCode: (userId, codeHash, now) =>
      run(({ recoveryCodes }) => {
        const code = recoveryCodes.get(keyOf(userId, codeHash));
        if (!code || code.usedAt) return false;
        code.usedAt = now;
        return true;
      }),

    countRecoveryCodes: (userId) =>
      run(({ recoveryCodes }) => [...recoveryCodes.values()].filter((code) => code.userId === userId && !code.usedAt).length),

    remove: (userId) =>
      run(({ twoFactor, recoveryCodes }) => {
        twoFactor.delete(userId);
        removeWhere(recoveryCodes, (code) => code.userId === userId);
      }),
  };
}
