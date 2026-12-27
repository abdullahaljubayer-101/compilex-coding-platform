import { useState } from "react";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";

/** They are shown only this once, so the person has to say that they are saved. */
export function RecoveryCodes({ codes, onSaved }: { codes: string[]; onSaved: () => void }) {
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const copy = () =>
    navigator.clipboard.writeText(codes.join("\n")).then(
      () => setCopied("yes"),
      () => setCopied("failed"),
    );

  return (
    <div className="space-y-5">
      <Notice kind="success">
        <p>Two-step sign-in is on. Save these recovery codes now, you will not see them again.</p>
        <p>Each of them works once, for the day when your phone is lost or broken.</p>
      </Notice>
      <ul aria-label="Recovery codes" className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-lg bg-compilex-dark p-4 font-mono text-white">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onSaved}>I saved them</Button>
        <Button variant="outline" onClick={() => void copy()}>
          {copied === "yes" ? "Copied" : "Copy all"}
        </Button>
      </div>
      {copied === "failed" && <Notice kind="error">Your browser does not allow copying. Please write them down.</Notice>}
    </div>
  );
}
