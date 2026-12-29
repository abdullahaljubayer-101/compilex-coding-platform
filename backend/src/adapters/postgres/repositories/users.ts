import type { Insertable, Kysely, Selectable } from "kysely";
import { sampleWorkspace, workspaceToWrite, type Scope } from "../../../ports/scope.ts";
import type { NewUser, User, UserChanges, UserRepository } from "../../../ports/user-repository.ts";
import type { Tables, UserTable } from "../schema.ts";
import { removeWorkspaces } from "./workspaces.ts";

export function createUserRepository(db: Kysely<Tables>): UserRepository {
  /** The one place that keeps rows of other workspaces out. */
  const visible = (scope: Scope) => db.selectFrom("users").where("workspace_id", "in", [...scope.reads]);

  async function findBySubject(authSubject: string) {
    const row = await db.selectFrom("users").selectAll().where("auth_subject", "=", authSubject).executeTakeFirst();
    return row ? toUser(row) : null;
  }

  return {
    findBySubject,

    async create(scope, user) {
      const row = toRow(user, workspaceToWrite(scope));
      // Without an error, because an error would end the transaction around it.
      const { numInsertedOrUpdatedRows } = await db
        .insertInto("users")
        .values(row)
        .onConflict((conflict) => conflict.doNothing())
        .executeTakeFirst();
      if (numInsertedOrUpdatedRows === 1n) return "created";

      const sameLogin = user.authSubject && (await findBySubject(user.authSubject));
      return sameLogin ? "login_taken" : "username_taken";
    },

    async find(scope, id) {
      const row = await visible(scope).selectAll().where("id", "=", id).executeTakeFirst();
      return row ? toUser(row) : null;
    },

    async findByUsername(scope, username) {
      const row = await visible(scope).selectAll().where("username", "=", username).executeTakeFirst();
      return row ? toUser(row) : null;
    },

    async list(scope, { search, role, status, limit, offset }) {
      let matching = visible(scope);
      if (role) matching = matching.where("role", "=", role);
      if (status) matching = matching.where("status", "=", status);
      if (search) {
        const pattern = `%${escapeLike(search)}%`;
        matching = matching.where((is) =>
          is.or([
            is("display_name", "ilike", pattern),
            is("username", "ilike", pattern),
            is("email", "ilike", pattern),
          ]),
        );
      }
      const rows = await matching
        .selectAll()
        .orderBy((is) => is("workspace_id", "=", sampleWorkspace))
        .orderBy("created_at", "desc")
        .orderBy("id")
        .limit(limit)
        .offset(offset)
        .execute();
      const { total } = await matching
        .select(({ fn }) => fn.countAll<string>().as("total"))
        .executeTakeFirstOrThrow();
      return { users: rows.map(toUser), total: Number(total) };
    },

    async lock(id) {
      // Weaker than "for update", so others can still add rows that belong to this person.
      await db.selectFrom("users").select("id").where("id", "=", id).forNoKeyUpdate().execute();
    },

    async lockAdmins(workspaceId) {
      // The order is always the same, so two of these never wait for each other.
      const rows = await db
        .selectFrom("users")
        .select("id")
        .where("workspace_id", "=", workspaceId)
        .where("role", "=", "admin")
        .where("status", "=", "active")
        .orderBy("id")
        .forNoKeyUpdate()
        .execute();
      return rows.map(({ id }) => id);
    },

    async update(scope, id, changes) {
      if (scope.writes === null) return "not_found";
      try {
        const { numUpdatedRows } = await db
          .updateTable("users")
          .set(toChangedColumns(changes))
          .where("id", "=", id)
          .where("workspace_id", "=", scope.writes)
          .executeTakeFirst();
        return numUpdatedRows === 1n ? "saved" : "not_found";
      } catch (error) {
        if (isUniqueViolation(error)) return "username_taken";
        throw error;
      }
    },

    async remove(scope, id) {
      if (scope.writes === null) return false;
      const { numDeletedRows } = await db
        .deleteFrom("users")
        .where("id", "=", id)
        .where("workspace_id", "=", scope.writes)
        .executeTakeFirst();
      if (numDeletedRows !== 1n) return false;
      // The practice copy of an employer or an admin is a workspace with the id of the person.
      await db.deleteFrom("users").where("workspace_id", "=", id).execute();
      await removeWorkspaces(db, [id]);
      return true;
    },

    async addCopies(scope, users) {
      const workspaceId = workspaceToWrite(scope);
      await db.insertInto("users").values(users.map((user) => toRow(user, workspaceId))).execute();
    },

    async saveSamples(users) {
      if (users.length === 0) return;
      await db
        .insertInto("users")
        .values(users.map((user) => toRow(user, sampleWorkspace)))
        .onConflict((conflict) =>
          conflict.column("id").doUpdateSet((row) => ({
            email: row.ref("excluded.email"),
            role: row.ref("excluded.role"),
            username: row.ref("excluded.username"),
            display_name: row.ref("excluded.display_name"),
            bio: row.ref("excluded.bio"),
            links: row.ref("excluded.links"),
            created_at: row.ref("excluded.created_at"),
          })),
        )
        .execute();
    },
  };
}

export function toUser(row: Selectable<UserTable>): User {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    authSubject: row.auth_subject,
    email: row.email,
    role: row.role,
    status: row.status,
    isSample: row.is_sample,
    username: row.username,
    displayName: row.display_name,
    bio: row.bio,
    links: row.links,
    isPublic: row.is_public,
    welcomedAt: row.welcomed_at,
    createdAt: row.created_at,
  };
}

function toRow(user: NewUser, workspaceId: string): Insertable<UserTable> {
  return {
    id: user.id,
    workspace_id: workspaceId,
    auth_subject: user.authSubject,
    is_sample: user.isSample,
    created_at: user.createdAt,
    ...toEditableColumns(user),
  };
}

const toEditableColumns = (user: Required<UserChanges>) => ({
  email: user.email,
  role: user.role,
  status: user.status,
  username: user.username,
  display_name: user.displayName,
  bio: user.bio,
  links: JSON.stringify(user.links),
  is_public: user.isPublic,
  welcomed_at: user.welcomedAt,
});

/** Kysely leaves out columns that are undefined. */
function toChangedColumns(changes: UserChanges): Partial<ReturnType<typeof toEditableColumns>> {
  const { displayName, links, isPublic, welcomedAt, ...sameName } = changes;
  return {
    ...sameName,
    ...(displayName !== undefined && { display_name: displayName }),
    ...(links !== undefined && { links: JSON.stringify(links) }),
    ...(isPublic !== undefined && { is_public: isPublic }),
    ...(welcomedAt !== undefined && { welcomed_at: welcomedAt }),
  };
}

const escapeLike = (text: string) => text.replaceAll(/[\\%_]/g, "\\$&");

const isUniqueViolation = (error: unknown) => error instanceof Error && "code" in error && error.code === "23505";
