import type { EmployerCompany, EmployerJob } from "@compilex/shared";
import { Plus } from "lucide-react";
import { Link } from "react-router";
import { useEmployer } from "@/api/jobs";
import { RolePage } from "@/app/RolePage";
import type { SignedInUser } from "@/app/SignedInPage";
import { LoadFailed } from "@/components/LoadFailed";
import { Notice } from "@/components/Notice";
import { Loading } from "@/components/Page";
import { Initials, SampleBadge } from "@/components/PersonBadges";
import { TextLink } from "@/components/TextLink";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { CompanyBadge, JobBadge, PlainText } from "@/features/jobs/labels";
import { employerThings } from "@/features/start/things";
import { ThingsToTry } from "@/features/start/ThingsToTry";
import { formatDate } from "@/lib/dates";
import { useInPlace } from "@/lib/use-in-place";
import { count } from "@/lib/utils";
import { CompanyForm } from "./CompanyForm";

const EmployerPage = () => (
  <RolePage title="Your jobs" role="employer" about="Your company, its jobs and the people who have applied.">
    {(user) => <Companies user={user} />}
  </RolePage>
);

export default EmployerPage;

function Companies({ user }: { user: SignedInUser }) {
  const { isDemo } = user;
  const { data, error, refetch } = useEmployer();
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="your jobs" />;
  const hasOwn = data.companies.some(({ isSample }) => !isSample);
  return (
    <div className="space-y-8">
      <ThingsToTry user={user} things={employerThings(data.companies, isDemo)} />
      {/* In the demo, the company that is there already comes first, so posting a job is one click away. */}
      {!hasOwn && !isDemo && <NewCompany />}
      {data.companies.map((company) => (
        <Company key={company.id} company={company} />
      ))}
      {!hasOwn && isDemo && <NewCompany />}
    </div>
  );
}

function NewCompany() {
  const { isOpen, close, button } = useInPlace();
  return (
    <Panel aria-labelledby="new-company" className="space-y-5">
      <div className="space-y-2">
        <h2 id="new-company" className="scroll-mt-24 text-xl font-semibold">
          Present your own company
        </h2>
        <p className="text-sm text-muted-foreground">An admin reads it before others see it. After that, you can post jobs for it.</p>
      </div>
      {isOpen ? <CompanyForm onDone={close} /> : <Button {...button}>Add your company</Button>}
    </Panel>
  );
}

function Company({ company }: { company: EmployerCompany }) {
  const { id, name, website, about, status, note, isSample, isPractice, jobs } = company;
  const { isOpen: isEditing, close, button } = useInPlace();
  return (
    <Panel aria-labelledby={`company-${id}`} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-4">
          <Initials name={name} />
          <div className="min-w-0 space-y-1.5">
            <h2 id={`company-${id}`} className="text-xl font-semibold wrap-anywhere">
              {name}
            </h2>
            <p className="flex flex-wrap gap-2">
              {isSample && <SampleBadge />}
              <CompanyBadge status={status} />
            </p>
          </div>
        </div>
        <Button asChild>
          <Link to={`/employer/jobs/new?company=${id}`}>
            <Plus aria-hidden /> Post a job
          </Link>
        </Button>
      </div>
      {isPractice && (
        <Notice>This company is made up, and only you can see it. Try everything here: nothing waits for an admin, and nobody gets a message.</Notice>
      )}
      {note && (
        <Notice kind={status === "rejected" ? "error" : "info"}>
          <p className="font-medium">The admin wrote:</p>
          <PlainText text={note} />
        </Notice>
      )}
      {isEditing ? (
        <CompanyForm company={company} onDone={close} />
      ) : (
        <div className="space-y-3 text-sm">
          <PlainText text={about} />
          {website && <p className="break-all text-muted-foreground">{website}</p>}
          <Button variant="outline" size="sm" aria-label={`Change the company: ${name}`} {...button}>
            Change the company
          </Button>
        </div>
      )}
      <div className="border-t border-compilex-gray-dark pt-6">
        <h3 className="mb-2 font-semibold">Jobs</h3>
        {jobs.length === 0 ? (
          <p className="text-sm text-muted-foreground">There is no job yet.</p>
        ) : (
          <ul className="divide-y divide-compilex-gray-dark">
            {jobs.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}

function JobRow({ job: { id, title, status, note, closesOn, applications, newApplications, hiddenBecause } }: { job: EmployerJob }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-4">
      <div className="min-w-0 space-y-1">
        <TextLink to={`/employer/jobs/${id}`} className="wrap-anywhere no-underline hover:underline">
          {title}
        </TextLink>
        <p className="text-sm text-muted-foreground">
          {hiddenBecause ? "Applications hidden until the next approval" : count(applications, "application")}
          {newApplications > 0 && <span className="font-medium text-amber-200">, {newApplications} new</span>}
          {closesOn && `, last day ${formatDate(closesOn)}`}
        </p>
        {note && status === "rejected" && <p className="text-sm wrap-anywhere text-compilex-red-light">The admin wrote: {note}</p>}
      </div>
      <JobBadge status={status} />
    </li>
  );
}
