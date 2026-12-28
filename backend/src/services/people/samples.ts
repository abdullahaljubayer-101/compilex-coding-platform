import { createHash } from "node:crypto";
import { noLinks, sampleEnding } from "@compilex/shared";
import { samplePeople } from "../../../content/sample-people.ts";
import type { NewUser } from "../../ports/user-repository.ts";

const day = 24 * 60 * 60_000;

export function describeSamplePeople(now: Date): NewUser[] {
  return samplePeople.map(({ name, role = "learner", bio, joinedDaysAgo }) => {
    const username = sampleUsername(name);
    const joined = new Date(now.getTime() - joinedDaysAgo * day);
    return {
      id: sampleId(`person ${username}`),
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

export const sampleUsername = (name: string) => `${name.toLowerCase().replaceAll(/[^a-z]+/g, "-")}${sampleEnding}`;

/** A number from 0 to 1 that is always the same for the same words. */
export const chance = (...words: string[]) => createHash("sha256").update(words.join(" ")).digest().readUInt32BE() / 2 ** 32;

/** The same name always gives the same id, so saving again finds the row and other rows can point to it. */
export function sampleId(name: string): string {
  const hex = createHash("sha256").update(`compilex sample ${name}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
