import type { JobReview } from "@compilex/shared";
import { ArrowLeft } from "lucide-react";
import { useParams } from "react-router";
import { ApiError } from "@/api/client";
import { useJobReview } from "@/api/jobs";
import { RolePage } from "@/app/RolePage";
import { LoadFailed } from "@/components/LoadFailed";
import { Notice } from "@/components/Notice";
import { Loading } from "@/components/Page";
import { SampleBadge } from "@/components/PersonBadges";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { usePage } from "@/lib/use-page";
import { JobText } from "@/features/jobs/JobText";
import { CompanyBadge, JobBadge, PlainText } from "@/features/jobs/labels";
import { NothingHere } from "@/features/jobs/NothingHere";
import { ReceivedApplications } from "@/features/jobs/ReceivedApplications";
import { DecisionForm } from "./DecisionForm";

const JobReviewPage = () => (
  <RolePage title="Look at a job" role="admin">
    {() => <Review />}
  </RolePage>
);

export default JobReviewPage;

function Review() {
  const { id = "" } = useParams();
  const { page } = usePage();
  const { data, error, refetch } = useJobReview(id, page);
  if (error instanceof ApiError && error.code === "not_found") {
    return <NothingHere title="This job is not there" text="The employer may have taken it back." to="/admin/approvals?kind=jobs" label="Go to the approvals" />;
  }
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="the job" />;
  return <Details job={data} />;
}

function Details({ job }: { job: JobReview }) {
  const { id, title, status, company, owner, isSample, reviewNote, canDecide, updatedAt, applicationCount, hiddenBecause } = job;
  const isCompanyApproved = company.status === "approved";
  return (
    <div className="space-y-10">
      <header className="space-y-5">
        <TextLink to="/admin/approvals?kind=jobs" className="inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> Approvals
        </TextLink>
        <div className="space-y-3">
          <h2 className="text-2xl font-semibold text-balance wrap-anywhere">{title}</h2>
          <p className="flex flex-wrap items-center gap-3 text-gray-300">
            <span className="wrap-anywhere">{company.name}</span>
            {isSample && <SampleBadge />}
            <JobBadge status={status} />
          </p>
        </div>
        {reviewNote && (
          <Notice>
            <p className="font-medium">The note to the employer:</p>
            <PlainText text={reviewNote} />
          </Notice>
        )}
        {canDecide ? (
          <DecisionForm
            kind="jobs"
            item={{ id, name: title, updatedAt, isApproved: status === "published", isRejected: status === "rejected" }}
            notYet={!isCompanyApproved && "Please look at the company first. A job needs an approved company."}
          />
        ) : (
          <p className="text-sm text-muted-foreground">
            {status === "closed" ? "This job is closed, so there is nothing to decide." : "It belongs to the sample world, which is the same for everyone."}
          </p>
        )}
      </header>
      <JobText job={job} />
      <Panel aria-labelledby="company" className="space-y-4">
        <h2 id="company" className="flex flex-wrap items-center gap-3 text-xl font-semibold wrap-anywhere">
          {company.name} <CompanyBadge status={company.status} />
        </h2>
        <PlainText text={company.about} />
        <p className="text-sm wrap-anywhere text-muted-foreground">
          Presented by {owner}
          {company.website && `, ${company.website}`}
        </p>
        {!isCompanyApproved && <TextLink to="/admin/approvals">Decide about the company</TextLink>}
      </Panel>
      <div className="space-y-4">
        {applicationCount > 0 && (
          <p className="text-sm text-muted-foreground">
            Open a CV only when you have to check something. Each time is written down.
            {hiddenBecause && ` The employer cannot see these applications until the ${hiddenBecause} is approved again.`}
          </p>
        )}
        <ReceivedApplications job={job} cvPath={(id) => `/admin/applications/${id}/cv-link`} />
      </div>
    </div>
  );
}
