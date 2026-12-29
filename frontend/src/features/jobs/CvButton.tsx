import { FileDown } from "lucide-react";
import { messageOf } from "@/api/client";
import { useOpenCv } from "@/api/jobs";
import { Button } from "@/components/ui/button";

/** Saves a CV on the computer of the reader. `path` is where the API gives out the link for it. */
export function CvButton({ path, label = "Open the CV", about }: { path: string; label?: string; about?: string }) {
  const { mutate, isPending, error } = useOpenCv(path);
  return (
    <div className="space-y-2">
      <Button variant="outline" size="sm" disabled={isPending} onClick={() => mutate()} aria-label={about && `${label}: ${about}`}>
        <FileDown aria-hidden /> {label}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-compilex-red-light">
          {messageOf(error)}
        </p>
      )}
    </div>
  );
}
