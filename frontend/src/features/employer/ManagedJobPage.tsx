import { answerStatuses, applicationStatusNames, type ApplicationStatus, type JobStatus, type ManagedJob, type ReceivedApplication, type TurnedDown } from "@compilex/shared";
import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router";
import { ApiError, messageOf } from "@/api/client";
import { useAnswer, useCloseJob, useManagedJob } from "@/api/jobs";
import { RolePage } from "@/app/RolePage";
import { Confirm } from "@/components/Confirm";
import { LoadFailed } from "@/components/LoadFailed";
import { Notice } from "@/components/Notice";
import { Loading } from "@/components/Page";
import { SampleBadge } from "@/components/PersonBadges";
import { Tabs } from "@/components/Tabs";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { usePage } from "@/lib/use-page";
import { JobText } from "@/features/jobs/JobText";
import { JobBadge, PlainText } from "@/features/jobs/labels";
import { NothingHere } from "@/features/jobs/NothingHere";
import { ReceivedApplications } from "@/features/jobs/ReceivedApplications";

const ManagedJobPage = () => (
  <RolePage title="Your job" role="employer">
    {() => <Job />}
  </RolePage>
);

export default ManagedJobPage;

function Job() {
  const { id = "" } = useParams();
  const { page } = usePage();
  const { data, error, refetch } = useManagedJob(id, page);
  if (error instanceof ApiError && error.code === "not_found") {
    return <NothingHere title="This job is not there" text="The address may have a mistake in it." to="/employer" label="Go to your jobs" />;
  }
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="the job" />;
  return <Details job={data} />;
}

const explain = (status: JobStatus, isCompanyApproved: boolean): string | null => {
  if (status === "draft") return "Only you can see this draft. Change it and send it when it is ready.";
  if (status === "pending") return "An admin reads it first. After that, everyone can find it.";
  if (status === "published" && !isCompanyApproved) return "Nobody can find it at the moment, because your company waits for approval again.";
  if (status === "closed") return "Nobody can find it any more. To open it again, change it and send it.";
  return null;
};

function Details({ job }: { job: ManagedJob }) {
  const { id, title, status, reviewNote, company, isSample, hiddenBecause } = job;
  const close = useCloseJob(id);
  const explanation = explain(status, company.status === "approved");
  return (
    <div className="space-y-10">
      <header className="space-y-5">
        <TextLink to="/employer" className="inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> Your jobs
        </TextLink>
        <div className="space-y-3">
          <h2 className="text-2xl font-semibold text-balance wrap-anywhere">{title}</h2>
          <p className="flex flex-wrap items-center gap-3 text-gray-300">
            <span className="wrap-anywhere">{company.name}</span>
            {isSample && <SampleBadge />}
            <JobBadge status={status} />
          </p>
          {explanation && <p className="text-sm text-muted-foreground">{explanation}</p>}
        </div>
        {reviewNote && (
          <Notice kind={status === "rejected" ? "error" : "info"}>
            <p className="font-medium">The admin wrote:</p>
            <PlainText text={reviewNote} />
          </Notice>
        )}
        <div className="flex flex-wrap items-start gap-3">
          <Button asChild size="sm">
            <Link to={`/employer/jobs/${id}/edit`}>Change the job</Link>
          </Button>
          {status === "published" && company.status === "approved" && (
            <Button asChild size="sm" variant="outline">
              <Link to={`/jobs/${id}`}>See it on the board</Link>
            </Button>
          )}
          {status !== "closed" && (
            <Confirm
              label="Close the job"
              question={`Nobody can find it or apply for it any more.${hiddenBecause ? "" : " The applications stay here, and you can still answer them."}`}
              yes="Yes, close it"
              no="Leave it open"
              act={() => close.mutateAsync(undefined)}
            />
          )}
        </div>
      </header>
      {hiddenBecause ? (
        <HiddenApplications because={hiddenBecause} />
      ) : (
        <ReceivedApplications job={job} cvPath={(id) => `/applications/${id}/cv-link`}>
          {(application) => application.status !== "withdrawn" && <Answer application={application} />}
        </ReceivedApplications>
      )}
      <JobText job={job} />
    </div>
  );
}

const HiddenApplications = ({ because }: { because: NonNullable<TurnedDown> }) => (
  <section aria-labelledby="applications" className="space-y-4">
    <h2 id="applications" className="text-2xl font-semibold">
      Applications
    </h2>
    <Panel className="space-y-2">
      <p className="font-medium">You cannot see the applications at the moment.</p>
      <p className="text-sm text-muted-foreground">
        An admin has turned down {because === "company" ? "your company" : "this job"}. Until an admin approves it, the names, the notes and the CVs are
        hidden, and you cannot answer anybody. Change what the admin wrote and send it again. After a yes, everything is back.
      </p>
    </Panel>
  </section>
);

const answers = answerStatuses.map((id) => ({ id, label: applicationStatusNames[id] }));

function Answer({ application: { id, applicant, status } }: { application: ReceivedApplication }) {
  const { mutate, isPending, error } = useAnswer(id);
  return (
    <div className="space-y-2" aria-busy={isPending}>
      <Tabs<ApplicationStatus>
        label={`Answer to ${applicant.name}`}
        tabs={answers}
        current={status}
        onChoose={(next) => {
          const answer = answerStatuses.find((candidate) => candidate === next);
          if (answer && !isPending) mutate(answer);
        }}
      />
      {error && (
        <p role="alert" className="text-sm text-compilex-red-light">
          {messageOf(error)}
        </p>
      )}
    </div>
  );
}
