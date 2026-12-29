import { randomUUID } from "node:crypto";
import type { ApplicationStatus } from "@compilex/shared";
import type { ApplicationEvent, NewApplication } from "../../src/ports/application-repository.ts";
import type { NewCompany } from "../../src/ports/company-repository.ts";
import type { CvFile } from "../../src/ports/cv-file-repository.ts";
import type { NewJob } from "../../src/ports/job-repository.ts";

const start = new Date("2027-01-02T00:00:00.000Z");

export const aCompany = (ownerId: string, changes: Partial<NewCompany> = {}): NewCompany => ({
  id: randomUUID(),
  ownerId,
  name: "Umbrella Maps",
  website: "https://umbrella.example.com",
  about: "We draw maps for people who walk in the rain.",
  status: "approved",
  reviewNote: null,
  turnedDownAt: null,
  isSample: false,
  createdAt: start,
  updatedAt: start,
  ...changes,
});

export const aJob = (companyId: string, changes: Partial<NewJob> = {}): NewJob => ({
  id: randomUUID(),
  companyId,
  title: "Map Developer",
  location: "Dhaka",
  isRemote: false,
  type: "full_time",
  level: "entry",
  salary: null,
  skills: ["TypeScript", "SQL"],
  description: "Draw maps.\n\n- with rivers\n- with bridges",
  status: "published",
  reviewNote: null,
  turnedDownAt: null,
  isSample: false,
  createdAt: start,
  updatedAt: start,
  publishedAt: start,
  closesAt: null,
  ...changes,
});

export const anApplication = (applicantId: string, jobId: string, changes: Partial<NewApplication> = {}): NewApplication => ({
  id: randomUUID(),
  jobId,
  applicantId,
  jobTitle: "Map Developer",
  companyName: "Umbrella Maps",
  isSampleJob: false,
  isAutomatic: false,
  usesSampleCv: true,
  cvFileId: null,
  note: "I like rain.",
  status: "received",
  createdAt: start,
  updatedAt: start,
  ...changes,
});

export const anEvent = (applicationId: string, status: ApplicationStatus = "received", createdAt = start): ApplicationEvent => ({
  id: randomUUID(),
  applicationId,
  status,
  createdAt,
});

export const aFile = (ownerId: string, changes: Partial<CvFile> = {}): CvFile => ({
  id: randomUUID(),
  ownerId,
  storageKey: `cv/${randomUUID()}`,
  name: "my-cv.pdf",
  size: 1234,
  sha256: "0".repeat(64),
  createdAt: start,
  ...changes,
});

/** The smallest text that has the frame of a PDF. It can be filled up to a size. */
export function aPdf(text = "a CV", size = 0): Buffer {
  const head = `%PDF-1.7\n%${text}\n`;
  const tailFor = (place: number) => `\nxref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 1 >>\nstartxref\n${place}\n%%EOF\n`;
  const filling = "x".repeat(Math.max(0, size - head.length - tailFor(size).length - 1));
  const body = `${head}%${filling}`;
  const file = body + tailFor(body.length + 1);
  return Buffer.from(size ? file.padEnd(size, "\n") : file, "latin1");
}
