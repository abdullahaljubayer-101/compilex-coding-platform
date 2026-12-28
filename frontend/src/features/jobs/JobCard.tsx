import type { JobSummary } from "@compilex/shared";
import { Link } from "react-router";
import { Initials, SampleBadge } from "@/components/PersonBadges";
import { formatAgo, formatDate } from "@/lib/dates";
import { ApplicationBadge, JobFacts, Skills } from "./labels";

export function JobCard({ job }: { job: JobSummary }) {
  const { id, title, company, skills, publishedAt, closesOn, isSample, isPrivate, application } = job;
  return (
    <li className="relative flex gap-4 rounded-xl border border-compilex-gray-dark bg-compilex-dark-lighter p-5 transition-colors focus-within:border-compilex-red-light hover:border-compilex-red-light">
      <Initials name={company} className="max-sm:hidden" />
      <div className="min-w-0 flex-1 space-y-3">
        <div className="space-y-1">
          <h2 className="text-lg leading-7 font-semibold wrap-anywhere">
            {/* The link covers the whole card. */}
            <Link
              to={`/jobs/${id}`}
              className="rounded-sm text-white after:absolute after:inset-0 after:rounded-xl focus-visible:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {title}
            </Link>
          </h2>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-300">
            <span className="wrap-anywhere">{company}</span>
            {isSample && <SampleBadge />}
            {application && <ApplicationBadge status={application.status} />}
          </p>
        </div>
        <JobFacts {...job} />
        <Skills skills={skills} />
        <p className="text-sm text-muted-foreground">
          Posted {formatAgo(publishedAt)}
          {closesOn && `, open until ${formatDate(closesOn)}`}
          {isPrivate && ". Only you can see it"}
        </p>
      </div>
    </li>
  );
}
