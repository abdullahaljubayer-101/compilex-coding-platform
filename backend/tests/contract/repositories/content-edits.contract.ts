import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { everyonesContent, type ContentEdit } from "../../../src/ports/content-edit-repository.ts";
import type { Database, Repositories } from "../../../src/ports/database.ts";
import { aUser, demoScope, realScope } from "../../helpers/people.ts";

const at = (minute: number) => new Date(Date.UTC(2027, 0, 10, 12, minute));

export function describeContentEdits(database: () => Database) {
  describe("the changes of the content", () => {
    let repositories: Repositories;
    let edit: ContentEdit;
    beforeEach(async () => {
      repositories = database().repositories;
      const admin = aUser({ role: "admin" });
      await repositories.users.create(realScope, admin);
      edit = {
        ...{ workspaceId: everyonesContent, type: "problem", slug: "two-sum", isHidden: false, editedBy: admin.id, updatedAt: at(1) },
        texts: { title: { was: "Two Sum", now: "Two \"Sums\" \\ 💡" } },
      };
    });

    it("come back exactly as they were saved, and only those of the asked workspaces", async () => {
      const { contentEdits } = repositories;
      const visit = randomUUID();
      const ofVisit: ContentEdit = { ...edit, workspaceId: visit, texts: {}, isHidden: true, editedBy: null };
      const lesson: ContentEdit = { ...edit, type: "lesson", slug: "introduction-to-python.lists" };
      for (const one of [edit, ofVisit, lesson]) expect(await contentEdits.save(one, null)).toBe(true);
      expect(await contentEdits.list([everyonesContent])).toEqual(expect.arrayContaining([edit, lesson]));
      expect(await contentEdits.list([visit])).toEqual([ofVisit]);
      expect(await contentEdits.list([everyonesContent, visit])).toHaveLength(3);
      expect(await contentEdits.list([randomUUID()])).toEqual([]);
    });

    it("are saved and removed only by somebody who has read the newest one", async () => {
      const { contentEdits } = repositories;
      const later = { ...edit, isHidden: true, updatedAt: at(2) };
      expect(await contentEdits.save(edit, at(0))).toBe(false);
      const first = await Promise.all([1, 2, 3].map(() => contentEdits.save(edit, null)));
      expect(first.filter(Boolean)).toHaveLength(1);
      expect(await contentEdits.save(later, null)).toBe(false);
      expect(await contentEdits.save(later, at(1))).toBe(true);
      expect(await contentEdits.save(edit, at(1))).toBe(false);
      expect(await contentEdits.list([everyonesContent])).toEqual([later]);
      expect(await contentEdits.remove(edit, at(1))).toBe(false);
      expect(await contentEdits.remove(edit, at(2))).toBe(true);
      expect(await contentEdits.remove(edit, at(2))).toBe(false);
      expect(await contentEdits.list([everyonesContent])).toEqual([]);
    });

    it("outlive the admin who made them, and leave with the demo visit", async () => {
      const { contentEdits, demoVisits, users } = repositories;
      const visit = randomUUID();
      await demoVisits.create({ id: visit, visitorHash: "x", createdAt: at(0), lastSeenAt: at(0) });
      const demoAdmin = aUser({ role: "admin" });
      await users.create(demoScope(visit), demoAdmin);
      await contentEdits.save(edit, null);
      await contentEdits.save({ ...edit, workspaceId: visit, editedBy: demoAdmin.id }, null);
      await users.remove(realScope, edit.editedBy!);
      await database().transaction((inside) => inside.demoVisits.removeOld({ startedBefore: at(5), quietSince: at(5) }));
      expect(await contentEdits.list([everyonesContent, visit])).toEqual([{ ...edit, editedBy: null }]);
    });
  });
}
