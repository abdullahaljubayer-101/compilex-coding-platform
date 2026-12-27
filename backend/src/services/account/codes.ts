import { randomUUID } from "node:crypto";
import { codeMinutes, type SignUpRole } from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import { limits, maxTriesPerCode } from "../../policies/limits.ts";
import { PasswordRefused } from "../../ports/auth-provider.ts";
import type { ChallengePurpose, ChallengeRepository } from "../../ports/challenge-repository.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Limiter } from "../limiter.ts";
import { isSame, newCode, type Secrets } from "../secrets.ts";
import { refusePassword } from "./refused-password.ts";

/** What was asked for together with the code. A sign-up remembers the name and the role. */
export interface CodeDetails {
  email: string;
  displayName?: string;
  role?: SignUpRole;
}

export interface CodeService {
  /**
   * Makes a code for a mailbox. The caller sends it, or not: the browser gets the same answer in both cases.
   * `challengeId` ties the code to the browser that asked, so nobody else can try to guess it.
   */
  create(purpose: ChallengePurpose, details: CodeDetails, ip: string): Promise<{ challengeId: string; code: string }>;

  /** Throws the same error for a wrong, used, expired or invented code, because the difference would say too much. */
  check(purpose: ChallengePurpose, answer: { challengeId: string; code: string }, ip: string): Promise<CodeDetails>;

  /** After a right code, while the person chooses a password. */
  allowMoreTime(challengeId: string): Promise<void>;

  /** Call it before the code opens anything. It throws for everyone but the first caller. */
  use(challengeId: string): Promise<void>;

  /**
   * Uses the code to save a password. If the login service refuses this password, the code opened nothing and works
   * for another try. While `save` runs and after every other outcome it stays used, so it never opens anything twice.
   */
  useForPassword<T>(challengeId: string, save: () => Promise<T>): Promise<T>;
}

interface Dependencies {
  challenges: ChallengeRepository;
  limiter: Limiter;
  secrets: Secrets;
  clock: Clock;
}

export function createCodeService({ challenges, limiter, secrets, clock }: Dependencies): CodeService {
  const inMinutes = (minutes: number) => new Date(clock().getTime() + minutes * 60_000);

  return {
    async create(purpose, details, ip) {
      // The shared limits come last, so a request that is refused for its own sake takes nothing from the others.
      await limiter.take(limits.codesPerIp, ip);
      await limiter.take(limits.codesPerIpAndDay, ip);
      await limiter.take(limits.codesPerEmail, details.email);
      await limiter.take(limits.codesPerEmailAndDay, details.email);
      // Counted for unknown addresses too, because the answer must not depend on whether an email goes out.
      if (purpose === "sign-up") await limiter.take(limits.signUpCodesPerDay, "everyone");
      await limiter.take(limits.codesPerDay, "everyone");

      const challengeId = randomUUID();
      const code = newCode();
      await challenges.create({
        id: challengeId,
        purpose,
        codeHash: secrets.hash("code", challengeId, code),
        detailsEncrypted: secrets.encrypt(JSON.stringify(details)),
        createdAt: clock(),
        expiresAt: inMinutes(codeMinutes),
      });
      return { challengeId, code };
    },

    async check(purpose, { challengeId, code }, ip) {
      await limiter.take(limits.codeTriesPerIp, ip);
      const challenge = await challenges.claimTry(challengeId, purpose, { now: clock(), maxTries: maxTriesPerCode });
      if (!challenge || !isSame(challenge.codeHash, secrets.hash("code", challengeId, code))) throw wrongCode();
      return JSON.parse(secrets.decrypt(challenge.detailsEncrypted)) as CodeDetails;
    },

    allowMoreTime: (challengeId) => challenges.allowMoreTime(challengeId, inMinutes(codeMinutes)),

    use,

    async useForPassword(challengeId, save) {
      await use(challengeId);
      try {
        return await save();
      } catch (error) {
        if (!(error instanceof PasswordRefused)) throw error;
        await challenges.giveBack(challengeId, inMinutes(codeMinutes));
        return refusePassword(error);
      }
    },
  };

  async function use(challengeId: string) {
    if (!(await challenges.use(challengeId, clock()))) throw wrongCode();
  }
}

export function wrongCode(): AppError {
  const message = "This code is wrong, was already used or is too old. Check it, or ask for a new one.";
  return new AppError("wrong_code", message, { fields: { code: message } });
}
