/**
 * Knows who owns an email address and a password. It knows nothing about sessions, roles or profiles: those are ours.
 *
 * The same login may also belong to another app. So an account that somebody can already use is never changed
 * by a sign-up, and only our own code may learn whether an email is known.
 */
export interface AuthProvider {
  /** Null when nobody has this email. A login whose email was never confirmed is reported as such. */
  findLogin(email: string): Promise<Login | null>;

  /**
   * Creates a login that works at once. Call it only when the person has proved that they can read the mailbox.
   * A login that was never confirmed gets the new password, so whoever prepared it cannot use it.
   * Null when somebody already uses this email. That login stays exactly as it is.
   */
  createLogin(email: string, password: string): Promise<{ subject: string } | null>;

  /** Null when the email is unknown, the password is wrong or the email is not confirmed. */
  checkPassword(email: string, password: string): Promise<{ subject: string } | null>;

  setPassword(subject: string, newPassword: string): Promise<void>;
}

export interface Login {
  /** The id of the login. It never changes, also when the email does. */
  subject: string;
  isConfirmed: boolean;
}

/** The login service has its own rules for passwords, and this one breaks them. */
export class PasswordRefused extends Error {
  override readonly name = "PasswordRefused";
}
