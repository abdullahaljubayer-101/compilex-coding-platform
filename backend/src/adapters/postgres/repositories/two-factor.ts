import type { Kysely } from "kysely";
import type { TwoFactorRepository } from "../../../ports/two-factor-repository.ts";
import type { Tables } from "../schema.ts";

export function createTwoFactorRepository(db: Kysely<Tables>): TwoFactorRepository {
  return {
    async find(userId) {
      const row = await db.selectFrom("two_factor").selectAll().where("user_id", "=", userId).executeTakeFirst();
      return row
        ? { secretEncrypted: row.secret_encrypted, enabledAt: row.enabled_at, lastUsedStep: row.last_used_step }
        : null;
    },

    async start(userId, secretEncrypted) {
      const { numInsertedOrUpdatedRows } = await db
        .insertInto("two_factor")
        .values({ user_id: userId, secret_encrypted: secretEncrypted, enabled_at: null, last_used_step: null })
        .onConflict((conflict) =>
          conflict
            .column("user_id")
            .doUpdateSet({ secret_encrypted: secretEncrypted, last_used_step: null })
            .where("two_factor.enabled_at", "is", null),
        )
        .executeTakeFirst();
      return numInsertedOrUpdatedRows === 1n;
    },

    async enable(userId, { enabledAt, step, recoveryCodeHashes }) {
      const { numUpdatedRows } = await db
        .updateTable("two_factor")
        .set({ enabled_at: enabledAt, last_used_step: step })
        .where("user_id", "=", userId)
        .where("enabled_at", "is", null)
        .executeTakeFirst();
      if (numUpdatedRows !== 1n) return false;

      const rows = recoveryCodeHashes.map((codeHash) => ({ user_id: userId, code_hash: codeHash, used_at: null }));
      await db.insertInto("recovery_codes").values(rows).execute();
      return true;
    },

    async claimStep(userId, step) {
      const { numUpdatedRows } = await db
        .updateTable("two_factor")
        .set({ last_used_step: step })
        .where("user_id", "=", userId)
        .where((is) => is.or([is("last_used_step", "is", null), is("last_used_step", "<", step)]))
        .executeTakeFirst();
      return numUpdatedRows === 1n;
    },

    async useRecoveryCode(userId, codeHash, now) {
      const { numUpdatedRows } = await db
        .updateTable("recovery_codes")
        .set({ used_at: now })
        .where("user_id", "=", userId)
        .where("code_hash", "=", codeHash)
        .where("used_at", "is", null)
        .executeTakeFirst();
      return numUpdatedRows === 1n;
    },

    async countRecoveryCodes(userId) {
      const { left } = await db
        .selectFrom("recovery_codes")
        .select(({ fn }) => fn.countAll<string>().as("left"))
        .where("user_id", "=", userId)
        .where("used_at", "is", null)
        .executeTakeFirstOrThrow();
      return Number(left);
    },

    async remove(userId) {
      await db.deleteFrom("recovery_codes").where("user_id", "=", userId).execute();
      await db.deleteFrom("two_factor").where("user_id", "=", userId).execute();
    },
  };
}
