import { lessonQuizXp, xpFor, type Answer } from "@compilex/shared";
import { samplePeople } from "../../../content/sample-people.ts";
import type { Submission } from "../../ports/submission-repository.ts";
import type { NewUser } from "../../ports/user-repository.ts";
import type { WeeklyChallenge } from "../../ports/weekly-challenge-repository.ts";
import type { XpEvent } from "../../ports/xp-repository.ts";
import { languagesOf } from "../judge/judge.ts";
import { monthOf, startOf, weekOf } from "../days.ts";
import { chance, sampleId, sampleUsername } from "../people/samples.ts";
import type { Catalog } from "./catalog.ts";

const hour = 60 * 60_000;
const day = 24 * hour;
/** Nobody's history goes back further, so the sample world is busy now and not only long ago. */
const historyDays = 90;
/** How many sample people take part in the challenge of a week. Only old members, so it is the same group all week. */
const challengers = 9;
const oldMemberDays = 100;
/** How many learners always have a solved problem in this week and this month, so no board is empty on its first day. */
const busyNow = 12;
/** This part of them knows several languages. All others have a favorite. */
const polyglots = 0.3;
const beginners = new Map(samplePeople.flatMap(({ name, onlyDone }) => (onlyDone ? [[sampleUsername(name), onlyDone]] : [])));
const ease = { easy: 0, medium: 1, hard: 2 };

/**
 * What the sample people have solved. It follows only from their names and the date, so every night gives the same
 * history again, one day later. Some have solved a lot, some almost nothing and a few nothing at all.
 */
export function describeSampleActivity(
  catalog: Pick<Catalog, "all">,
  people: NewUser[],
  weeks: WeeklyChallenge[],
  now: Date,
): { submissions: Submission[]; xp: XpEvent[] } {
  const learners = people.filter(({ role }) => role === "learner");
  // The beginning of the week or of the month, whatever is later.
  const recently = Math.max(startOf(weekOf(now)).getTime(), startOf(monthOf(now)).getTime());
  /** Some moment since then, but not before the person joined. */
  const recentMoment = ({ username, createdAt }: NewUser, what: string) => {
    const start = Math.max(recently, createdAt.getTime());
    return new Date(start + chance(username, what, "recent") * (now.getTime() - start));
  };
  const knowsMany = ({ username }: NewUser) => chance(username, "polyglot") < polyglots;
  const solved = new Map<string, Submission>();
  const xp: XpEvent[] = [];

  function solve(person: NewUser, slug: string, createdAt: Date): void {
    const problem = catalog.all.find((known) => known.slug === slug);
    // A problem of an old week can be gone.
    if (!problem) return;
    const languages: Answer["language"][] = languagesOf(problem);
    const id = sampleId(`submission ${person.username} ${slug}`);
    solved.set(id, {
      id,
      userId: person.id,
      problemSlug: slug,
      problemVersion: "sample",
      language: languages[Math.floor(chance(person.username, knowsMany(person) ? slug : "") * languages.length)]!,
      code: "",
      codeHash: "sample",
      verdict: "accepted",
      passed: 0,
      total: 0,
      result: null,
      createdAt,
    });
  }

  for (const person of learners) {
    const { username, createdAt } = person;
    const activeDays = Math.min(historyDays, (now.getTime() - createdAt.getTime()) / day);
    // Everyone needs some time, and diligence is not the same for all. The high power keeps many of them near the start,
    // however many problems there are, so a new learner can pass somebody with the first right answers.
    const beginner = beginners.get(username);
    const count =
      beginner?.problems ?? Math.round(chance(username, "count") ** 1.9 * catalog.all.length * Math.min(1, activeDays / 40));
    const favorites = catalog.all
      .map((problem) => ({ problem, order: ease[problem.difficulty] + chance(username, problem.slug) * 1.5 }))
      .toSorted((a, b) => a.order - b.order)
      .slice(0, count);
    for (const { problem } of favorites) {
      // The square puts more of it into the last weeks.
      const daysAgo = chance(username, problem.slug, "day") ** 2 * activeDays;
      solve(person, problem.slug, new Date(now.getTime() - daysAgo * day));
    }
    for (let number = 1; number <= (beginner?.quizzes ?? 0); number++) {
      const ref = `sample-quiz-${number}`;
      xp.push({ userId: person.id, reason: "lesson_quiz", ref, amount: lessonQuizXp, createdAt: recentMoment(person, ref) });
    }
  }

  const active = learners
    .filter(({ id }) => [...solved.values()].some(({ userId }) => userId === id))
    .toSorted((a, b) => chance(a.username, "busy") - chance(b.username, "busy"))
    .slice(0, busyNow);
  for (const person of active) {
    const newest = [...solved.values()]
      .filter(({ userId }) => userId === person.id)
      .reduce((a, b) => (a.createdAt > b.createdAt ? a : b));
    if (newest.createdAt.getTime() < recently) newest.createdAt = recentMoment(person, newest.problemSlug);
  }

  const hasBonus = new Set<string>();
  for (const { weekStart, problemSlug, bonusXp } of weeks) {
    const start = startOf(weekStart).getTime();
    const group = learners
      .filter(({ createdAt }) => now.getTime() - createdAt.getTime() > oldMemberDays * day)
      .toSorted((a, b) => chance(a.username, weekStart) - chance(b.username, weekStart))
      .slice(0, challengers);
    for (const [index, person] of group.entries()) {
      // The first three are always very quick, so a new week does not start with an empty list.
      const createdAt = new Date(start + (index < 3 ? index * 0.4 + 0.2 : 9 + index * 14 + chance(person.username) * 4) * hour);
      const key = `${person.id} ${problemSlug}`;
      if (createdAt > now || hasBonus.has(key)) continue;
      hasBonus.add(key);
      solve(person, problemSlug, createdAt);
      xp.push({ userId: person.id, reason: "weekly_bonus", ref: problemSlug, amount: bonusXp, createdAt });
    }
  }

  for (const { userId, problemSlug, createdAt } of solved.values()) {
    const { difficulty } = catalog.all.find(({ slug }) => slug === problemSlug)!;
    xp.push({ userId, reason: "problem_solved", ref: problemSlug, amount: xpFor[difficulty], createdAt });
  }
  return { submissions: [...solved.values()], xp };
}
