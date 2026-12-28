import { applicationStatusNames, type Application } from "@compilex/shared";
import { useApplications, useWithdraw } from "@/api/jobs";
import { RolePage } from "@/app/RolePage";
import { Confirm } from "@/components/Confirm";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { SampleBadge } from "@/components/PersonBadges";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { formatMoment, formatUntil } from "@/lib/dates";
import { count } from "@/lib/utils";
import { CvButton } from "./CvButton";
import { CvShelf } from "./CvShelf";
import { ApplicationBadge, PlainText } from "./labels";

const ApplicationsPage = () => (
  <RolePage title="Your applications" role="learner" about="Where each of them stands, and the CVs that you can apply with.">
    {() => (
      <div className="space-y-12">
        <Applications />
        <CvShelf />
      </div>
    )}
  </RolePage>
);

export default ApplicationsPage;

function Applications() {
  const { data, error, refetch } = useApplications();
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="your applications" />;
  const { applications } = data;
  if (applications.length === 0) {
    return (
      <Panel className="space-y-3 text-center">
        <p>You have not applied for a job yet.</p>
        <p className="text-sm text-muted-foreground">Try it with a sample job. The ready CV is enough, and the answers come by themselves.</p>
        <TextLink to="/jobs">Find a job</TextLink>
      </Panel>
    );
  }
  return (
    <section aria-label="Applications" className="space-y-4">
      <p className="text-sm text-muted-foreground">{count(applications.length, "application")}</p>
      <ul className="space-y-4">
        {applications.map((application) => (
          <ApplicationCard key={application.id} application={application} />
        ))}
      </ul>
    </section>
  );
}

function ApplicationCard({ application }: { application: Application }) {
  const { id, jobId, jobTitle, company, isSample, isAutomatic, status, nextAt, canWithdraw, note, cv, cvName } = application;
  const withdraw = useWithdraw();
  return (
    <li>
      <Panel className="space-y-5 sm:p-6" aria-label={jobTitle}>
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 space-y-1">
            <h2 className="text-lg font-semibold wrap-anywhere">
              {jobId ? (
                <TextLink to={`/jobs/${jobId}`} className="no-underline hover:underline">
                  {jobTitle}
                </TextLink>
              ) : (
                jobTitle
              )}
            </h2>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-300">
              <span className="wrap-anywhere">{company}</span>
              {isSample && <SampleBadge />}
              {!jobId && <span className="text-muted-foreground">This job is closed</span>}
            </p>
          </div>
          <ApplicationBadge status={status} />
        </div>
        <History application={application} />
        {nextAt && <p className="text-sm text-muted-foreground">The next answer comes by itself {formatUntil(nextAt)}.</p>}
        {isAutomatic && !nextAt && status !== "withdrawn" && (
          <p className="text-sm text-muted-foreground">This company is made up, so nothing else follows.</p>
        )}
        {note && (
          <details className="text-sm">
            <summary className="w-fit cursor-pointer rounded-sm font-medium focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden">
              What you have written
            </summary>
            <div className="mt-3 border-l-2 border-compilex-gray-light pl-4">
              <PlainText text={note} />
            </div>
          </details>
        )}
        <div className="flex flex-wrap items-start gap-3">
          {cv !== "gone" && status !== "withdrawn" && (
            <CvButton path={`/applications/${id}/cv-link`} label={`Open ${cvName ?? "the CV"}`} about={jobTitle} />
          )}
          {cv === "gone" && <p className="py-2 text-sm text-muted-foreground">You have deleted the CV of this application.</p>}
          {canWithdraw && (
            <Confirm
              label="Take it back"
              about={jobTitle}
              question="The employer will not see your note and your CV any more. You cannot apply for this job again."
              yes="Yes, take it back"
              no="Leave it"
              act={() => withdraw.mutateAsync(id)}
            />
          )}
        </div>
      </Panel>
    </li>
  );
}

const History = ({ application: { history } }: { application: Application }) => (
  <ol aria-label="Steps so far" className="flex flex-col gap-3 text-sm sm:flex-row sm:flex-wrap sm:gap-x-8">
    {history.map(({ status, at }, index) => {
      const isLast = index === history.length - 1;
      return (
        <li key={at + status} className="flex items-start gap-2.5">
          <span aria-hidden className={isLast ? "mt-1.5 size-2.5 rounded-full bg-compilex-red-light" : "mt-1.5 size-2.5 rounded-full bg-compilex-gray-light"} />
          <span>
            <span className={isLast ? "block font-medium text-white" : "block text-gray-300"}>{applicationStatusNames[status]}</span>
            <time dateTime={at} className="text-muted-foreground">
              {formatMoment(at)}
            </time>
          </span>
        </li>
      );
    })}
  </ol>
);
