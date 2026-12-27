import type { ReactNode } from "react";
import { Notice } from "@/components/Notice";

/** Shows a real form to a demo visitor, but switched off, and says why. */
export function LookOnly({ note, children }: { note: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-6">
      <Notice>{note}</Notice>
      {/* `inert` takes the form out of reach of the mouse, the keyboard and screen readers. */}
      <div inert className="opacity-60">
        {children}
      </div>
    </div>
  );
}
