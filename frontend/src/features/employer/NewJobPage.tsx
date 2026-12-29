import { useNavigate, useSearchParams } from "react-router";
import { useAddJob, useEmployer } from "@/api/jobs";
import { RolePage } from "@/app/RolePage";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { NothingHere } from "@/features/jobs/NothingHere";
import { JobForm } from "./JobForm";

const NewJobPage = () => (
  <RolePage title="Post a job" role="employer" about={(user) => user.role === "employer" && <ForCompany />}>
    {() => <NewJob />}
  </RolePage>
);

export default NewJobPage;

/** The company from the address, or the first one. */
function useCompany() {
  const [params] = useSearchParams();
  const { data, error, refetch } = useEmployer();
  return { data, error, refetch, company: data?.companies.find(({ id }) => id === params.get("company")) ?? data?.companies[0] };
}

function ForCompany() {
  const { company } = useCompany();
  return (
    company && (
      <span className="wrap-anywhere">
        For {company.name}.{!company.isPractice && " An admin reads the job before others see it."}
      </span>
    )
  );
}

function NewJob() {
  const navigate = useNavigate();
  const { data, error, refetch, company } = useCompany();
  const add = useAddJob(company?.id ?? "");
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="your company" />;
  if (!company) return <NothingHere title="First, present your company" text="A job belongs to a company." to="/employer" label="Go to your jobs" />;
  return (
    <JobForm
      job={null}
      isPractice={company.isPractice}
      back="/employer"
      submit={async (input) => {
        const { id } = await add.mutateAsync(input);
        await navigate(`/employer/jobs/${id}`);
      }}
    />
  );
}
