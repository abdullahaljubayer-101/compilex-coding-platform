import type { ReactNode } from "react";
import { useSignOut } from "@/api/me";
import { Notice } from "@/components/Notice";
import { TextButton } from "@/components/TextLink";

/** Shows a real form to a demo visitor, but switched off, and says why. */
export function LookOnly({ children }: { children: ReactNode }) {
  const signOut = useSignOut();
  return (
    <div className="space-y-6">
      <Notice>
        <p>You are in the demo, so this form is only here to look at. The demo has no passwords and sends no emails.</p>
        <TextButton onClick={() => signOut.mutate()} disabled={signOut.isPending}>
          Leave the demo and use it for real
        </TextButton>
      </Notice>
      {/* `inert` takes the form out of reach of the mouse, the keyboard and screen readers. */}
      <div inert className="opacity-60">
        {children}
      </div>
    </div>
  );
}
