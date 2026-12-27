/**
 * Knows who owns an email address and a password. It knows nothing about sessions, roles or profiles: those are ours.
 *
 * The same login may also belong to another app. So creating an account here must never change a login that exists,
 * and nobody but the sign-up code may learn whether an email is known.
 */
export interface AuthProvider {
  /** Creates a login that cannot be used until its proof is redeemed. A known email is left exactly as it is. */
  createUnconfirmedUser(email: string): Promise<{ kind: "created"; subject: string; proof: Proof } | { kind: "exists" }>;

  /** Null when nobody has this email. */
  createEmailProof(email: string, purpose: EmailProofPurpose): Promise<{ subject: string; proof: Proof } | null>;

  /** Confirms the email address. Each proof works once: after that, or when it is not valid, the answer is null. */
  redeemProof(proof: Proof): Promise<{ subject: string } | null>;

  /** Null when the email is unknown, the password is wrong or the email is not confirmed. */
  checkPassword(email: string, password: string): Promise<{ subject: string } | null>;

  setPassword(subject: string, newPassword: string): Promise<void>;
}

export type EmailProofPurpose = "sign-in" | "reset";

/**
 * Whoever holds this has proved that they can read the mailbox.
 * It is as valuable as a password: keep it encrypted, and never send it to the browser.
 */
export interface Proof {
  purpose: "sign-up" | EmailProofPurpose;
  token: string;
}
