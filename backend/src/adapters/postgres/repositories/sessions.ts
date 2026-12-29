import type { Kysely, Selectable } from "kysely";
import type { Session, SessionRepository } from "../../../ports/session-repository.ts";
import type { SessionTable, Tables } from "../schema.ts";
import { toUser } from "./users.ts";

export function createSessionRepository(db: Kysely<Tables>): SessionRepository {
  return {
    async create(session) {
      await db
        .insertInto("sessions")
        .values({
          token_hash: session.tokenHash,
          user_id: session.userId,
          state: session.state,
          created_at: session.createdAt,
          last_used_at: session.lastUsedAt,
          expires_at: session.expiresAt,
          device_label: session.deviceLabel,
        })
        .execute();
    },

    async find(tokenHash, now) {
      const row = await db
        .selectFrom("sessions")
        .innerJoin("users", "users.id", "sessions.user_id")
        .leftJoin("two_factor", "two_factor.user_id", "users.id")
        .selectAll("users")
        .select([
          "sessions.token_hash",
          "sessions.user_id",
          "sessions.state",
          "sessions.created_at as session_created_at",
          "sessions.last_used_at",
          "sessions.expires_at",
          "sessions.device_label",
          "two_factor.enabled_at",
        ])
        .where("sessions.token_hash", "=", tokenHash)
        .where("sessions.expires_at", ">", now)
        .executeTakeFirst();
      if (!row) return null;
      return {
        session: toSession({ ...row, created_at: row.session_created_at }),
        user: toUser(row),
        hasTwoStep: row.enabled_at !== null,
      };
    },

    async prolong(tokenHash, { lastUsedAt, expiresAt }) {
      await db
        .updateTable("sessions")
        .set({ last_used_at: lastUsedAt, expires_at: expiresAt })
        .where("token_hash", "=", tokenHash)
        .execute();
    },

    async list(userId, now) {
      const rows = await db
        .selectFrom("sessions")
        .selectAll()
        .where("user_id", "=", userId)
        .where("expires_at", ">", now)
        .orderBy("last_used_at", "desc")
        .execute();
      return rows.map(toSession);
    },

    async remove(tokenHash) {
      const { numDeletedRows } = await db
        .deleteFrom("sessions")
        .where("token_hash", "=", tokenHash)
        .executeTakeFirst();
      return numDeletedRows === 1n;
    },

    async removeOthers(userId, keepTokenHash) {
      let others = db.deleteFrom("sessions").where("user_id", "=", userId);
      if (keepTokenHash !== null) others = others.where("token_hash", "!=", keepTokenHash);
      const { numDeletedRows } = await others.executeTakeFirst();
      return Number(numDeletedRows);
    },

    async keepNewest(userId, state, count) {
      await db
        .deleteFrom("sessions")
        .where("token_hash", "in", (query) =>
          query
            .selectFrom("sessions")
            .select("token_hash")
            .where("user_id", "=", userId)
            .where("state", "=", state)
            .orderBy("last_used_at", "desc")
            .offset(count),
        )
        .execute();
    },

    async removeExpired(now) {
      const { numDeletedRows } = await db.deleteFrom("sessions").where("expires_at", "<=", now).executeTakeFirst();
      return Number(numDeletedRows);
    },
  };
}

function toSession(row: Selectable<SessionTable>): Session {
  return {
    tokenHash: row.token_hash,
    userId: row.user_id,
    state: row.state,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
    expiresAt: row.expires_at,
    deviceLabel: row.device_label,
  };
}
