import { xpFor } from "@compilex/shared";
import { demoBookmarks, demoDraft, demoSubmissions } from "../../../content/demo-history.ts";
import type { Repositories } from "../../ports/database.ts";
import type { Scope } from "../../ports/scope.ts";
import type { NewUser } from "../../ports/user-repository.ts";
import { sampleId } from "../people/samples.ts";
import type { Catalog } from "./catalog.ts";

export type DemoHistory = (repositories: Repositories, scope: Scope, learner: NewUser) => Promise<void>;

const hour = 60 * 60_000;

/** Gives the learner of a new demo visit some solved problems, a draft and bookmarks. Call it in a transaction. */
export function createDemoHistory(catalog: Catalog): DemoHistory {
  return async ({ submissions, xp, drafts, bookmarks }, scope, learner) => {
    const before = (hours: number) => new Date(learner.createdAt.getTime() - hours * hour);
    const mine = { userId: learner.id };

    for (const [index, { slug, language, code, verdict, hoursAgo }] of demoSubmissions.entries()) {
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
        createdAt: before(hoursAgo),
      });
      if (verdict !== "accepted") continue;
      const amount = xpFor[catalog.find(slug).difficulty];
      await xp.add(scope, { ...mine, reason: "problem_solved", ref: slug, amount, createdAt: before(hoursAgo) });
    }
    const { slug, ...draft } = demoDraft;
    await drafts.save(learner.id, slug, { ...draft, updatedAt: before(2) });
    for (const marked of demoBookmarks) await bookmarks.add(learner.id, "problem", marked, before(3));
  };
}
