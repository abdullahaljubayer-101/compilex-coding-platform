import { applySchema, sampleCvId, type Cv, type CvList } from "@compilex/shared";
import { useState } from "react";
import { useApply, useCvs } from "@/api/jobs";
import { Notes, TextField } from "@/components/Field";
import { LoadFailed } from "@/components/LoadFailed";
import { Notice } from "@/components/Notice";
import { Loading } from "@/components/Page";
import { SampleBadge } from "@/components/PersonBadges";
import { Button } from "@/components/ui/button";
import { formatDay } from "@/lib/dates";
import { useForm } from "@/lib/use-form";
import { UploadCv } from "./UploadCv";

export function ApplyForm({ jobId, isAutomatic }: { jobId: string; isAutomatic: boolean }) {
  const { data, error, refetch } = useCvs();
  if (error) return <LoadFailed error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading what="your CVs" />;
  return <Form jobId={jobId} isAutomatic={isAutomatic} list={data} />;
}

function Form({ jobId, isAutomatic, list }: { jobId: string; isAutomatic: boolean; list: CvList }) {
  const { cvs, max } = list;
  const [chosen, setChosen] = useState(cvs[0]!.id);
  // It can be gone meanwhile, for example deleted in another tab.
  const current = cvs.some(({ id }) => id === chosen) ? chosen : sampleCvId;
  const apply = useApply(jobId);
  const { form, errors, message, isBusy, forgetError } = useForm({ schema: applySchema, submit: (values) => apply.mutateAsync(values) });

  return (
    <form {...form} className="space-y-6">
      <fieldset className="space-y-3" aria-describedby={errors["cvId"] ? "cv-error" : undefined}>
        <legend className="mb-3 text-sm font-medium">Your CV</legend>
        {cvs.map((cv) => (
          <CvChoice key={cv.id} cv={cv} isChosen={cv.id === current} onChoose={() => setChosen(cv.id)} />
        ))}
        {cvs.length <= max && (
          <UploadCv
            onDone={(id) => {
              setChosen(id);
              forgetError("cvId");
            }}
          />
        )}
        <Notes id="cv" error={errors["cvId"]} />
      </fieldset>
      <TextField
        name="note"
        label="A few words to the employer"
        rows={5}
        maxLength={1000}
        placeholder="Why this job, and why you?"
        hint="You can leave it empty. At most 1,000 characters."
        error={errors["note"]}
      />
      {message && <Notice kind="error">{message}</Notice>}
      <div className="space-y-3">
        <Button type="submit" disabled={isBusy} className="w-full sm:w-auto">
          {isBusy ? "Sending..." : "Send the application"}
        </Button>
        <p className="text-sm text-muted-foreground">
          {isAutomatic
            ? "This company is made up. Nobody reads your application, and the answers come by themselves in the next three days."
            : "The employer sees your name, your note and your CV, but not your email address."}
        </p>
      </div>
    </form>
  );
}

const CvChoice = ({ cv: { id, name, isSample, uploadedAt }, isChosen, onChoose }: { cv: Cv; isChosen: boolean; onChoose: () => void }) => (
  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-compilex-gray-dark bg-compilex-dark p-4 text-sm has-checked:border-compilex-red-light has-focus-visible:ring-2 has-focus-visible:ring-ring">
    <input type="radio" name="cvId" value={id} checked={isChosen} onChange={onChoose} className="mt-0.5 size-4 shrink-0 accent-compilex-red-dark" />
    <span className="min-w-0 space-y-1">
      <span className="flex flex-wrap items-center gap-2 font-medium wrap-anywhere text-white">
        {name} {isSample && <SampleBadge />}
      </span>
      <span className="block text-muted-foreground">{isSample ? "A ready CV of a made-up person" : uploadedAt && `Uploaded on ${formatDay(uploadedAt)}`}</span>
    </span>
  </label>
);
