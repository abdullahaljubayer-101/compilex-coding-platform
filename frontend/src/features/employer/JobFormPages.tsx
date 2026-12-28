import { useNavigate, useParams, useSearchParams } from "react-router";
import { ApiError } from "@/api/client";
import { useAddJob, useEmployer, useManagedJob, useSaveJob } from "@/api/jobs";
import { RolePage } from "@/app/RolePage";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { NothingHere } from "@/features/jobs/NothingHere";
import { JobForm } from "./JobForm";

export const NewJobPage = () => (
  <RolePage title="Post a job" role="employer">
    {() => <NewJob />}
  </RolePage>
);

function NewJob() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { data, error, refetch } = useEmployer();
  const company = data?.companies.find(({ id }) => id === params.get("company")) ?? data?.companies[0];
  const add = useAddJob(company?.id ?? "");
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="your company" />;
  if (!company) return <NothingHere title="First, present your company" text="A job belongs to a company." to="/employer" label="Go to your jobs" />;
  return (
    <div className="space-y-6">
      <p className="wrap-anywhere text-muted-foreground">
        For {company.name}.{!company.isPractice && " An admin reads the job before others see it."}
      </p>
      <JobForm
        job={null}
        isPractice={company.isPractice}
        back="/employer"
        submit={async (input) => {
          const { id } = await add.mutateAsync(input);
          await navigate(`/employer/jobs/${id}`);
        }}
      />
    </div>
  );
}

export const EditJobPage = () => (
  <RolePage title="Change a job" role="employer">
    {() => <EditJob />}
  </RolePage>
);

function EditJob() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data, error, refetch } = useManagedJob(id);
  const save = useSaveJob(id);
  if (error instanceof ApiError && error.code === "not_found") {
    return <NothingHere title="This job is not there" text="The address may have a mistake in it." to="/employer" label="Go to your jobs" />;
  }
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="the job" />;
  return (
    <JobForm
      job={data}
      isPractice={data.isPractice}
      back={`/employer/jobs/${id}`}
      submit={async (input) => {
        await save.mutateAsync(input);
        await navigate(`/employer/jobs/${id}`);
      }}
    />
  );
}
