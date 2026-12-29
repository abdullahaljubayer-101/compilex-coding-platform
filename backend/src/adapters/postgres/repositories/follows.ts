import type { Kysely } from "kysely";
import type { FollowRepository } from "../../../ports/follow-repository.ts";
import type { Scope } from "../../../ports/scope.ts";
import type { Tables } from "../schema.ts";
import { sampleIds } from "./sample-ids.ts";

export function createFollowRepository(db: Kysely<Tables>): FollowRepository {
  /** The people at the other end of the follows of one person. The one place that keeps all others out. */
  const seen = (scope: Scope, readerId: string | null, person: "follower_id" | "followed_id", other: "follower_id" | "followed_id", id: string) =>
    db
      .selectFrom("follows")
      .innerJoin("users", "users.id", `follows.${other}`)
      .where(`follows.${person}`, "=", id)
      .where("users.workspace_id", "in", [...scope.reads])
      .where((is) =>
        is.or([
          is.and([is("users.is_public", "=", true), is("users.status", "=", "active")]),
          ...(readerId ? [is("users.id", "=", readerId)] : []),
        ]),
      );

  return {
    async add(followerId, followedId, createdAt) {
      await db
        .insertInto("follows")
        .values({ follower_id: followerId, followed_id: followedId, created_at: createdAt })
        .onConflict((conflict) => conflict.constraint("follows_pk").doNothing())
        .execute();
    },

    async remove(followerId, followedId) {
      await db.deleteFrom("follows").where("follower_id", "=", followerId).where("followed_id", "=", followedId).execute();
    },

    async followedBy(scope, readerId) {
      const rows = await seen(scope, readerId, "follower_id", "followed_id", readerId)
        .where("users.role", "=", "learner")
        .select("users.id")
        .execute();
      return rows.map(({ id }) => id);
    },

    async replaceSamples(follows) {
      await db.deleteFrom("follows").where("follower_id", "in", sampleIds(db)).execute();
      if (follows.length === 0) return;
      const rows = follows.map(({ followerId, followedId, createdAt }) => ({ follower_id: followerId, followed_id: followedId, created_at: createdAt }));
      await db.insertInto("follows").values(rows).execute();
    },

    async count(scope, readerId, userId) {
      const count = async (person: "follower_id" | "followed_id", other: "follower_id" | "followed_id") => {
        const row = await seen(scope, readerId, person, other, userId)
          .select(({ fn }) => fn.countAll<string>().as("people"))
          .executeTakeFirstOrThrow();
        return Number(row.people);
      };
      return { followers: await count("followed_id", "follower_id"), following: await count("follower_id", "followed_id") };
    },
  };
}
