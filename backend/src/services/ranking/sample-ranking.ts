import type { Category } from "@compilex/shared";
import type { EarnedBadge } from "../../ports/badge-repository.ts";
import type { Follow } from "../../ports/follow-repository.ts";
import type { PassedLesson } from "../../ports/learning-repository.ts";
import type { Submission } from "../../ports/submission-repository.ts";
import type { NewUser } from "../../ports/user-repository.ts";
import type { XpEvent } from "../../ports/xp-repository.ts";
import { dayOf, daysLater } from "../days.ts";
import { library } from "../learning/library.ts";
import { chance } from "../people/samples.ts";
import { earnedBadges } from "./badges.ts";

const longestStreak = 45;
/** This part of the learners practices every day at the moment, and as many had such a time before. */
const withStreak = 0.4;

interface SampleRanking {
  days: { userId: string; day: string }[];
  badges: (EarnedBadge & { userId: string })[];
  follows: Follow[];
}

/**
 * The days, badges and follows of the sample people. Badges follow the same rules as those of everybody else, and
 * whoever has only begun has no long streak.
 */
export function describeSampleRanking(
  people: NewUser[],
  activity: { submissions: Submission[]; passed: PassedLesson[]; xp: XpEvent[] },
  categoryOf: (slug: string) => Category | undefined,
  now: Date,
): SampleRanking {
  const ranking: SampleRanking = { days: [], badges: [], follows: [] };
  const learners = people.filter(({ role }) => role === "learner");
  const byTime = <T extends { userId: string; createdAt: Date }>(events: T[], id: string) =>
    events.filter(({ userId }) => userId === id).toSorted((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  for (const person of learners) {
    const { id: userId, username } = person;
    const submissions = byTime(activity.submissions, userId);
    const answers = submissions.map((answer) => ({ ...answer, category: categoryOf(answer.problemSlug) }));
    const lessons = activity.passed
      .filter((lesson) => lesson.userId === userId)
      .toSorted((a, b) => a.passedAt.getTime() - b.passedAt.getTime());
    const practiced = answers.length >= 3 ? daysInARow(person, now) : [];
    const moments = [...answers.map(({ createdAt }) => createdAt), ...lessons.map(({ passedAt }) => passedAt)];
    const days = [...new Set([...practiced, ...moments.map(dayOf)])].sort();

    ranking.days.push(...days.map((day) => ({ userId, day })));
    const history = { answers, days, xp: byTime(activity.xp, userId), finishedCourses: library.finished(lessons) };
    ranking.badges.push(...earnedBadges(history).map((badge) => ({ ...badge, userId })));

    // Some follow many and some nobody, and some are followed by many.
    const interest = chance(username, "follows") * 0.45;
    for (const other of learners) {
      if (other === person || chance(username, other.username, "follows") > interest * (0.4 + chance(other.username, "liked"))) continue;
      const createdAt = new Date(Math.max(person.createdAt.getTime(), other.createdAt.getTime()));
      ranking.follows.push({ followerId: userId, followedId: other.id, createdAt });
    }
  }
  return ranking;
}

/** Solving old problems in a new way counts too, so a streak can be longer than the list of solved problems. */
function daysInARow({ username, createdAt }: NewUser, now: Date): string[] {
  const kind = chance(username, "streak");
  if (kind > withStreak * 2) return [];
  // It ends today. So it is still alive tomorrow, before the nightly job has moved the dates.
  const last = kind < withStreak ? dayOf(now) : daysLater(dayOf(now), -3 - Math.floor(chance(username, "end") * 20));
  const length = 2 + Math.floor(chance(username, "length") ** 1.5 * (longestStreak - 1));
  const joined = dayOf(createdAt);
  return Array.from({ length }, (_, index) => daysLater(last, -index)).filter((day) => day >= joined);
}
