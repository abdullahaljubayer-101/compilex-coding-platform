import type { AuditEntry } from "../../ports/audit-repository.ts";
import type { CompanyCopy } from "../../ports/job-repository.ts";
import type { User } from "../../ports/user-repository.ts";
import { chance, sampleId } from "../people/samples.ts";

const minute = 60_000;
const day = 24 * 60 * minute;

type Person = Pick<User, "id" | "username" | "role" | "createdAt">;

/** What the two sample admins have done with the sample world, so nobody finds an empty log. It follows from the other samples. */
export function describeSampleAudit(people: Person[], { companies, jobs, applications }: CompanyCopy, now: Date): AuditEntry[] {
  const adminOf = (name: string) => people.find(({ username }) => username === name)!.id;
  const [sofia, arif] = [adminOf("sofia-lund-sample"), adminOf("arif-hasan-sample")];
  const entry = (actorId: string, action: AuditEntry["action"], targetId: string, createdAt: Date, detail: string | null = null): AuditEntry => ({
    ...{ id: sampleId(`audit ${action} ${targetId} ${detail ?? ""}`), actorId, action, targetId, detail, createdAt },
  });
  const minutesAfter = (time: Date, count: number) => new Date(Math.min(time.getTime() + count * minute, now.getTime()));
  const daysAgo = (count: number) => new Date(now.getTime() - count * day);

  return [
    ...people
      .filter(({ role, createdAt }) => role === "employer" && createdAt > daysAgo(100))
      .map(({ id, createdAt }) => entry(sofia, "user.role", id, minutesAfter(createdAt, 90), "learner to employer")),
    ...companies.map(({ id, createdAt }) => entry(sofia, "company.approved", id, minutesAfter(createdAt, 20 + 200 * chance(id, "approved")))),
    // A job is there for others from the moment when an admin has said yes.
    ...jobs.map(({ id, publishedAt, createdAt }) => entry(sofia, "job.approved", id, publishedAt ?? createdAt)),
    ...applications
      .filter(({ usesSampleCv, status }) => usesSampleCv && status === "offer")
      .slice(0, 3)
      .map(({ id, createdAt }) => entry(sofia, "cv.opened", id, minutesAfter(createdAt, 600))),
    entry(arif, "content.edited", "problem/two-sum", daysAgo(12.3), "Hints: Hints, from a small one to a big one"),
    entry(arif, "content.reset", "problem/two-sum", daysAgo(11.2)),
    entry(arif, "content.edited", "tutorial/git-workflow-for-teams", daysAgo(5.4), "The card: Summary"),
    entry(arif, "content.reset", "tutorial/git-workflow-for-teams", daysAgo(5.1)),
  ];
}
