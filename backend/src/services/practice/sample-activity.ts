import { createHash } from "node:crypto";
import { xpFor, type Answer } from "@compilex/shared";
import type { Submission } from "../../ports/submission-repository.ts";
import type { NewUser } from "../../ports/user-repository.ts";
import type { WeeklyChallenge } from "../../ports/weekly-challenge-repository.ts";
import type { XpEvent } from "../../ports/xp-repository.ts";
import { languagesOf } from "../judge/judge.ts";
import { startOf } from "../days.ts";
import { sampleId } from "../people/samples.ts";
import type { Catalog } from "./catalog.ts";

const hour = 60 * 60_000;
const day = 24 * hour;
/** Nobody's history goes back further, so the sample world is busy now and not only long ago. */
const historyDays = 90;
/** How many sample people take part in the challenge of a week. Only old members, so it is the same group all week. */
const challengers = 9;
const oldMemberDays = 100;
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
      // Everybody has a favorite.
      language: languages[Math.floor(chance(person.username) * languages.length)]!,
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
    const count = Math.round(chance(username, "count") ** 1.9 * catalog.all.length * Math.min(1, activeDays / 40));
    const favorites = catalog.all
      .map((problem) => ({ problem, order: ease[problem.difficulty] + chance(username, problem.slug) * 1.5 }))
      .toSorted((a, b) => a.order - b.order)
      .slice(0, count);
    for (const { problem } of favorites) {
      // The square puts more of it into the last weeks.
      const daysAgo = chance(username, problem.slug, "day") ** 2 * activeDays;
      solve(person, problem.slug, new Date(now.getTime() - daysAgo * day));
    }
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

/** A number from 0 to 1 that is always the same for the same words. */
const chance = (...words: string[]) => createHash("sha256").update(words.join(" ")).digest().readUInt32BE() / 2 ** 32;
