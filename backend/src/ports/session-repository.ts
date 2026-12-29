import type { User } from "./user-repository.ts";

export interface Session {
  /** Only the hash of the token is kept, so a stolen copy of the table opens no session. */
  tokenHash: string;
  userId: string;
  /** With two-step sign-in on, a session opens nothing until the second step is done. */
  state: "pending_second_step" | "active";
  createdAt: Date;
  lastUsedAt: Date;
  expiresAt: Date;
  /** For example "Chrome on Android". */
  deviceLabel: string;
}

export interface SessionRepository {
  create(session: Session): Promise<void>;

  /** Reads the session with its user in one step, because every request needs both. Null when it is over. */
  find(tokenHash: string, now: Date): Promise<{ session: Session; user: User; hasTwoStep: boolean } | null>;

  prolong(tokenHash: string, times: { lastUsedAt: Date; expiresAt: Date }): Promise<void>;

  /** Open sessions, last used first. */
  list(userId: string, now: Date): Promise<Session[]>;

  /** Returns false when it was already gone, so a session can be exchanged for a new one only once. */
  remove(tokenHash: string): Promise<boolean>;

  /** Ends all sessions of a user except one, or all of them. Returns how many. */
  removeOthers(userId: string, keepTokenHash: string | null): Promise<number>;

  /** Ends the sessions of a user in this state that nobody has used for the longest time, so that only `count` stay. */
  keepNewest(userId: string, state: Session["state"], count: number): Promise<void>;

  removeExpired(now: Date): Promise<number>;
}
