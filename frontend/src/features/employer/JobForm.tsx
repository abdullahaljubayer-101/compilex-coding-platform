import { jobInputSchema, jobLevelNames, jobTypeNames, maxOpenDays, maxSkills, type JobInput, type JobStatus } from "@compilex/shared";
import { Link } from "react-router";
import { Field, TextField } from "@/components/Field";
import { Notice } from "@/components/Notice";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { dayInDhaka } from "@/lib/dates";
import { useForm } from "@/lib/use-form";

interface JobFormProps {
  /** What is there already. Null for a new job. */
  job: (Omit<JobInput, "isDraft"> & { status: JobStatus }) | null;
  /** Nothing waits for an admin there. */
  isPractice: boolean;
  submit: (input: JobInput) => Promise<unknown>;
  /** Where "Cancel" leads. */
  back: string;
}

export function JobForm({ job, isPractice, submit, back }: JobFormProps) {
  const { onSubmit, errors, message, isBusy } = useForm({
    schema: jobInputSchema,
    read: (data) => ({
      ...Object.fromEntries(data),
      isRemote: data.has("isRemote"),
      salary: data.get("salary") || null,
      closesOn: data.get("closesOn") || null,
      skills: data.getAll("skills").flatMap((list) => (list as string).split(",")).map((skill) => skill.trim()).filter(Boolean),
      isDraft: data.has("isDraft"),
    }),
    submit,
  });
  const isOnline = job?.status === "published";
  return (
    <form onSubmit={onSubmit} noValidate>
      <Panel className="space-y-5">
        {isOnline && !isPractice && (
          <Notice>This job is online. If you change more than the last day, an admin reads it again, and until then nobody finds it.</Notice>
        )}
        <Field name="title" label="Title" autoFocus maxLength={100} placeholder="Junior web developer" defaultValue={job?.title} error={errors["title"]} />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField name="type" label="Type" options={jobTypeNames} defaultValue={job?.type} error={errors["type"]} />
          <SelectField name="level" label="Level" options={jobLevelNames} defaultValue={job?.level} error={errors["level"]} />
          <Field name="location" label="Place" maxLength={80} placeholder="Dhaka" defaultValue={job?.location} error={errors["location"]} />
          <Field
            name="salary"
            label="Salary"
            maxLength={60}
            placeholder="BDT 45,000 to 60,000 a month"
            defaultValue={job?.salary ?? ""}
            hint="You can leave it empty."
            error={errors["salary"]}
          />
        </div>
        <label className="flex gap-3 text-sm">
          <input type="checkbox" name="isRemote" defaultChecked={job?.isRemote} className="mt-0.5 size-5 shrink-0 accent-compilex-red-dark" />
          <span>
            <span className="block font-medium">Remote</span>
            <span className="block text-muted-foreground">The work can be done from home.</span>
          </span>
        </label>
        <Field
          name="skills"
          label="Skills"
          placeholder="JavaScript, SQL, Git"
          defaultValue={job?.skills.join(", ")}
          hint={`Up to ${maxSkills}, with commas between them.`}
          error={errors["skills"]}
        />
        <TextField
          name="description"
          label="Description"
          rows={12}
          maxLength={5000}
          defaultValue={job?.description}
          hint={'At least 50 characters. An empty line starts a new paragraph, and lines that start with "- " become a list.'}
          error={errors["description"]}
        />
        <Field
          name="closesOn"
          type="date"
          label="Last day to apply"
          min={dayInDhaka(0)}
          max={dayInDhaka(maxOpenDays)}
          defaultValue={job?.closesOn ?? ""}
          hint="You can leave it empty and close the job yourself. The day ends at midnight in Dhaka."
          className="scheme-dark sm:w-60"
          error={errors["closesOn"]}
        />
        {message && <Notice kind="error">{message}</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={isBusy}>
            {isBusy ? "Saving..." : isPractice ? "Publish" : isOnline ? "Save the changes" : "Send for approval"}
          </Button>
          {!isOnline && (
            <Button type="submit" name="isDraft" value="yes" variant="outline" disabled={isBusy}>
              Save as a draft
            </Button>
          )}
          <Button asChild variant="ghost">
            <Link to={back}>Cancel</Link>
          </Button>
        </div>
      </Panel>
    </form>
  );
}
