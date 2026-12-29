import { AppError } from "../../app-error.ts";
import { limits } from "../../policies/limits.ts";
import { canEarn } from "../../policies/permissions.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { User } from "../../ports/user-repository.ts";
import type { Limiter } from "../limiter.ts";
import type { PeopleService } from "./people.ts";

export interface FollowService {
  follow(scope: Scope, user: User, username: string): Promise<void>;
  unfollow(scope: Scope, user: User, username: string): Promise<void>;
}

interface Parts {
  people: Pick<PeopleService, "find">;
  repositories: Pick<Repositories, "follows">;
  limiter: Limiter;
  clock: Clock;
}

export function createFollowService({ people, repositories: { follows }, limiter, clock }: Parts): FollowService {
  return {
    async follow(scope, user, username) {
      await limiter.take(limits.savesPerUser, user.id);
      const person = await people.find(scope, user, username);
      if (person.id === user.id) throw new AppError("invalid_input", "You cannot follow yourself. You are always on your own list.");
      if (!canEarn(person)) throw new AppError("invalid_input", "Only learners can be followed, because following is about points.");
      await follows.add(user.id, person.id, clock());
    },

    async unfollow(scope, user, username) {
      await limiter.take(limits.savesPerUser, user.id);
      await follows.remove(user.id, (await people.find(scope, user, username)).id);
    },
  };
}
