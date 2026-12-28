import { badges as allBadges, type Badge } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { createMemoryDatabase } from "../../src/adapters/memory/database.ts";
import { dayOf, monthOf, startOf, weekOf } from "../../src/services/days.ts";
import { library } from "../../src/services/learning/library.ts";
import { describeSampleLearning } from "../../src/services/learning/sample-learning.ts";
import { describeSamplePeople } from "../../src/services/people/samples.ts";
import { createCatalog } from "../../src/services/practice/catalog.ts";
import { describeSampleActivity } from "../../src/services/practice/sample-activity.ts";
import { createWeeklyChallenges } from "../../src/services/practice/weekly.ts";
import { describeSampleRanking } from "../../src/services/ranking/sample-ranking.ts";
import { streakOf } from "../../src/services/ranking/streaks.ts";

const catalog = createCatalog("");

/** The sample world at some moment, after the site has been open for a while. */
async function describeWorld(now: Date) {
  const { repositories } = createMemoryDatabase();
  const weekly = createWeeklyChallenges(catalog, repositories);
  for (let week = 12; week >= 0; week--) await weekly.at(new Date(now.getTime() - week * 7 * 24 * 60 * 60_000));
  const people = describeSamplePeople(now);
  const { submissions, xp } = describeSampleActivity(catalog, people, await repositories.weeklyChallenges.list(13), now);
  const learning = describeSampleLearning(people, submissions, now);
  const activity = { submissions, passed: learning.passed, enrollments: learning.enrollments, xp: [...xp, ...learning.xp] };
  const categoryOf = (slug: string) => catalog.all.find((problem) => problem.slug === slug)?.category;
  const ranking = describeSampleRanking(people, activity, categoryOf, now);
  const learners = people.filter(({ role }) => role === "learner");
  const pointsSince = (day: string) =>
    learners
      .map(({ id }) => activity.xp.filter(({ userId, createdAt }) => userId === id && createdAt >= startOf(day)))
      .map((events) => events.reduce((sum, { amount }) => sum + amount, 0))
      .filter((points) => points > 0)
      .toSorted((a, b) => a - b);
  return { people, learners, ...activity, ...ranking, pointsSince };
}

/** All of them in Dhaka. The nightly job runs in the first hour of a day. */
const moments = [
  ["in the middle of a month", "2027-01-20T18:00:00+06:00"],
  ["in the first minutes of a year", "2027-01-01T00:05:00+06:00"],
  ["in the first minutes of a week", "2027-01-11T00:05:00+06:00"],
  ["in the first minutes of a week and a month together", "2027-02-01T00:05:00+06:00"],
  ["on the last evening of a month", "2027-02-28T23:50:00+06:00"],
] as const;

describe.each(moments)("the sample people %s", (_when, time) => {
  const now = new Date(time);

  it("have points from very low to high, altogether, in this month and in this week", async () => {
    const { pointsSince } = await describeWorld(now);
    const allTime = pointsSince("2000-01-01");
    expect(allTime.slice(0, 3)).toEqual([10, 20, 40]);
    expect(allTime.filter((points) => points < 300).length).toBeGreaterThanOrEqual(5);
    expect(allTime.at(-1)).toBeGreaterThan(2000);
    // The learner of a new demo visit has 170, and shall stand on the first page with its 20 rows.
    expect(allTime.filter((points) => points >= 170).length).toBeLessThan(20);
    expect(new Set(allTime).size).toBeGreaterThan(15);
    for (const start of [monthOf(now), weekOf(now)]) {
      const recent = pointsSince(start);
      expect(recent.length).toBeGreaterThanOrEqual(15);
      // One easy problem brings 50, so it is enough to pass somebody everywhere.
      expect(recent[2]).toBeLessThan(50);
      expect(recent.at(-1)).toBeGreaterThanOrEqual(100);
    }
  });

  it("have done nothing in the future or before they joined", async () => {
    const { people, submissions, enrollments, passed, xp, days, badges, follows } = await describeWorld(now);
    const joined = new Map(people.map(({ id, createdAt }) => [id, createdAt]));
    const moments = [
      ...[...submissions, ...enrollments, ...xp].map(({ userId, createdAt }) => [userId, createdAt] as const),
      ...passed.map(({ userId, passedAt }) => [userId, passedAt] as const),
      ...follows.map(({ followerId, createdAt }) => [followerId, createdAt] as const),
    ];
    for (const [id, moment] of moments) {
      expect(moment.getTime()).toBeLessThanOrEqual(now.getTime());
      expect(moment.getTime()).toBeGreaterThanOrEqual(joined.get(id)!.getTime());
    }
    for (const { userId, day } of [...days, ...badges.map(({ userId, earnedAt }) => ({ userId, day: dayOf(earnedAt) }))]) {
      expect(day <= dayOf(now) && day >= dayOf(joined.get(userId)!)).toBe(true);
    }
  });

  it("have streaks of different lengths, all badges that can be earned, and people whom they follow", async () => {
    const { learners, days, submissions, passed, badges, follows } = await describeWorld(now);
    const streaks = learners.map(({ id }) => streakOf(days.filter(({ userId }) => userId === id).map(({ day }) => day), dayOf(now)));
    const current = streaks.map((streak) => streak.current);
    expect(current.filter((length) => length === 0).length).toBeGreaterThan(3);
    expect(current.filter((length) => length >= 7).length).toBeGreaterThan(3);
    expect(Math.max(...current)).toBeGreaterThanOrEqual(30);
    // Whoever solved something or passed a quiz on a day was active on it.
    const activeDays = new Set(days.map(({ userId, day }) => `${userId} ${day}`));
    for (const { userId, createdAt } of submissions) expect(activeDays).toContain(`${userId} ${dayOf(createdAt)}`);
    for (const { userId, passedAt } of passed) expect(activeDays).toContain(`${userId} ${dayOf(passedAt)}`);

    const kinds = new Set<Badge>(badges.map(({ badge }) => badge));
    expect([...kinds].toSorted()).toEqual([...allBadges].toSorted());
    expect(new Set(badges.map(({ userId, badge }) => `${userId} ${badge}`)).size).toBe(badges.length);

    const ids = new Set(learners.map(({ id }) => id));
    expect(follows.length).toBeGreaterThan(50);
    expect(follows.every(({ followerId, followedId }) => followerId !== followedId && ids.has(followerId) && ids.has(followedId))).toBe(true);
  });

  it("take the real courses in the order of their lessons, and are everywhere between the start and the end", async () => {
    const { enrollments, passed, xp } = await describeWorld(now);
    const lengths = new Map<string, number[]>();
    for (const { userId, type, slug, createdAt } of enrollments) {
      if (type === "path") {
        expect(library.paths.map((path) => path.slug)).toContain(slug);
        continue;
      }
      const own = passed.filter((entry) => entry.userId === userId && entry.course === slug);
      expect(own.map(({ lesson }) => lesson)).toEqual(library.findCourse(slug).lessons.slice(0, own.length).map((lesson) => lesson.slug));
      const times = [createdAt, ...own.map(({ passedAt }) => passedAt)].map((time) => time.getTime());
      expect(times).toEqual(times.toSorted((a, b) => a - b));
      lengths.set(slug, [...(lengths.get(slug) ?? []), own.length]);
    }
    for (const { slug, lessons } of library.courses) {
      const counts = lengths.get(slug) ?? [];
      if (lessons.length === 0) expect(counts).toEqual([]);
      else expect([Math.min(...counts) < 3, counts.some((count) => count === 3 || count === 4), Math.max(...counts)]).toEqual([true, true, 5]);
      expect(counts.length >= 6).toBe(lessons.length > 0);
    }
    // Every quiz has its points and every point its quiz.
    const quizzes = xp.filter(({ reason }) => reason === "lesson_quiz").map(({ userId, ref }) => `${userId} ${ref}`);
    expect(quizzes.toSorted()).toEqual(passed.map(({ userId, course, lesson }) => `${userId} ${course}/${lesson}`).toSorted());
    expect(new Set(quizzes).size).toBe(quizzes.length);
  });
});
