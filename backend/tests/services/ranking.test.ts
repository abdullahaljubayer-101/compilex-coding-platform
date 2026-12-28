import { levelOf, levelStartsAt } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import { dayOf, daysLater, monthOf, startOf, weekOf } from "../../src/services/days.ts";
import { library } from "../../src/services/learning/library.ts";
import { earnedBadges, type History } from "../../src/services/ranking/badges.ts";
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

describe("badges", () => {
  const at = (day: string) => new Date(`${day}T06:00:00Z`);
  const answer = (day: string, language: History["answers"][number]["language"], category: History["answers"][number]["category"]) => ({
    ...{ language, category },
    createdAt: at(day),
  });
  const points = (day: string, amount: number, reason: "problem_solved" | "weekly_bonus" = "problem_solved") => ({
    ...{ amount, reason },
    createdAt: at(day),
  });
  const inARow = (count: number, first = "2027-01-01") => Array.from({ length: count }, (_, index) => daysLater(first, index));
  const nothing: History = { answers: [], xp: [], days: [], finishedCourses: [] };
  const earned = (history: Partial<History>) =>
    Object.fromEntries(earnedBadges({ ...nothing, ...history }).map(({ badge, earnedAt }) => [badge, dayOf(earnedAt)]));

  it("are not there without a reason", () => {
    expect(earned({})).toEqual({});
  });

  it("come for the first answer, and for the last missing language and category", () => {
    const answers = [
      answer("2027-01-01", "javascript", "frontend"),
      answer("2027-01-02", "python", "algorithms"),
      answer("2027-01-02", "sql", "database"),
      answer("2027-01-03", "java", "data_structures"),
      answer("2027-01-04", "c", "algorithms"),
      answer("2027-01-05", "javascript", "backend"),
    ];
    expect(earned({ answers })).toEqual({ first_solve: "2027-01-01", all_categories: "2027-01-05" });
    // SQL is not one of the five languages, and a problem that is gone has no category.
    const all = [...answers, answer("2027-01-06", "cpp", undefined), answer("2027-01-07", "cpp", "algorithms")];
    expect(earned({ answers: all })).toEqual({ first_solve: "2027-01-01", all_categories: "2027-01-05", five_languages: "2027-01-06" });
  });

  it("come on the 7th and the 30th day in a row, and stay after the streak is over", () => {
    expect(earned({ days: inARow(6) })).toEqual({});
    expect(earned({ days: inARow(7) })).toEqual({ streak_7: "2027-01-07" });
    expect(earned({ days: [...inARow(29), "2027-03-01"] })).toEqual({ streak_7: "2027-01-07" });
    expect(earned({ days: inARow(30) })).toEqual({ streak_7: "2027-01-07", streak_30: "2027-01-30" });
    expect(earned({ days: [...inARow(6), ...inARow(6, "2027-01-08")] })).toEqual({});
  });

  it("come with 1,000 XP and with the challenge of a week", () => {
    const xp = [points("2027-01-01", 900), points("2027-01-02", 50, "weekly_bonus"), points("2027-01-03", 49)];
    expect(earned({ xp })).toEqual({ weekly_winner: "2027-01-02" });
    expect(earned({ xp: [...xp, points("2027-01-04", 1)] })).toEqual({ weekly_winner: "2027-01-02", xp_1000: "2027-01-04" });
  });

  it("come with the first finished course", () => {
    const finishedCourses = [{ finishedAt: at("2027-01-03") }, { finishedAt: at("2027-01-09") }];
    expect(earned({ finishedCourses })).toEqual({ course_finisher: "2027-01-03" });
  });
});

describe("a finished course", () => {
  const python = library.findCourse("introduction-to-python");
  const passed = python.lessons.map(({ slug }, index) => ({ course: python.slug, lesson: slug, passedAt: new Date(2027, 0, index + 1) }));

  it("needs every lesson, in whatever order, and counts from the last one", () => {
    expect(library.finished([])).toEqual([]);
    expect(library.finished(passed.slice(1))).toEqual([]);
    expect(library.finished(passed.map((entry) => ({ ...entry, course: "typescript-fundamentals" })))).toEqual([]);
    const another = { course: "typescript-fundamentals", lesson: "generics", passedAt: new Date(2027, 0, 9) };
    expect(library.finished([...passed, another])).toEqual([{ slug: python.slug, finishedAt: passed.at(-1)!.passedAt }]);
  });

  it("is never one that nobody has written yet", () => {
    const empty = library.courses.filter(({ lessons }) => lessons.length === 0);
    const invented = empty.map(({ slug }) => ({ course: slug, lesson: "one", passedAt: new Date() }));
    expect(library.finished(invented)).toEqual([]);
  });
});
