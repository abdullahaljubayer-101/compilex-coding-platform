import { companyStatusSchema, type CompanyReviews, type CompanyStatus, type JobReviews } from "@compilex/shared";
import { useSearchParams } from "react-router";
import { useCompanyReviews, useJobReviews } from "@/api/jobs";
import { RolePage } from "@/app/RolePage";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { Pages } from "@/components/Pages";
import { Initials, SampleBadge } from "@/components/PersonBadges";
import { Tabs } from "@/components/Tabs";
import { TextLink } from "@/components/TextLink";
import { Panel } from "@/components/ui/panel";
import { JobBadge, PlainText } from "@/features/jobs/labels";
import { formatAgo } from "@/lib/dates";
import { count } from "@/lib/utils";
import { DecisionForm } from "./DecisionForm";

const kinds = [
  { id: "companies", label: "Companies" },
  { id: "jobs", label: "Jobs" },
] as const;
type Kind = (typeof kinds)[number]["id"];

const statuses = [
  { id: "pending", label: "Waiting" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Not approved" },
] as const;

const ApprovalsPage = () => (
  <RolePage
    title="Approvals"
    role="admin"
    about={(user) =>
      user.isDemo
        ? "Read companies and jobs before others see them. These are made up or your own. Real ones are never shown here."
        : "Read companies and jobs before others see them. Whoever waits longest comes first."
    }
  >
    {() => <Approvals />}
  </RolePage>
);

export default ApprovalsPage;

function Approvals() {
  const [params, setParams] = useSearchParams();
  const kind: Kind = params.get("kind") === "jobs" ? "jobs" : "companies";
  const status = companyStatusSchema.safeParse(params.get("status")).data ?? "pending";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const addressOf = (page: number) => `?${new URLSearchParams({ kind, status, page: String(page) })}`;
  const List = kind === "jobs" ? Jobs : Companies;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4">
        <Tabs label="What to look at" tabs={kinds} current={kind} onChoose={(kind) => setParams({ kind, status })} />
        <Tabs label="Status" tabs={statuses} current={status} onChoose={(status) => setParams({ kind, status })} />
      </div>
      <List key={kind} status={status} page={page} addressOf={addressOf} />
    </div>
  );
}

interface ListProps {
  status: CompanyStatus;
  page: number;
  addressOf: (page: number) => string;
}

const nothing: Record<CompanyStatus, string> = {
  pending: "Nothing waits for you. Well done!",
  approved: "Nothing is approved yet.",
  rejected: "Nothing was sent back.",
};
const Nothing = ({ status, page }: { status: CompanyStatus; page: number }) => (
  <Panel className="text-center text-muted-foreground">{page > 1 ? "There is nothing on this page." : nothing[status]}</Panel>
);

function Companies({ status, page, addressOf }: ListProps) {
  const { data, error, refetch } = useCompanyReviews(new URLSearchParams({ status, page: String(page) }).toString());
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="the companies" />;
  const { companies, total, pageSize } = data;
  return (
    <>
      <p role="status" className="text-sm text-muted-foreground">
        {count(total, "company", "companies")}
      </p>
      {companies.length === 0 ? (
        <Nothing status={status} page={page} />
      ) : (
        <ul className="space-y-4">
          {companies.map((company) => (
            <CompanyCard key={company.id} company={company} />
          ))}
        </ul>
      )}
      <Pages page={page} count={Math.ceil(total / pageSize)} addressOf={addressOf} />
    </>
  );
}

function CompanyCard({ company }: { company: CompanyReviews["companies"][number] }) {
  const { id, name, website, about, owner, jobs, note, status, isSample, canDecide, updatedAt } = company;
  return (
    <li>
      <Panel aria-label={name} className="space-y-4 sm:p-6">
        <div className="flex min-w-0 items-center gap-3">
          <Initials name={name} />
          <div className="min-w-0 space-y-1">
            <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold wrap-anywhere">
              {name} {isSample && <SampleBadge />}
            </h2>
            <p className="text-sm wrap-anywhere text-muted-foreground">
              {owner}, {count(jobs, "job")}, changed {formatAgo(updatedAt)}
            </p>
          </div>
        </div>
        <PlainText text={about} />
        {/* Not a link, because nobody has checked yet where it leads. */}
        {website && <p className="text-sm break-all text-muted-foreground">{website}</p>}
        {note && <p className="text-sm wrap-anywhere text-muted-foreground">Your note: {note}</p>}
        {canDecide ? (
          <DecisionForm
            kind="companies"
            item={{ id, name, updatedAt, isApproved: status === "approved", isRejected: status === "rejected" }}
          />
        ) : (
          <p className="text-sm text-muted-foreground">It belongs to the sample world, which is the same for everyone.</p>
        )}
      </Panel>
    </li>
  );
}

function Jobs({ status, page, addressOf }: ListProps) {
  const { data, error, refetch } = useJobReviews(new URLSearchParams({ status, page: String(page) }).toString());
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="the jobs" />;
  const { jobs, total, pageSize } = data;
  return (
    <>
      <p role="status" className="text-sm text-muted-foreground">
        {count(total, "job")}
      </p>
      {jobs.length === 0 ? (
        <Nothing status={status} page={page} />
      ) : (
        <Panel className="py-2 sm:px-6 sm:py-2">
          <ul className="divide-y divide-compilex-gray-dark">
            {jobs.map((job) => (
              <JobRow key={job.id} job={job} />
            ))}
          </ul>
        </Panel>
      )}
      <Pages page={page} count={Math.ceil(total / pageSize)} addressOf={addressOf} />
    </>
  );
}

const JobRow = ({ job: { id, title, company, companyStatus, location, status, isSample, updatedAt } }: { job: JobReviews["jobs"][number] }) => (
  <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-4">
    <div className="min-w-0 space-y-1">
      <p className="flex flex-wrap items-center gap-2">
        <TextLink to={`/admin/jobs/${id}`} className="wrap-anywhere no-underline hover:underline">
          {title}
        </TextLink>
        {isSample && <SampleBadge />}
      </p>
      <p className="text-sm wrap-anywhere text-muted-foreground">
        {company}, {location}, changed {formatAgo(updatedAt)}
        {companyStatus !== "approved" && ". The company is not approved yet"}
      </p>
    </div>
    <JobBadge status={status} />
  </li>
);
