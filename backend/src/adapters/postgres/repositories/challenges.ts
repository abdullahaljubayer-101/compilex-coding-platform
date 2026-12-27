import type { Kysely } from "kysely";
import type { ChallengeRepository } from "../../../ports/challenge-repository.ts";
import type { Tables } from "../schema.ts";

export function createChallengeRepository(db: Kysely<Tables>): ChallengeRepository {
  return {
    async create(challenge) {
      await db
        .insertInto("email_challenges")
        .values({
          id: challenge.id,
          purpose: challenge.purpose,
          code_hash: challenge.codeHash,
          details_encrypted: challenge.detailsEncrypted,
          tries: 0,
          created_at: challenge.createdAt,
          expires_at: challenge.expiresAt,
          used_at: null,
        })
        .execute();
    },

    async claimTry(id, purpose, { now, maxTries }) {
      // One statement, so the row is locked while it is checked and counted.
      const row = await db
        .updateTable("email_challenges")
        .set(({ eb }) => ({ tries: eb("tries", "+", 1) }))
        .where("id", "=", id)
        .where("purpose", "=", purpose)
        .where("used_at", "is", null)
        .where("expires_at", ">", now)
        .where("tries", "<", maxTries)
        .returningAll()
        .executeTakeFirst();
      if (!row) return null;
      return {
        id: row.id,
        purpose: row.purpose,
        codeHash: row.code_hash,
        detailsEncrypted: row.details_encrypted,
        tries: row.tries,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        usedAt: row.used_at,
      };
    },

    async allowMoreTime(id, expiresAt) {
      await db.updateTable("email_challenges").set({ expires_at: expiresAt, tries: 0 }).where("id", "=", id).execute();
    },

    async use(id, now) {
      const { numUpdatedRows } = await db
        .updateTable("email_challenges")
        .set({ used_at: now })
        .where("id", "=", id)
        .where("used_at", "is", null)
        .where("expires_at", ">", now)
        .executeTakeFirst();
      return numUpdatedRows === 1n;
    },

    async giveBack(id, expiresAt) {
      await db
        .updateTable("email_challenges")
        .set({ expires_at: expiresAt, tries: 0, used_at: null })
        .where("id", "=", id)
        .execute();
    },

    async removeExpired(now) {
      const { numDeletedRows } = await db
        .deleteFrom("email_challenges")
        .where("expires_at", "<=", now)
        .executeTakeFirst();
      return Number(numDeletedRows);
    },
  };
}
