import type { JobDetails } from "@compilex/shared";
import { ArrowLeft, Globe } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Link, useLocation, useParams } from "react-router";
import { ApiError, messageOf } from "@/api/client";
import { useJob } from "@/api/jobs";
import { useEnterDemo, useMe } from "@/api/me";
import { LoadFailed } from "@/components/LoadFailed";
import { Notice } from "@/components/Notice";
import { Loading, Page } from "@/components/Page";
import { SampleBadge } from "@/components/PersonBadges";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { formatDate, formatDay } from "@/lib/dates";
import { withNext } from "@/lib/next-path";
import { ApplyForm } from "./ApplyForm";
import { ApplicationBadge, JobFacts, PlainText, Skills } from "./labels";
import { NothingHere } from "./NothingHere";

export default function JobPage() {
  const { id = "" } = useParams();
  const { data, error, refetch } = useJob(id);
  const isMissing = error instanceof ApiError && error.code === "not_found";
  return (
    <Page title={data?.title ?? "Job"}>
      <div className="mx-auto max-w-6xl">
        {isMissing && <NothingHere title="This job is not there" text="It is closed, or the address has a mistake in it." to="/jobs" label="See all jobs" />}
        {error && !isMissing && <LoadFailed error={error} onRetry={() => void refetch()} />}
        {!data && !error && <Loading what="the job" />}
        {data && !error && <Job job={data} />}
      </div>
    </Page>
  );
}

function Job({ job }: { job: JobDetails }) {
  const { title, company, description, skills, publishedAt, closesOn, isSample, isPrivate, aboutCompany } = job;
  return (
    <>
      <TextLink to="/jobs" className="inline-flex items-center gap-2 text-sm">
        <ArrowLeft className="size-4" aria-hidden /> All jobs
      </TextLink>
      <header className="mt-6 mb-8 space-y-4">
        <h1 className="text-3xl font-bold text-balance wrap-anywhere md:text-4xl">{title}</h1>
        <p className="flex flex-wrap items-center gap-3 text-lg text-gray-200">
          <span className="wrap-anywhere">{company}</span>
          {isSample && <SampleBadge />}
        </p>
        <JobFacts {...job} />
        <p className="text-sm text-muted-foreground">
          Posted on {formatDay(publishedAt)}
          {closesOn && `, open until ${formatDate(closesOn)}`}
          {isPrivate && ". Only you can see this job"}
        </p>
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-8">
          <Panel aria-labelledby="job" className="space-y-6">
            <h2 id="job" className="text-xl font-semibold">
              The job
            </h2>
            <PlainText text={description} />
            <Skills skills={skills} />
          </Panel>
          <Panel aria-labelledby="company" className="space-y-4">
            <h2 id="company" className="text-xl font-semibold wrap-anywhere">
              About {aboutCompany.name}
            </h2>
            <PlainText text={aboutCompany.about} />
            {aboutCompany.website && (
              <p className="flex items-start gap-2 text-sm">
                <Globe className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                {/* Written by somebody else, so it opens apart from this site and gets nothing from it. */}
                <a
                  href={aboutCompany.website}
                  target="_blank"
                  rel="noopener noreferrer nofollow ugc"
                  className="rounded-sm font-medium break-all text-white underline decoration-compilex-red-light underline-offset-4 hover:text-compilex-red-light focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
                >
                  {aboutCompany.website}
                </a>
              </p>
            )}
          </Panel>
        </div>
        <Panel aria-labelledby="apply" className="space-y-5 sm:p-6">
          <h2 id="apply" className="text-xl font-semibold">
            {job.application ? "Your application" : "Apply"}
          </h2>
          <Apply job={job} />
        </Panel>
      </div>
    </>
  );
}

function Apply({ job: { id, application, isAutomatic, isYours } }: { job: JobDetails }) {
  const { me, user } = useMe();
  // Whoever has just sent the form goes on from here with the keyboard, because the form is gone.
  const [hadApplied] = useState(application !== null);
  if (!me) return <Loading what="your account" />;
  if (!user) return <NeedsAccount />;
  if (application) {
    return (
      <Sentence to="/applications" label="See your applications" takesFocus={!hadApplied}>
        You have applied for this job. It stands at: <ApplicationBadge status={application.status} />
      </Sentence>
    );
  }
  if (isYours) {
    return (
      <Sentence to={`/employer/jobs/${id}`} label="See the applications">
        This is your own job. Others see it the same way.
      </Sentence>
    );
  }
  if (user.role === "admin") {
    return (
      <Sentence to={`/admin/jobs/${id}`} label="Look after this job">
        Only learners can apply. As an admin, you can see the applications.
      </Sentence>
    );
  }
  if (user.role === "employer") return <Notice>Only learners can apply for a job.</Notice>;
  return <ApplyForm jobId={id} isAutomatic={isAutomatic} />;
}

const focus = (element: HTMLElement | null) => element?.focus();

function Sentence({ to, label, takesFocus, children }: { to: string; label: string; takesFocus?: boolean; children: ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-4 text-sm leading-6 text-gray-200">
      <p id={id}>{children}</p>
      <Button asChild variant="outline">
        <Link to={to} aria-describedby={id} ref={takesFocus ? focus : undefined}>
          {label}
        </Link>
      </Button>
    </div>
  );
}

function NeedsAccount() {
  const location = useLocation();
  const enterDemo = useEnterDemo();
  return (
    <div className="space-y-4 text-sm">
      <p className="leading-6 text-gray-200">
        The demo opens with one click. There you can apply with a ready CV and see how it goes on.
      </p>
      <Button
        className="w-full"
        disabled={enterDemo.isPending}
        onClick={() => enterDemo.mutate({ role: "learner", goTo: location.pathname })}
      >
        Try it in the demo
      </Button>
      {enterDemo.error && <Notice kind="error">{messageOf(enterDemo.error)}</Notice>}
      <p className="text-muted-foreground">
        Or <TextLink to={withNext("/sign-in", location)}>sign in</TextLink> or <TextLink to={withNext("/sign-up", location)}>create an account</TextLink>.
      </p>
    </div>
  );
}
