import { emailPreviewsSchema, type EmailPreviews } from "@compilex/shared";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Panel } from "@/components/ui/panel";

export type EmailKind = keyof EmailPreviews;

/** The demo sends no emails, so it shows them. */
export function EmailPreview({ kind }: { kind: EmailKind }) {
  const { data } = useQuery({ queryKey: ["demo-emails"], queryFn: () => api.get("/demo/emails", emailPreviewsSchema) });
  if (!data) return null;

  const { subject, title, lines, code, note } = data[kind];
  return (
    <Panel aria-labelledby="email-title">
      <h2 id="email-title" className="text-xl font-semibold">
        The email you would get
      </h2>
      <div className="mt-6 overflow-hidden rounded-lg border border-compilex-gray-light text-sm leading-6">
        <p className="border-b border-compilex-gray-light bg-compilex-gray-dark px-4 py-3">
          <span className="text-muted-foreground">Subject: </span>
          <span className="font-medium text-white">{subject}</span>
        </p>
        <div className="space-y-3 bg-compilex-dark p-4">
          <p className="text-base font-semibold text-white">{title}</p>
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {code && (
            <p className="rounded-md border border-compilex-gray-light py-3 text-center font-mono text-2xl tracking-[0.3em] text-white">
              {code}
            </p>
          )}
          <p className="text-muted-foreground">{note}</p>
        </div>
      </div>
    </Panel>
  );
}
