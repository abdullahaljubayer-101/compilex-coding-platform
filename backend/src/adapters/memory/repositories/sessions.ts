import type { SessionRepository } from "../../../ports/session-repository.ts";
import { removeWhere, type RunStep } from "../store.ts";

export function createMemorySessionRepository(run: RunStep): SessionRepository {
  return {
    create: (session) =>
      run(({ sessions }) => {
        sessions.set(session.tokenHash, { ...session });
      }),

    find: (tokenHash, now) =>
      run(({ sessions, users, twoFactor }) => {
        const session = sessions.get(tokenHash);
        const user = session && users.get(session.userId);
        if (!user || session.expiresAt <= now) return null;
        const hasTwoStep = Boolean(twoFactor.get(user.id)?.enabledAt);
        return { session: { ...session }, user: structuredClone(user), hasTwoStep };
      }),

    prolong: (tokenHash, times) =>
      run(({ sessions }) => {
        const session = sessions.get(tokenHash);
        if (session) Object.assign(session, times);
      }),

    list: (userId, now) =>
      run(({ sessions }) =>
        [...sessions.values()]
          .filter((session) => session.userId === userId && session.expiresAt > now)
          .sort((a, b) => b.lastUsedAt.getTime() - a.lastUsedAt.getTime())
          .map((session) => ({ ...session })),
      ),

    remove: (tokenHash) => run(({ sessions }) => sessions.delete(tokenHash)),

    removeOthers: (userId, keepTokenHash) =>
      run(({ sessions }) =>
        removeWhere(sessions, (session) => session.userId === userId && session.tokenHash !== keepTokenHash),
      ),

    keepNewest: (userId, state, count) =>
      run(({ sessions }) => {
        const old = [...sessions.values()]
          .filter((session) => session.userId === userId && session.state === state)
          .sort((a, b) => b.lastUsedAt.getTime() - a.lastUsedAt.getTime())
          .slice(count);
        for (const { tokenHash } of old) sessions.delete(tokenHash);
      }),

    removeExpired: (now) => run(({ sessions }) => removeWhere(sessions, (session) => session.expiresAt <= now)),
  };
}
