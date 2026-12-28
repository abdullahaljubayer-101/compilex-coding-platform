import { lessonQuizXp, levelOf, xpFor, type Badge } from "@compilex/shared";
import type { Repositories } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { XpReason } from "../../ports/xp-repository.ts";
import { library } from "../learning/library.ts";
import type { Catalog } from "../practice/catalog.ts";
import type { ChallengeOfWeek } from "../practice/weekly.ts";
import { dayOf } from "../days.ts";
import { earnedBadges } from "./badges.ts";

export interface Reward {
  xp: number;
  bonusXp: number;
  /** The level that was reached with it, if it is a new one. */
  newLevel: number | null;
  newBadges: Badge[];
  /** The day does not count for the streak yet, because the same code was accepted before. */
  needsNewCode: boolean;
}

export const noReward: Reward = { xp: 0, bonusXp: 0, newLevel: null, newBadges: [], needsNewCode: false };

interface RightAnswer {
  userId: string;
  slug: string;
  createdAt: Date;
  /** The one of the week in which the answer was handed in. */
  challenge: ChallengeOfWeek;
  /** Whether the same code was accepted for this problem before. See `isSameCode`. */
  isKnownCode: boolean;
}

interface PassedQuiz {
  userId: string;
  /** The course and the lesson. */
  ref: string;
  passedAt: Date;
}

/**
 * Gives learners what they have earned: points, the day for the streak, and badges.
 * Call it in the transaction that saved the answer, after `users.lock`. Without the lock, two answers at the same
 * moment would not know of each other, and a badge that needs both would be missed.
 */
export interface Rewards {
  give(repositories: Repositories, scope: Scope, answer: RightAnswer): Promise<Reward>;

  /** Only for a quiz that was never passed before. */
  giveForQuiz(repositories: Repositories, scope: Scope, quiz: PassedQuiz): Promise<Omit<Reward, "bonusXp" | "needsNewCode">>;

  /** Gives every badge that somebody has earned and does not have yet, and returns these. */
  giveBadges(repositories: Repositories, userId: string): Promise<Badge[]>;
}

/** Other spaces and line breaks do not make new code. Otherwise one more space every day would keep a streak alive. */
export const isSameCode = (one: string, other: string) => withoutSpaces(one) === withoutSpaces(other);
const withoutSpaces = (code: string) => code.replaceAll(/\s+/g, "");

export function createRewards(catalog: Catalog): Rewards {
  const categoryOf = (slug: string) => catalog.all.find((problem) => problem.slug === slug)?.category;

  async function giveBadges({ submissions, xp, activity, badges, learning }: Repositories, userId: string): Promise<Badge[]> {
    const answers = await submissions.accepted(userId);
    const earned = earnedBadges({
      answers: answers.map((answer) => ({ ...answer, category: categoryOf(answer.problemSlug) })),
      xp: await xp.list(userId),
      days: (await activity.days([userId])).get(userId) ?? [],
      finishedCourses: library.finished(await learning.passed(userId)),
    });
    const known = new Set((await badges.list(userId)).map(({ badge }) => badge));
    const fresh = earned.filter(({ badge }) => !known.has(badge));
    for (const badge of fresh) await badges.add(userId, badge);
    return fresh.map(({ badge }) => badge);
  }

  /** What the points of this moment have changed. Call it after giving them. */
  async function lookAtTotal(repositories: Repositories, userId: string, points: number) {
    const total = await repositories.xp.total(userId);
    const level = levelOf(total);
    return {
      newLevel: level > levelOf(total - points) ? level : null,
      newBadges: await giveBadges(repositories, userId),
    };
  }

  return {
    giveBadges,

    async giveForQuiz(repositories, scope, { userId, ref, passedAt }) {
      const { xp, activity } = repositories;
      await activity.add(userId, dayOf(passedAt));
      const event = { userId, reason: "lesson_quiz", ref, amount: lessonQuizXp, createdAt: passedAt } as const;
      const points = (await xp.add(scope, event)) ? lessonQuizXp : 0;
      return { xp: points, ...(await lookAtTotal(repositories, userId, points)) };
    },

    async give(repositories, scope, { userId, slug, createdAt, challenge, isKnownCode }) {
      const { xp, activity } = repositories;
      const award = async (reason: XpReason, amount: number) =>
        (await xp.add(scope, { userId, reason, ref: slug, amount, createdAt })) ? amount : 0;

      // Also for a problem that was solved before, because solving it in a new way is practicing too.
      const day = dayOf(createdAt);
      if (!isKnownCode) await activity.add(userId, day);
      const isDayDone = (await activity.days([userId])).get(userId)?.includes(day) ?? false;
      const points = await award("problem_solved", xpFor[catalog.find(slug).difficulty]);
      const bonusXp = challenge.problemSlug === slug ? await award("weekly_bonus", challenge.bonusXp) : 0;
      const news = await lookAtTotal(repositories, userId, points + bonusXp);
      return { xp: points, bonusXp, ...news, needsNewCode: !isDayDone };
    },
  };
}
