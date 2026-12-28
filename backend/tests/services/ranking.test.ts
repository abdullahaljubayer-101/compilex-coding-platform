import { levelOf, levelStartsAt } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { dayOf, daysLater, monthOf, startOf, weekOf } from "../../src/services/days.ts";
import { streakOf } from "../../src/services/ranking/streaks.ts";

describe("a level", () => {
  it.each([[0, 1], [99, 1], [100, 2], [299, 2], [300, 3], [999, 4], [1000, 5], [4499, 9], [4500, 10]])("with %i XP is %i", (xp, level) => {
    expect(levelOf(xp)).toBe(level);
    expect(levelStartsAt(level)).toBeLessThanOrEqual(xp);
    expect(levelStartsAt(level + 1)).toBeGreaterThan(xp);
  });
});

describe("the calendar of Dhaka", () => {
  // Midnight in Dhaka is 18:00 in UTC.
  it.each([
    ["the last minute of a year", "2026-12-31T17:59:59.999Z", "2026-12-31", "2026-12-28", "2026-12-01"],
    ["the first moment of a year, in the middle of a week", "2026-12-31T18:00:00.000Z", "2027-01-01", "2026-12-28", "2027-01-01"],
    ["the last minute of a week", "2027-01-31T17:59:59.999Z", "2027-01-31", "2027-01-25", "2027-01-01"],
    ["a new week and a new month together", "2027-01-31T18:00:00.000Z", "2027-02-01", "2027-02-01", "2027-02-01"],
    ["the leap day", "2028-02-28T18:00:00.000Z", "2028-02-29", "2028-02-28", "2028-02-01"],
  ])("knows %s", (_what, time, day, week, month) => {
    const moment = new Date(time);
    expect([dayOf(moment), weekOf(moment), monthOf(moment)]).toEqual([day, week, month]);
    expect(startOf(day).getTime()).toBeLessThanOrEqual(moment.getTime());
    expect(startOf(daysLater(day, 1)).getTime()).toBeGreaterThan(moment.getTime());
  });
});

describe("a streak", () => {
  const today = "2027-03-02";
  it.each([
    ["nothing at all", [], 0, 0, false],
    ["only today", ["2027-03-02"], 1, 1, true],
    ["only yesterday, because today is not over", ["2027-03-01"], 1, 1, false],
    ["the day before yesterday, which is too long ago", ["2027-02-28"], 0, 1, false],
    ["days that go over the end of a month, until today", ["2027-02-27", "2027-02-28", "2027-03-01", "2027-03-02"], 4, 4, true],
    ["the same days without today yet", ["2027-02-27", "2027-02-28", "2027-03-01"], 3, 3, false],
    ["a gap in the middle", ["2027-02-20", "2027-02-21", "2027-02-22", "2027-03-01", "2027-03-02"], 2, 3, true],
    ["a new start after a gap yesterday", ["2027-02-27", "2027-02-28", "2027-03-02"], 1, 2, true],
  ])("with %s", (_what, days, current, longest, isTodayDone) => {
    expect(streakOf(days, today)).toEqual({ current, longest, isTodayDone });
  });
});
