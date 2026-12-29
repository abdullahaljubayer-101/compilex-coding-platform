import { exampleChats, exampleCompany, lessonQuizXp, xpFor } from "@compilex/shared";
import { demoBookmarks, demoDraft, demoFollows, demoLearning, demoSubmissions } from "../../../content/demo-history.ts";
import type { Repositories } from "../../ports/database.ts";
import { sampleWorkspace, type Scope } from "../../ports/scope.ts";
import type { NewUser } from "../../ports/user-repository.ts";
import { dayOf, daysLater, momentOf } from "../days.ts";
import { sampleId } from "../people/samples.ts";
import type { Rewards } from "../ranking/rewards.ts";
import type { Catalog } from "./catalog.ts";

export type DemoHistory = (repositories: Repositories, scope: Scope, learner: NewUser) => Promise<void>;

const hour = 60 * 60_000;
const sampleScope: Scope = { reads: [sampleWorkspace], writes: null };

/** Gives the learner of a new demo visit some solved problems and lessons, a draft, bookmarks, chats and people to follow. Call it in a transaction. */
export function createDemoHistory(catalog: Catalog, { giveBadges }: Pick<Rewards, "giveBadges">): DemoHistory {
  return async (repositories, scope, learner) => {
    const { users, submissions, learning, xp, activity, follows, drafts, bookmarks, chats } = repositories;
    const before = (hours: number) => new Date(learner.createdAt.getTime() - hours * hour);
    const momentAt = (daysAgo: number, time: string) => momentOf(daysLater(dayOf(learner.createdAt), -daysAgo), time);
    const mine = { userId: learner.id };

    for (const [index, { slug, language, code, verdict, daysAgo, time }] of demoSubmissions.entries()) {
      const createdAt = momentAt(daysAgo, time);
      const { version, tests } = catalog.prepare(slug);
      const passed = verdict === "accepted" ? tests.length : 0;
      await submissions.save(scope, {
        ...{ ...mine, language, code, verdict, passed },
        id: sampleId(`submission ${learner.id} ${index}`),
        problemSlug: slug,
        problemVersion: version,
        codeHash: `example ${index}`,
        total: tests.length,
        result: null,
        createdAt,
      });
      if (verdict !== "accepted") continue;
      const amount = xpFor[catalog.find(slug).difficulty];
      await xp.add(scope, { ...mine, reason: "problem_solved", ref: slug, amount, createdAt });
      await activity.add(learner.id, dayOf(createdAt));
    }

    const { path, course, startedDaysAgo, passed, savedCourse, savedTutorial } = demoLearning;
    const startedAt = momentAt(startedDaysAgo, "18:00");
    await learning.enroll(scope, { ...mine, type: "path", slug: path, createdAt: startedAt });
    await learning.enroll(scope, { ...mine, type: "course", slug: course, createdAt: startedAt });
    for (const { lesson, daysAgo, time } of passed) {
      const passedAt = momentAt(daysAgo, time);
      await learning.pass(scope, { ...mine, course, lesson, passedAt });
      await xp.add(scope, { ...mine, reason: "lesson_quiz", ref: `${course}/${lesson}`, amount: lessonQuizXp, createdAt: passedAt });
      await activity.add(learner.id, dayOf(passedAt));
    }
    await bookmarks.add(learner.id, "course", savedCourse, startedAt);
    await bookmarks.add(learner.id, "tutorial", savedTutorial, startedAt);

    await giveBadges(repositories, learner.id);
    const { slug, ...draft } = demoDraft;
    await drafts.save(learner.id, slug, { ...draft, updatedAt: before(2) });
    for (const username of demoFollows) {
      const person = await users.findByUsername(sampleScope, username);
      if (person) await follows.add(learner.id, person.id, before(3));
    }
    for (const marked of demoBookmarks) await bookmarks.add(learner.id, "problem", marked, before(3));
    for (const [index, { title, problem, task, question, answer }] of exampleChats.entries()) {
      const id = sampleId(`${learner.id} chat ${index}`);
      const at = before(20 * (index + 1));
      const message = (role: "user" | "assistant", text: string, company: string | null) => ({
        ...{ id: sampleId(`${id} ${role}`), role, task, text, company },
        ...{ isCut: false, createdAt: at },
      });
      await chats.create({ id, userId: learner.id, title, problemSlug: problem, createdAt: at, updatedAt: at });
      await chats.addMessages(id, [message("user", question, null), message("assistant", answer, exampleCompany)], at);
    }
  };
}
