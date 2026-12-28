import type { Cv } from "@compilex/shared";
import { FileText } from "lucide-react";
import { useCvs, useDeleteCv } from "@/api/jobs";
import { Confirm } from "@/components/Confirm";
import { LoadFailed } from "@/components/LoadFailed";
import { Loading } from "@/components/Page";
import { SampleBadge } from "@/components/PersonBadges";
import { Panel } from "@/components/ui/panel";
import { formatDay } from "@/lib/dates";
import { count } from "@/lib/utils";
import { CvButton } from "./CvButton";
import { UploadCv } from "./UploadCv";

/** The own files and the ready sample. */
export function CvShelf() {
  const { data, error, refetch } = useCvs();
  return (
    <section aria-labelledby="cvs" className="space-y-4">
      <div className="space-y-1">
        <h2 id="cvs" className="text-2xl font-semibold">
          Your CVs
        </h2>
        <p className="text-sm text-muted-foreground">Only you can open them, the employers whom you send them to, and an admin when something has to be checked.</p>
      </div>
      {error && <LoadFailed error={error} onRetry={() => void refetch()} />}
      {!data && !error && <Loading what="your CVs" />}
      {data && !error && (
        <Panel className="space-y-5 sm:p-6">
          <ul className="divide-y divide-compilex-gray-dark">
            {data.cvs.map((cv) => (
              <CvRow key={cv.id} cv={cv} />
            ))}
          </ul>
          {data.cvs.length <= data.max ? <UploadCv /> : <p className="text-sm text-muted-foreground">You can keep {data.max} files. Delete one to upload another.</p>}
        </Panel>
      )}
    </section>
  );
}

function CvRow({ cv: { id, name, isSample, size, uploadedAt, uses } }: { cv: Cv }) {
  const remove = useDeleteCv();
  const usedBy = uses > 0 && `used by ${count(uses, "application")}`;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0">
      <FileText className="size-5 shrink-0 text-compilex-red-light" aria-hidden />
      <div className="min-w-0 flex-1 basis-48 space-y-1 text-sm">
        <p className="flex flex-wrap items-center gap-2 font-medium wrap-anywhere">
          {name} {isSample && <SampleBadge />}
        </p>
        <p className="text-muted-foreground">
          {[isSample ? "A ready CV of a made-up person" : `${sizeOf(size)}, uploaded on ${formatDay(uploadedAt!)}`, usedBy].filter(Boolean).join(", ")}
        </p>
      </div>
      <CvButton path={`/me/cvs/${id}/link`} label="Open" about={name} />
      {!isSample && (
        <Confirm
          label="Delete"
          about={name}
          question={
            uses > 0
              ? `${count(uses, "application")} ${uses === 1 ? "uses" : "use"} this CV. The employers will not be able to open it any more.`
              : "This CV is not used by any application."
          }
          yes="Delete it"
          no="Keep it"
          act={() => remove.mutateAsync(id)}
        />
      )}
    </li>
  );
}

const sizeOf = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
