import type { Badge } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { createMemoryDatabase } from "../../src/adapters/memory/database.ts";
import { dayOf, monthOf, startOf, weekOf } from "../../src/services/days.ts";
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
  const activity = describeSampleActivity(catalog, people, await repositories.weeklyChallenges.list(13), now);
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
    const { people, submissions, xp, days, badges, follows } = await describeWorld(now);
    const joined = new Map(people.map(({ id, createdAt }) => [id, createdAt]));
    const moments = [
      ...[...submissions, ...xp].map(({ userId, createdAt }) => [userId, createdAt] as const),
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
    const { learners, days, submissions, badges, follows } = await describeWorld(now);
    const streaks = learners.map(({ id }) => streakOf(days.filter(({ userId }) => userId === id).map(({ day }) => day), dayOf(now)));
    const current = streaks.map((streak) => streak.current);
    expect(current.filter((length) => length === 0).length).toBeGreaterThan(3);
    expect(current.filter((length) => length >= 7).length).toBeGreaterThan(3);
    expect(Math.max(...current)).toBeGreaterThanOrEqual(30);
    // Whoever solved something on a day was active on it.
    const activeDays = new Set(days.map(({ userId, day }) => `${userId} ${day}`));
    for (const { userId, createdAt } of submissions) expect(activeDays).toContain(`${userId} ${dayOf(createdAt)}`);

    const kinds = new Set<Badge>(badges.map(({ badge }) => badge));
    expect([...kinds].toSorted()).toEqual(["all_categories", "first_solve", "five_languages", "streak_30", "streak_7", "weekly_winner", "xp_1000"]);
    expect(new Set(badges.map(({ userId, badge }) => `${userId} ${badge}`)).size).toBe(badges.length);

    const ids = new Set(learners.map(({ id }) => id));
    expect(follows.length).toBeGreaterThan(50);
    expect(follows.every(({ followerId, followedId }) => followerId !== followedId && ids.has(followerId) && ids.has(followedId))).toBe(true);
  });
});
