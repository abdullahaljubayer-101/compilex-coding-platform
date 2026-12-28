import { maxCvBytes } from "@compilex/shared";
import { Upload } from "lucide-react";
import { useId, useState } from "react";
import { ApiError, messageOf } from "@/api/client";
import { useUploadCv } from "@/api/jobs";

/** Uploads a file as soon as it is chosen. */
export function UploadCv({ onDone }: { onDone?: (id: string) => void }) {
  const id = useId();
  const upload = useUploadCv();
  const [problem, setProblem] = useState<string | null>(null);

  async function send(file: File) {
    setProblem(null);
    // The API checks both again. This only saves the way for a file that it would refuse anyway.
    if (!/\.pdf$/i.test(file.name)) return setProblem("Please choose a PDF file.");
    if (file.size > maxCvBytes) return setProblem("This file is larger than 2 MB.");
    try {
      const { id } = await upload.mutateAsync(file);
      onDone?.(id);
    } catch (error) {
      setProblem((error instanceof ApiError && error.fields["file"]) || messageOf(error));
    }
  }

  return (
    <div className="space-y-2">
      {/* The input itself lies invisible over its label, so it opens with a click, with the keyboard and by dropping a file. */}
      <div className="relative flex items-center gap-3 rounded-lg border border-dashed border-compilex-gray-light p-4 has-focus-visible:ring-2 has-focus-visible:ring-ring">
        <Upload className="size-5 shrink-0 text-compilex-red-light" aria-hidden />
        <label htmlFor={id} className="text-sm">
          <span className="block font-medium text-white">{upload.isPending ? "Uploading..." : "Upload your own CV"}</span>
          <span id={`${id}-hint`} className="block text-muted-foreground">
            A PDF file, at most 2 MB
          </span>
        </label>
        <input
          id={id}
          type="file"
          accept="application/pdf,.pdf"
          disabled={upload.isPending}
          aria-describedby={problem ? `${id}-problem` : `${id}-hint`}
          aria-invalid={problem ? true : undefined}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-default"
          onChange={({ currentTarget }) => {
            const file = currentTarget.files?.[0];
            // Without this, choosing the same file again would do nothing.
            currentTarget.value = "";
            if (file) void send(file);
          }}
        />
      </div>
      <p id={`${id}-problem`} role="alert" className="text-sm text-compilex-red-light empty:hidden">
        {problem}
      </p>
    </div>
  );
}
