import {
  storableTextSchema,
  type LearnerProfile,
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
import { dayOf } from "../days.ts";
import { library } from "../learning/library.ts";
import type { Catalog } from "../practice/catalog.ts";
import type { RankingService } from "../ranking/ranking.ts";

const pageSize = 20;
const solvedShown = 5;

export interface PeopleService {
  /** Someone who is outside the scope, or who hides the profile, does not exist for the reader. */
  find(scope: Scope, reader: User | null, username: string): Promise<User>;
  profile(scope: Scope, reader: User | null, username: string): Promise<PublicProfile>;
  saveProfile(scope: Scope, user: User, input: ProfileInput): Promise<void>;
  /** The name and role of someone who came with a login from another app. It works once. */
  welcome(scope: Scope, user: User, input: { displayName: string; role: SignUpRole }): Promise<void>;
  list(scope: Scope, query: UserListQuery): Promise<UserList>;
}

interface Parts {
  catalog: Pick<Catalog, "all">;
  ranking: RankingService;
  repositories: Repositories;
  clock: Clock;
  /** What a new employer finds on the first day. */
  addPractice: (user: User) => void;
}

export function createPeopleService({ catalog, ranking, repositories, clock, addPractice }: Parts): PeopleService {
  const { users, submissions, learning, badges, follows } = repositories;

  async function find(scope: Scope, reader: User | null, username: string): Promise<User> {
    const user = storableTextSchema.safeParse(username).success ? await users.findByUsername(scope, username) : null;
    if (!user || (!user.isPublic && user.id !== reader?.id) || user.status === "suspended") {
      throw new AppError("not_found", "This person does not exist or keeps the profile private.");
    }
    return user;
  }

  /** What somebody has done as a learner. Null for employers and admins. */
  async function learnerProfile(scope: Scope, reader: User | null, person: User): Promise<LearnerProfile | null> {
    const standing = await ranking.standing(scope, reader, person);
    if (!standing) return null;

    const solved = new Map<string, Date>();
    for (const { problemSlug, createdAt } of await submissions.accepted(person.id)) {
      if (!solved.has(problemSlug)) solved.set(problemSlug, createdAt);
    }
    const problems = catalog.all.flatMap(({ slug, title }) => {
      const solvedAt = solved.get(slug);
      return solvedAt ? [{ slug, title, solvedAt: solvedAt.toISOString() }] : [];
    });
    const [passed, enrollments] = await Promise.all([learning.passed(person.id), learning.enrollments(person.id)]);
    const courses = library.courses.flatMap(({ slug, title, lessons }) => {
      const count = lessons.filter((lesson) => passed.some((entry) => entry.course === slug && entry.lesson === lesson.slug)).length;
      const isStarted = count > 0 || enrollments.some((entry) => entry.type === "course" && entry.slug === slug);
      return isStarted ? [{ slug, title, lessons: lessons.length, passed: count }] : [];
    });
    return {
      standing,
      solved: problems.length,
      problems: catalog.all.length,
      lastSolved: problems.toSorted((a, b) => (a.solvedAt < b.solvedAt ? 1 : -1)).slice(0, solvedShown),
      courses,
      badges: (await badges.list(person.id)).map(({ badge, earnedAt }) => ({ badge, earnedOn: dayOf(earnedAt) })),
      ...(await follows.count(scope, reader?.id ?? null, person.id)),
      isFollowed: reader !== null && (await follows.followedBy(scope, reader.id)).includes(person.id),
    };
  }

  return {
    find,

    async profile(scope, reader, username) {
      const person = await find(scope, reader, username);
      const { displayName, role, bio, links, isSample, createdAt } = person;
      return {
        ...{ username, displayName, role, bio, links, isSample },
        isYou: person.id === reader?.id,
        joinedAt: createdAt.toISOString(),
        learner: await learnerProfile(scope, reader, person),
      };
    },

    async saveProfile(scope, user, input) {
      const outcome = await users.update(scope, user.id, input);
      if (outcome === "username_taken") throw fieldError("username", "Someone else has this name already.");
      if (outcome === "not_found") throw new AppError("not_found", "This account does not exist any more.");
    },

    async welcome(scope, user, input) {
      if (user.welcomedAt) throw new AppError("invalid_input", "Your account is set up already.");
      await users.update(scope, user.id, { ...input, welcomedAt: clock() });
      addPractice({ ...user, role: input.role });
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
