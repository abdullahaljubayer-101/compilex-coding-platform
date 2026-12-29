import { randomUUID } from "node:crypto";
import type { AuditAction, UserChange, UserList, UserListQuery } from "@compilex/shared";
import { AppError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import { isDemoUser } from "../../policies/permissions.ts";
import { scopeOf, scopeToChange } from "../../policies/scope.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Database } from "../../ports/database.ts";
import type { User } from "../../ports/user-repository.ts";
import { isId } from "../jobs/ids.ts";
import type { Limiter } from "../limiter.ts";

const pageSize = 20;

/** What admins see of the people, and what they can change. */
export interface UserAdminService {
  list(admin: User, query: UserListQuery): Promise<UserList>;
  /** Works at once: the role and the status are read again with every request, and a suspension ends all sessions. */
  change(admin: User, id: string, change: UserChange): Promise<void>;
}

interface Parts {
  database: Database;
  limiter: Limiter;
  clock: Clock;
  /** What a new employer or admin finds on the first day. */
  addPractice: (user: User) => void;
}

export function createUserAdminService({ database, limiter, clock, addPractice }: Parts): UserAdminService {
  const { users } = database.repositories;

  return {
    async list(admin, { page, ...query }) {
      const found = await users.list(scopeOf(admin), { ...query, limit: pageSize, offset: (page - 1) * pageSize });
      return {
        users: found.users.map((user) => ({
          ...{ id: user.id, username: user.username, displayName: user.displayName, email: user.email },
          ...{ role: user.role, status: user.status, isSample: user.isSample },
          isYou: user.id === admin.id,
          fixedBecause: whyFixed(admin, user),
          joinedAt: user.createdAt.toISOString(),
        })),
        ...{ total: found.total, pageSize },
      };
    },

    async change(admin, id, change) {
      await limiter.take(limits.savesPerUser, admin.id);
      const found = isId(id) ? await users.find(scopeOf(admin), id) : null;
      if (!found) throw new AppError("not_found", "This person does not exist any more.");
      const reason = whyFixed(admin, found);
      if (reason) throw new AppError("not_allowed", refusals[reason]);
      const scope = scopeToChange(admin, found)!;

      const changed = await database.transaction(async (repositories) => {
        // Two admins can change each other at the same moment. The second one waits here, and is no admin any more then.
        // As nobody changes the own account, there is always one admin left.
        const admins = await repositories.users.lockAdmins(admin.workspaceId);
        if (!admins.includes(admin.id)) throw new AppError("not_allowed", "You are not an admin any more.");
        await repositories.users.lock(id);
        const before = await repositories.users.find(scope, id);
        if (!before) throw new AppError("not_found", "This person does not exist any more.");
        const entry = describeChange(before, change);
        if (!entry) return null;

        await repositories.users.update(scope, id, change);
        if ("status" in change && change.status === "suspended") await repositories.sessions.removeOthers(id, null);
        await repositories.audit.add(scope, { id: randomUUID(), actorId: admin.id, targetId: id, ...entry, createdAt: clock() });
        return { ...before, ...change };
      });
      if (changed && "role" in change) addPractice(changed);
    },
  };
}

/** Null when there is nothing to change, because another admin was faster. */
function describeChange(before: User, change: UserChange): { action: AuditAction; detail: string | null } | null {
  if ("role" in change) {
    return change.role === before.role ? null : { action: "user.role", detail: `${before.role} to ${change.role}` };
  }
  if (change.status === before.status) return null;
  return { action: change.status === "suspended" ? "user.suspended" : "user.activated", detail: null };
}

type Fixed = NonNullable<UserList["users"][number]["fixedBecause"]>;

const refusals: Record<Fixed, string> = {
  you: "This is you. Only another admin can change your role or suspend you.",
  sample: "This sample person is the same for everyone, so nobody can change it.",
  demo_account: "This is one of your own demo accounts, so it stays as it is.",
};

function whyFixed(admin: User, user: User): Fixed | null {
  if (user.id === admin.id) return "you";
  if (!scopeToChange(admin, user)) return "sample";
  // In a demo visit, everyone who is no sample is one of the three accounts of the visitor.
  return isDemoUser(admin) && !user.isSample ? "demo_account" : null;
}
