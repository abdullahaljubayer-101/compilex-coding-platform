import type { ManagedJob, ReceivedApplication } from "@compilex/shared";
import { useEffect, useRef, type ReactNode } from "react";
import { Pages } from "@/components/Pages";
import { Initials, SampleBadge } from "@/components/PersonBadges";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { formatAgo } from "@/lib/dates";
import { scrollSmoothly } from "@/lib/scroll";
import { usePage } from "@/lib/use-page";
import { count } from "@/lib/utils";
import { CvButton } from "./CvButton";
import { ApplicationBadge, PlainText } from "./labels";

interface ReceivedApplicationsProps {
  job: Pick<ManagedJob, "applications" | "applicationCount" | "pageSize">;
  /** Where the API gives out the link for the CV of an application. */
  cvPath: (id: string) => string;
  /** What stands below an application, for example the buttons to answer. */
  children?: (application: ReceivedApplication) => ReactNode;
}

/** One page of the applications for a job. The page stands in the address. */
export function ReceivedApplications({ job: { applications, applicationCount, pageSize }, cvPath, children }: ReceivedApplicationsProps) {
  const { page, addressOf } = usePage();
  const section = useRef<HTMLElement>(null);
  const shownPage = useRef(page);
  useEffect(() => {
    // The links are below a long list, and the next page begins above it.
    if (shownPage.current !== page) scrollSmoothly(section.current);
    shownPage.current = page;
  }, [page]);
  return (
    <section ref={section} aria-labelledby="applications" className="scroll-mt-24 space-y-4">
      <h2 id="applications" className="text-2xl font-semibold">
        Applications
      </h2>
      {applications.length === 0 ? (
        <Panel className="text-center text-muted-foreground">{applicationCount === 0 ? "Nobody has applied yet." : "There is nothing on this page."}</Panel>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {count(applicationCount, "application")}
            {applicationCount > 1 && ", the newest first"}
          </p>
          <ul className="space-y-4">
            {applications.map((application) => (
              <li key={application.id}>
                <Received application={application} cvPath={cvPath(application.id)}>
                  {children?.(application)}
                </Received>
              </li>
            ))}
          </ul>
        </>
      )}
      <Pages page={page} count={Math.ceil(applicationCount / pageSize)} addressOf={addressOf} />
    </section>
  );
}

function Received({ application, cvPath, children }: { application: ReceivedApplication; cvPath: string; children: ReactNode }) {
  const { applicant, status, note, cv, appliedAt } = application;
  const isWithdrawn = status === "withdrawn";
  return (
    <Panel aria-label={applicant.name} className="space-y-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-center gap-3">
          <Initials name={applicant.name} />
          <div className="min-w-0 space-y-1">
            <h3 className="flex flex-wrap items-center gap-2 font-semibold wrap-anywhere">
              {applicant.username ? (
                <TextLink to={`/people/${applicant.username}`} className="no-underline hover:underline">
                  {applicant.name}
                </TextLink>
              ) : (
                applicant.name
              )}
              {applicant.isSample && <SampleBadge />}
            </h3>
            <p className="text-sm text-muted-foreground">Applied {formatAgo(appliedAt)}</p>
          </div>
        </div>
        <ApplicationBadge status={status} />
      </div>
      {note && <PlainText text={note} />}
      {!note && !isWithdrawn && <p className="text-sm text-muted-foreground">Without a note.</p>}
      {isWithdrawn && <p className="text-sm text-muted-foreground">{applicant.name} has taken this application back, together with the note and the CV.</p>}
      {!isWithdrawn && cv === "gone" && <p className="text-sm text-muted-foreground">{applicant.name} has deleted this CV.</p>}
      {(cv !== "gone" || children) && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          {cv !== "gone" && <CvButton path={cvPath} about={applicant.name} />}
          {children}
        </div>
      )}
    </Panel>
  );
}
