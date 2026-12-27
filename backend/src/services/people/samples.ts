import { createHash } from "node:crypto";
import { noLinks, sampleEnding } from "@compilex/shared";
import { samplePeople } from "../../../content/sample-people.ts";
import type { Clock } from "../../ports/clock.ts";
import type { Repositories } from "../../ports/database.ts";
import type { NewUser } from "../../ports/user-repository.ts";

export interface SamplePeople {
  /** Creates them or brings them up to date. Their dates move along, so the sample world never looks old. */
  save(): Promise<void>;
}

const day = 24 * 60 * 60_000;

export function createSamplePeople({ users }: Repositories, clock: Clock): SamplePeople {
  return { save: () => users.saveSamples(describeSamplePeople(clock())) };
}

export function describeSamplePeople(now: Date): NewUser[] {
  return samplePeople.map(({ name, role = "learner", bio, joinedDaysAgo }) => {
    const username = `${name.toLowerCase().replaceAll(/[^a-z]+/g, "-")}${sampleEnding}`;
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

/** The same name always gives the same id, so saving again finds the row and other rows can point to it. */
export function sampleId(name: string): string {
  const hex = createHash("sha256").update(`compilex sample ${name}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
