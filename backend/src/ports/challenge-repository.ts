/** A code that was sent by email and waits to be typed in. */
export interface Challenge {
  id: string;
  purpose: ChallengePurpose;
  codeHash: string;
  /** Who asked and what for, encrypted. */
  detailsEncrypted: string;
  tries: number;
  createdAt: Date;
  expiresAt: Date;
  usedAt: Date | null;
}

export type ChallengePurpose = "sign-up" | "sign-in" | "reset";

export interface ChallengeRepository {
  create(challenge: Omit<Challenge, "tries" | "usedAt">): Promise<void>;

  /**
   * Counts one try and returns the challenge.
   * Null when it is unknown, for another purpose, expired, already used or out of tries.
   * Tries that arrive together are all counted, so nobody can guess more often than allowed.
   */
  claimTry(id: string, purpose: ChallengePurpose, limits: { now: Date; maxTries: number }): Promise<Challenge | null>;

  /** After a right code that needs one more step, for example choosing a password. */
  allowMoreTime(id: string, expiresAt: Date): Promise<void>;

  /** Returns true for exactly one caller. */
  use(id: string, now: Date): Promise<boolean>;

  /**
   * Opens a used code again, with new tries and more time. Only for the caller who used it, and only when it
   * opened nothing.
   */
  giveBack(id: string, expiresAt: Date): Promise<void>;

  removeExpired(now: Date): Promise<number>;
}
