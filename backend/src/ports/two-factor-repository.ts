export interface TwoFactor {
  secretEncrypted: string;
  /** Null while the person has not yet proved that the authenticator app works. */
  enabledAt: Date | null;
  /** The 30-second step of the last accepted code. Null before the first one. */
  lastUsedStep: number | null;
}

export interface TwoFactorRepository {
  find(userId: string): Promise<TwoFactor | null>;

  /** Saves a new secret that is not in use yet. Returns false when two-step sign-in is already on. */
  start(userId: string, secretEncrypted: string): Promise<boolean>;

  /** Turns it on, with the recovery codes. Returns false when it was already on or never started. */
  enable(userId: string, start: { enabledAt: Date; step: number; recoveryCodeHashes: string[] }): Promise<boolean>;

  /** Returns true once for each step, and never for an older one. So nobody can use a code a second time. */
  claimStep(userId: string, step: number): Promise<boolean>;

  /** Each recovery code works once. */
  useRecoveryCode(userId: string, codeHash: string, now: Date): Promise<boolean>;

  countRecoveryCodes(userId: string): Promise<number>;

  /** Removes the secret and the recovery codes. */
  remove(userId: string): Promise<void>;
}
