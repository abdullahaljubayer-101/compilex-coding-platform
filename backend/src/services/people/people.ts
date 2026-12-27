import {
  storableTextSchema,
  type ProfileInput,
  type PublicProfile,
  type SignUpRole,
  type UserList,
  type UserListQuery,
} from "@compilex/shared";
import { AppError, fieldError } from "../../app-error.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";

const pageSize = 20;

export interface PeopleService {
  /** Someone who is outside the scope, or who hides the profile, does not exist for the reader. */
  profile(scope: Scope, reader: User | null, username: string): Promise<PublicProfile>;
  saveProfile(scope: Scope, user: User, input: ProfileInput): Promise<void>;
  /** The name and role of someone who came with a login from another app. It works once. */
  welcome(scope: Scope, user: User, input: { displayName: string; role: SignUpRole }): Promise<void>;
  list(scope: Scope, query: UserListQuery): Promise<UserList>;
}

export function createPeopleService({ users }: Repositories, clock: Clock): PeopleService {
  return {
    async profile(scope, reader, username) {
      const user = storableTextSchema.safeParse(username).success ? await users.findByUsername(scope, username) : null;
      const isYou = user !== null && user.id === reader?.id;
      if (!user || (!user.isPublic && !isYou) || user.status === "suspended") {
        throw new AppError("not_found", "This person does not exist or keeps the profile private.");
      }
      const { displayName, role, bio, links, isSample, createdAt } = user;
      return { username, displayName, role, bio, links, isSample, isYou, joinedAt: createdAt.toISOString() };
    },

    async saveProfile(scope, user, input) {
      const outcome = await users.update(scope, user.id, input);
      if (outcome === "username_taken") throw fieldError("username", "Someone else has this name already.");
      if (outcome === "not_found") throw new AppError("not_found", "This account does not exist any more.");
    },

    async welcome(scope, user, input) {
      if (user.welcomedAt) throw new AppError("invalid_input", "Your account is set up already.");
      await users.update(scope, user.id, { ...input, welcomedAt: clock() });
    },

    async list(scope, { search, role, page }) {
      const found = await users.list(scope, { search, role, limit: pageSize, offset: (page - 1) * pageSize });
      return {
        users: found.users.map(({ username, displayName, email, role, status, isSample, createdAt }) => ({
          username,
          displayName,
          email,
          role,
          status,
          isSample,
          joinedAt: createdAt.toISOString(),
        })),
        total: found.total,
        pageSize,
      };
    },
  };
}
