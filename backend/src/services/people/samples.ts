import { createHash } from "node:crypto";
import { noLinks, sampleEnding } from "@compilex/shared";
import { peopleToManage, samplePeople, type SamplePerson } from "../../../content/sample-people.ts";
import type { NewUser } from "../../ports/user-repository.ts";
import { monthOf, startOf, weekOf } from "../days.ts";

const day = 24 * 60 * 60_000;

export const describeSamplePeople = (now: Date): NewUser[] => describe(samplePeople, "", now);

/** One of them is suspended already, so an admin sees how that looks and can take it back. */
export const describePeopleToManage = (workspaceId: string, now: Date): NewUser[] =>
  describe(peopleToManage, `${workspaceId} `, now).map((user, index) => (index === 3 ? { ...user, status: "suspended" } : user));

/** The first one of a copy. When this person is there, the others are there too. */
export const firstToManage = (workspaceId: string) => sampleId(`${workspaceId} person ${sampleUsername(peopleToManage[0]!.name)}`);

function describe(people: Pick<SamplePerson, "name" | "role" | "bio" | "joinedDaysAgo">[], idStart: string, now: Date): NewUser[] {
  return people.map(({ name, role = "learner", bio, joinedDaysAgo }) => {
    const username = sampleUsername(name);
    const joined = new Date(now.getTime() - joinedDaysAgo * day);
    return {
      id: sampleId(`${idStart}person ${username}`),
      authSubject: null,
      email: `${username}@example.com`,
      role,
      status: "active",
      isSample: true,
      username,
      displayName: name,
      bio,
      links: noLinks,
      isPublic: true,
      welcomedAt: joined,
      createdAt: joined,
    };
  });
}

/** Nobody's history goes back further, so the sample world is busy now and not only long ago. */
export const historyDays = 90;

/** Since the beginning of this week or of this month, whatever is later. */
export const busyTimeStart = (now: Date) => Math.max(startOf(weekOf(now)).getTime(), startOf(monthOf(now)).getTime());

/** Some moment since then, but not before the person joined. */
export function recentMoment({ username, createdAt }: NewUser, what: string, now: Date): Date {
  const start = Math.max(busyTimeStart(now), createdAt.getTime());
  return new Date(start + chance(username, what, "recent") * (now.getTime() - start));
}

export const sampleUsername = (name: string) => `${name.toLowerCase().replaceAll(/[^a-z]+/g, "-")}${sampleEnding}`;

/** A number from 0 to 1 that is always the same for the same words. */
export const chance = (...words: string[]) => createHash("sha256").update(words.join(" ")).digest().readUInt32BE() / 2 ** 32;

/** The same name always gives the same id, so saving again finds the row and other rows can point to it. */
export function sampleId(name: string): string {
  const hex = createHash("sha256").update(`compilex sample ${name}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** The people with very few points, by their usernames. */
export const beginners = new Map(
  samplePeople.flatMap(({ name, onlyDone }) => (onlyDone ? [[sampleUsername(name), onlyDone] as const] : [])),
);
