import type { ManagedJob } from "@compilex/shared";
import { Panel } from "@/components/ui/panel";
import { formatDate } from "@/lib/dates";
import { JobFacts, PlainText, Skills } from "./labels";

/** The whole job for its employer and for an admin. */
export const JobText = ({ job }: { job: ManagedJob }) => (
  <Panel aria-labelledby="job-text" className="space-y-6">
    <div className="space-y-3">
      <h2 id="job-text" className="text-xl font-semibold">
        The job
      </h2>
      <JobFacts {...job} />
    </div>
    <PlainText text={job.description} />
    <Skills skills={job.skills} />
    <p className="text-sm text-muted-foreground">
      {job.closesOn ? `The last day to apply is ${formatDate(job.closesOn)}.` : "It has no last day to apply."}
    </p>
  </Panel>
);
