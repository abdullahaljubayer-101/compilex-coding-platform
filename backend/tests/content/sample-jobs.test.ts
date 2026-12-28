import { applySchema, companyInputSchema, jobInputSchema } from "@compilex/shared";
import { describe, expect, it } from "vitest";
import {
  demoApplications,
  practiceApplications,
  practiceCompany,
  sampleCompanies,
  sampleNotes,
  waitingCompanies,
} from "../../content/sample-jobs.ts";
import { describeSamplePeople } from "../../src/services/people/samples.ts";
import { describePractice, describeSampleJobs, describeWaiting } from "../../src/services/jobs/sample-jobs.ts";
import { expectCleanText } from "./examples.ts";

const now = new Date("2027-01-10T06:00:00.000Z");
const people = describeSamplePeople(now);
const day = 24 * 60 * 60_000;
const everyCompany = [...sampleCompanies, ...waitingCompanies, practiceCompany];

describe("the sample companies and jobs", () => {
  it.each(everyCompany)("$name keeps the rules that an employer has to keep", ({ name, about, jobs }) => {
    expect(companyInputSchema.safeParse({ name, about, website: null }).error).toBeUndefined();
    expectCleanText(about);
    for (const { title, location, isRemote = false, type = "full_time", level, salary = null, skills, description } of jobs) {
      const input = { title, location, isRemote, type, level, salary, skills, description, closesOn: null, isDraft: false };
      expect(jobInputSchema.safeParse(input).error).toBeUndefined();
      description.split("\n").filter(Boolean).forEach(expectCleanText);
      expect(location.startsWith("Remote")).toBe(isRemote);
    }
  });

  it("belong to sample employers, and no title is there twice in a company", () => {
    const owners = [...sampleCompanies, ...waitingCompanies].map(({ owner }) => people.find(({ username }) => username === owner));
    for (const owner of owners) expect(owner?.role).toBe("employer");
    for (const { jobs } of everyCompany) expect(new Set(jobs.map(({ title }) => title)).size).toBe(jobs.length);
    expect(new Set(everyCompany.map(({ name }) => name)).size).toBe(everyCompany.length);
  });

  it("have notes that somebody could send, and the demo learner applies for jobs that exist and stay open", () => {
    for (const note of [...sampleNotes.map((note) => note.replace("{skill}", "SQL").replace("{title}", "Tester")), ...demoApplications.map(({ note }) => note)]) {
      expect(applySchema.safeParse({ cvId: "sample", note }).success).toBe(true);
      if (note) expectCleanText(note);
    }
    for (const { company, job, daysAgo } of demoApplications) {
      const found = sampleCompanies.find(({ name }) => name === company)!.jobs.find(({ title }) => title === job)!;
      // Nobody can apply before a job is there.
      expect(found.postedDaysAgo).toBeLessThan(100);
      expect(daysAgo).toBeGreaterThan(0);
    }
  });
});

describe("the world made from them", () => {
  const world = describeSampleJobs(people, now);

  it("has 8 companies, 24 open jobs and 60 applications, spread over the last weeks", () => {
    expect([world.companies.length, world.jobs.length, world.applications.length]).toEqual([8, 24, 60]);
    for (const { status, publishedAt, closesAt } of world.jobs) {
      expect(status).toBe("published");
      expect(publishedAt!.getTime()).toBeLessThan(now.getTime());
      expect(now.getTime() - publishedAt!.getTime()).toBeLessThan(90 * day);
      if (closesAt) expect(closesAt.getTime()).toBeGreaterThan(now.getTime());
    }
    expect(world.jobs.some(({ publishedAt }) => now.getTime() - publishedAt!.getTime() < day)).toBe(true);
    expect(new Set(world.jobs.map(({ type }) => type)).size).toBe(4);
    expect(new Set(world.jobs.map(({ level }) => level)).size).toBe(3);
    expect(new Set(world.applications.map(({ status }) => status)).size).toBe(6);
  });

  it("is the same again for the same moment, and one day later everything has moved by a day", () => {
    expect(describeSampleJobs(people, now)).toEqual(world);
    const tomorrow = new Date(now.getTime() + day);
    const next = describeSampleJobs(describeSamplePeople(tomorrow), tomorrow);
    expect(next.jobs.map(({ id }) => id)).toEqual(world.jobs.map(({ id }) => id));
    for (const [index, job] of next.jobs.entries()) {
      const before = world.jobs[index]!;
      expect(job.publishedAt!.getTime() - before.publishedAt!.getTime()).toBe(day);
      if (job.closesAt) expect(job.closesAt.getTime() - before.closesAt!.getTime()).toBe(day);
    }
  });

  it.each([
    ["the sample world", world],
    ["the practice copy", describePractice("somebody", { id: "somebody" }, people, now)],
    ["what waits for an admin", describeWaiting("somebody", people, now)],
  ])("%s fits together", (_, { companies, jobs, applications, events }) => {
    const ids = [...companies, ...jobs, ...applications, ...events].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const job of jobs) expect(companies.map(({ id }) => id)).toContain(job.companyId);
    for (const { id, jobId, applicantId, status, note, createdAt, updatedAt } of applications) {
      const job = jobs.find((known) => known.id === jobId)!;
      const person = people.find((known) => known.id === applicantId)!;
      expect(person.role).toBe("learner");
      expect(createdAt.getTime()).toBeGreaterThan(Math.max(job.publishedAt!.getTime(), person.createdAt.getTime()) - 1);
      expect(note).not.toMatch(/[{}]/);
      const own = events.filter(({ applicationId }) => applicationId === id);
      expect(own[0]).toMatchObject({ status: "received", createdAt });
      expect(own.at(-1)).toMatchObject({ status, createdAt: updatedAt });
      const times = own.map((event) => event.createdAt.getTime());
      expect(times).toEqual(times.toSorted((a, b) => a - b));
      expect(times.at(-1)).toBeLessThan(now.getTime() + 1);
    }
  });

  it("the practice copy has three jobs and eight applications, with something in every state", () => {
    const { companies, jobs, applications } = describePractice("somebody", { id: "somebody" }, people, now);
    expect([companies.length, jobs.length, applications.length]).toEqual([1, 3, practiceApplications.length]);
    expect(practiceApplications).toHaveLength(8);
    for (const { id } of jobs) expect(applications.some(({ jobId }) => jobId === id)).toBe(true);
    const waiting = describeWaiting("somebody", people, now);
    expect([waiting.companies.length, waiting.jobs.length]).toEqual([2, 3]);
    // Without sample people, for example in a new database, nothing points to somebody who is not there.
    expect(describePractice("somebody", { id: "somebody" }, [], now).applications).toEqual([]);
    expect(describeWaiting("somebody", [], now).companies).toEqual([]);
  });
});
