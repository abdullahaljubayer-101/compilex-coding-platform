import { useNavigate, useParams } from "react-router";
import { ApiError } from "@/api/client";
import { useManagedJob, useSaveJob } from "@/api/jobs";
import { RolePage } from "@/app/RolePage";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { NothingHere } from "@/features/jobs/NothingHere";
import { JobForm } from "./JobForm";

const EditJobPage = () => (
  <RolePage title="Change a job" role="employer">
    {() => <EditJob />}
  </RolePage>
);

export default EditJobPage;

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
