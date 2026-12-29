import { createHash, randomUUID } from "node:crypto";
import { maxCvBytes, sampleCvId, type CvList } from "@compilex/shared";
import { z } from "zod";
import { AppError, fieldError } from "../../app-error.ts";
import { cvLimits, limits } from "../../policies/limits.ts";
import { isDemoUser } from "../../policies/permissions.ts";
import { scopeOf } from "../../policies/scope.ts";
import type { RunInBackground } from "../../ports/background.ts";
import type { Clock } from "../../ports/clock.ts";
import type { CvFile } from "../../ports/cv-file-repository.ts";
import type { Database } from "../../ports/database.ts";
import type { FileStorage } from "../../ports/file-storage.ts";
import type { User } from "../../ports/user-repository.ts";
import { countLoggedChange, type Limiter } from "../limiter.ts";
import type { Secrets } from "../secrets.ts";
import { isId } from "./ids.ts";
import { turnedDown } from "./managed.ts";
import { cleanName, isPdf } from "./pdf.ts";
import { sampleCv, sampleCvName } from "./sample-cv.ts";

/**
 * A CV is open only to its owner, to the employer who got it with an application, and to an admin.
 * An employer whose company or job was turned down by an admin has lost it, until the next yes.
 * Whoever may see one gets a link that works for a minute and only for this person.
 */
export interface CvService {
  /** The ready sample comes last. */
  list(user: User): Promise<CvList>;
  add(user: User, ip: string, file: UploadedFile): Promise<{ id: string }>;
  /** Also for the employers who have it. */
  remove(user: User, id: string): Promise<void>;
  linkToOwn(user: User, id: string): Promise<CvLink>;
  /** For the applicant and the employer. */
  linkToSent(user: User, applicationId: string): Promise<CvLink>;
  /** Every one of these is written down. */
  linkForAdmin(user: User, applicationId: string): Promise<CvLink>;
  /** Checks once more who asks and whether this person may still see it. */
  open(user: User, token: string): Promise<{ name: string; content: Uint8Array }>;
  /** Removes files from the storage that belong to nobody any more. Gives their number. */
  cleanUp(): Promise<number>;
}

export interface UploadedFile {
  name: string;
  content: Uint8Array;
}

export interface CvLink {
  /** Below /api. */
  path: string;
}

interface Dependencies {
  database: Database;
  fileStorage: FileStorage;
  limiter: Limiter;
  secrets: Secrets;
  clock: Clock;
  runInBackground: RunInBackground;
}

type Found = CvFile | typeof sampleCvId;

/** What a link says: how its reader came to the CV, so the same rule is checked again. */
const linkSchema = z.object({ to: z.enum(["own", "sent", "admin"]), id: z.string(), reader: z.string(), until: z.number() });
type Way = z.infer<typeof linkSchema>["to"];

const pdf = "application/pdf";
const filesAtOnce = 100;

export function createCvService({ database, fileStorage, limiter, secrets, clock, runInBackground }: Dependencies): CvService {
  const { cvFiles, applications, jobs, users, audit } = database.repositories;

  /** The one place that decides who may see which CV. */
  const finders: Record<Way, (user: User, id: string) => Promise<Found | null>> = {
    async own(user, id) {
      if (id === sampleCvId) return sampleCvId;
      const file = isId(id) ? await cvFiles.find(id) : null;
      return file?.ownerId === user.id ? file : null;
    },

    async sent(user, id) {
      const application = await findSent(user, id);
      if (!application?.jobId) return null;
      if (application.applicantId !== user.id) {
        const job = await jobs.find(scopeOf(user), application.jobId);
        const applicant = await users.find(scopeOf(user), application.applicantId);
        const isTheirs = user.role === "employer" && job?.company.ownerId === user.id;
        if (!isTheirs || turnedDown(job) || applicant?.status !== "active") return null;
      }
      return fileOf(application);
    },

    async admin(user, id) {
      const application = user.role === "admin" ? await findSent(user, id) : null;
      return application && fileOf(application);
    },
  };

  /** Whoever takes an application back takes the CV back too. */
  async function findSent(user: User, id: string) {
    const application = isId(id) ? await applications.find(scopeOf(user), id) : null;
    return application?.status === "withdrawn" ? null : application;
  }

  const fileOf = async ({ usesSampleCv, cvFileId }: { usesSampleCv: boolean; cvFileId: string | null }): Promise<Found | null> => {
    if (usesSampleCv) return sampleCvId;
    return cvFileId ? cvFiles.find(cvFileId) : null;
  };

  async function link(to: Way, user: User, id: string): Promise<CvLink> {
    if (!(await finders[to](user, id))) throw new AppError("not_found", "This CV is not there, or you cannot open it any more.");
    const until = clock().getTime() + cvLimits.linkSeconds * 1000;
    const content: z.infer<typeof linkSchema> = { to, id, reader: user.id, until };
    return { path: `/cv/${secrets.encrypt(JSON.stringify(content))}` };
  }

  function readLink(token: string) {
    try {
      return linkSchema.parse(JSON.parse(secrets.decrypt(token)));
    } catch {
      return null;
    }
  }

  async function cleanUp(): Promise<number> {
    for (let count = 0; ; count += filesAtOnce) {
      const files = await cvFiles.listLetGo(filesAtOnce);
      if (files.length > 0) await fileStorage.remove(files.map(({ storageKey }) => storageKey));
      await cvFiles.forget(files.map(({ id }) => id));
      if (files.length < filesAtOnce) return count + files.length;
    }
  }

  return {
    async list(user) {
      const [files, sent] = await Promise.all([cvFiles.list(user.id), applications.ofApplicant(user.id)]);
      const uses = (isIt: (application: (typeof sent)[number]) => boolean) =>
        sent.filter((application) => application.status !== "withdrawn" && isIt(application)).length;
      return {
        cvs: [
          ...files.map(({ id, name, size, createdAt }) => ({
            ...{ id, name, size, isSample: false, uploadedAt: createdAt.toISOString() },
            uses: uses(({ cvFileId }) => cvFileId === id),
          })),
          {
            ...{ id: sampleCvId, name: sampleCvName, size: sampleCv.length, isSample: true, uploadedAt: null },
            uses: uses(({ usesSampleCv }) => usesSampleCv),
          },
        ],
        max: maxFilesOf(user),
      };
    },

    async add(user, ip, { name, content }) {
      await limiter.take(limits.uploadsPerUser, user.id);
      await limiter.take(limits.uploadsPerIp, ip);
      if (content.length === 0) throw fieldError("file", "Choose a PDF file.");
      if (content.length > maxCvBytes) throw new AppError("too_large", "This file is larger than 2 MB.");
      if (!isPdf(content)) throw fieldError("file", "This is not a PDF file, or it is damaged. Please save it as a PDF once more.");
      await limiter.take(limits.uploadsPerDay, "everyone");

      const file: CvFile = {
        ...{ id: randomUUID(), ownerId: user.id, storageKey: `cv/${randomUUID()}.pdf`, name: cleanName(name) },
        ...{ size: content.length, sha256: createHash("sha256").update(content).digest("hex"), createdAt: clock() },
      };
      await database.transaction(async (repositories) => {
        await repositories.users.lock(user.id);
        if ((await repositories.cvFiles.list(user.id)).length >= maxFilesOf(user)) {
          throw fieldError("file", `You can keep ${maxFilesOf(user)} files. Please delete one first.`);
        }
        if ((await repositories.cvFiles.totalSize()) + file.size > cvLimits.totalBytes) {
          throw new AppError("unavailable", "Our free file storage is full. Please use the sample CV for now.");
        }
        await repositories.cvFiles.create(scopeOf(user), file);
      });
      // The row comes first. A file without a row would stay in the storage for ever.
      await fileStorage.put(file.storageKey, content, pdf).catch(async (cause: unknown) => {
        await cvFiles.letGo(user.id, file.id);
        throw storageIsDown(cause);
      });
      return { id: file.id };
    },

    async remove(user, id) {
      if (id === sampleCvId) throw new AppError("not_allowed", "The sample CV is there for everyone.");
      if (!isId(id) || !(await cvFiles.letGo(user.id, id))) throw new AppError("not_found", "This CV does not exist.");
      runInBackground("remove a deleted CV", cleanUp);
    },

    linkToOwn: (user, id) => link("own", user, id),
    linkToSent: (user, applicationId) => link("sent", user, applicationId),

    async linkForAdmin(user, applicationId) {
      await countLoggedChange(limiter, user.id);
      const made = await link("admin", user, applicationId);
      await audit.add(scopeOf(user), {
        ...{ id: randomUUID(), actorId: user.id, action: "cv.opened", targetId: applicationId, detail: null, createdAt: clock() },
      });
      return made;
    },

    async open(user, token) {
      const content = readLink(token);
      const isValid = content !== null && content.reader === user.id && content.until > clock().getTime();
      const file = isValid ? await finders[content.to](user, content.id) : null;
      if (!file) throw new AppError("not_found", "This link does not work any more. Please open the CV again.");
      if (file === sampleCvId) return { name: sampleCvName, content: sampleCv };

      await limiter.take(limits.downloadsPerUser, user.id);
      await limiter.take(limits.downloadsPerDay, "everyone");
      const stored = await fileStorage.read(file.storageKey).catch((cause: unknown) => {
        throw storageIsDown(cause);
      });
      if (!stored) throw new AppError("not_found", "This file is not there any more.");
      return { name: file.name, content: stored.content };
    },

    cleanUp,
  };
}

const maxFilesOf = (user: User) => (isDemoUser(user) ? cvLimits.perDemoUser : cvLimits.perUser);

const storageIsDown = (cause: unknown) =>
  new AppError("unavailable", "Our file storage does not answer. Please try again in a few minutes.", { cause });
