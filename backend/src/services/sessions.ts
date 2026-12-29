import { isDemoUser } from "../policies/permissions.ts";
import type { Clock } from "../ports/clock.ts";
import type { Database } from "../ports/database.ts";
import type { Session } from "../ports/session-repository.ts";
import type { User } from "../ports/user-repository.ts";
import { hashToken, newToken } from "./secrets.ts";

const minute = 60_000;
const day = 24 * 60 * minute;
const lifetime = 30 * day;
const secondStepTime = 10 * minute;
/** Writing on every request would be a waste. This is exact enough for "last used". */
const prolongAfter = 10 * minute;
/** More devices than anybody uses. Without an end, somebody could fill the database by signing in again and again. */
const maxSessions: Record<Session["state"], number> = { active: 20, pending_second_step: 5 };

export interface OpenSession {
  /** Goes into the cookie and is never stored or logged. */
  token: string;
  expiresAt: Date;
}

export interface CurrentSession {
  session: Session;
  user: User;
  hasTwoStep: boolean;
}

export interface SessionService {
  /** `endsAt` gives a session a fixed end, for a demo visit. */
  open(user: User, options: { state: Session["state"]; deviceLabel: string; endsAt?: Date }): Promise<OpenSession>;

  /** Null when the token is unknown, the session is over or the user is suspended. */
  read(token: string): Promise<CurrentSession | null>;

  end(token: string): Promise<void>;
}

export function createSessionService({ repositories: { sessions, demoVisits } }: Database, clock: Clock): SessionService {
  return {
    async open(user, { state, deviceLabel, endsAt }) {
      const now = clock();
      const token = newToken();
      const length = state === "active" ? lifetime : secondStepTime;
      const expiresAt = endsAt ?? new Date(now.getTime() + length);
      await sessions.create({
        tokenHash: hashToken(token),
        userId: user.id,
        state,
        createdAt: now,
        lastUsedAt: now,
        expiresAt,
        deviceLabel,
      });
      // Counted apart, so somebody who knows only the password cannot push the devices of the owner out.
      await sessions.keepNewest(user.id, state, maxSessions[state]);
      return { token, expiresAt };
    },

    async read(token) {
      const now = clock();
      const current = await sessions.find(hashToken(token), now);
      if (!current || current.user.status === "suspended") return null;

      const { session, user } = current;
      const isQuiet = now.getTime() - session.lastUsedAt.getTime() > prolongAfter;
      if (session.state === "active" && isQuiet) {
        const isDemo = isDemoUser(user);
        // A demo visit ends at a fixed time, however long somebody stays.
        const expiresAt = isDemo ? session.expiresAt : new Date(now.getTime() + lifetime);
        await sessions.prolong(session.tokenHash, { lastUsedAt: now, expiresAt });
        if (isDemo) await demoVisits.touch(user.workspaceId, now);
      }
      return current;
    },

    async end(token) {
      await sessions.remove(hashToken(token));
    },
  };
}
